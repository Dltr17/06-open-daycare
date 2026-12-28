# SPEC 17 — Tablas de publicaciones y Storage privado de fotos

> **Estado:** Implementado
> **Depende de:** SPEC 07, SPEC 08, SPEC 11, SPEC 16
> **Fecha:** 2026-12-28
> **Objetivo:** Crear en Supabase el esquema, las políticas RLS, el bucket privado de fotos y la siembra inicial que permiten publicar entradas reales en el feed y restringir su lectura por guardería, hijo vinculado y sala.

## Alcance

**In:**

- Migración versionada `supabase/migrations/026_posts_and_storage.sql` (siguiente prefijo libre tras `025_cleanup_spec16_verification.sql`), aplicada con `apply_migration` mediante `db-migrator`.
- Tipo `public.post_type` con los 7 valores de la UI: `meal`, `nap`, `activity`, `achievement`, `encouragement`, `photo`, `announcement` (agrega `encouragement` al diccionario `../../../07-DB-Schema/opendaycare-database-schema.md`).
- Tablas `public.posts`, `public.post_children` y `public.post_photos` según §7–§9 del diccionario, con `id uuid PRIMARY KEY DEFAULT gen_random_uuid()`, `created_at`/`updated_at timestamptz` y trigger `posts_set_updated_at` reutilizando `public.set_updated_at()`.
- Función auxiliar `public.is_post_visible_to_parent(p_post_id uuid)` (`SECURITY DEFINER`, `STABLE`, `search_path = public`, `REVOKE ALL` de `PUBLIC`/`anon`, `GRANT EXECUTE` a `authenticated`) para evitar recursión de RLS entre `posts`, `post_children` y `post_photos`.
- Políticas RLS: `staff`/`admin` leen y escriben solo publicaciones de su guardería; `parent` lee únicamente publicaciones que etiquetan a un hijo vinculado en `post_children` **o** que tienen `room_id` igual a la sala de alguno de sus hijos vinculados (con cualquier `post_type`). Sin políticas de escritura para `parent`.
- Bucket privado `post-photos` en `storage.buckets` con `public = false`, `file_size_limit = 5242880` (5 MB) y `allowed_mime_types = ARRAY['image/webp','image/jpeg']`, más políticas RLS en `storage.objects` para `SELECT` y `INSERT` de `authenticated`.
- Semilla de las 3 publicaciones de `data/mock.ts` con el staff real (`9c6e0f86-4b7a-4c2d-9f13-7b2fa5d8e411`, «Sofía Martínez»), los niños y salas reales, sin filas en `post_photos` (el archivo binario de ejemplo se sube en SPEC 18).

**Fuera de alcance (para futuras specs):**

- Tablas `reactions` y `comments` (§10–§11 del diccionario): el detalle de publicación de SPEC 19 es de solo lectura.
- Código de aplicación, Server Actions, UI ni subida de archivos binarios: `storage.objects` solo guarda metadatos, no bytes.
- Campo `posts.title` con valor distinto de `NULL` en la semilla ni campo «TÍTULO» en el modal.
- Política de `photo_consent`, borrado/actualización de publicaciones ni edición de fotos.
- Endurecimiento de `users_select_same_daycare` ni cambios en `daycares`, `users`, `rooms`, `childrens`, `invitations` o `parent_children`.

## Modelo de datos

```sql
CREATE TYPE public.post_type AS ENUM (
  'meal', 'nap', 'activity', 'achievement', 'encouragement', 'photo', 'announcement'
);

CREATE TABLE public.posts (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id     uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  room_id       uuid REFERENCES public.rooms(id) ON DELETE SET NULL,
  type          public.post_type NOT NULL,
  title         text,
  body          text NOT NULL CHECK (btrim(body) <> ''),
  published_at  timestamptz NOT NULL DEFAULT now(),
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.post_children (
  post_id uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  child_id uuid NOT NULL REFERENCES public.childrens(id) ON DELETE CASCADE,
  PRIMARY KEY (post_id, child_id)
);

CREATE TABLE public.post_photos (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id    uuid NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  url        text NOT NULL,
  width      integer CHECK (width IS NULL OR width > 0),
  height     integer CHECK (height IS NULL OR height > 0),
  position   integer NOT NULL DEFAULT 0 CHECK (position >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX posts_daycare_author_idx ON public.posts (author_id, published_at DESC);
CREATE INDEX posts_room_published_idx ON public.posts (room_id, published_at DESC);
CREATE INDEX post_children_child_idx ON public.post_children (child_id);
CREATE UNIQUE INDEX post_photos_post_position_idx ON public.post_photos (post_id, position);

-- El trigger reutiliza public.set_updated_at() creado en 002_create_users_table.sql.
CREATE TRIGGER posts_set_updated_at BEFORE UPDATE ON public.posts
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
```

Helper anti-recursión:

```sql
CREATE FUNCTION public.is_post_visible_to_parent(p_post_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.post_children pc
    WHERE pc.post_id = p_post_id
      AND (SELECT public.is_parent_linked_child(pc.child_id))
  ) OR EXISTS (
    SELECT 1 FROM public.rooms r
    JOIN public.childrens c ON c.room_id = r.id
    WHERE r.id = (SELECT p.room_id FROM public.posts p WHERE p.id = p_post_id)
      AND (SELECT public.is_parent_linked_child(c.id))
  );
$$;

REVOKE ALL ON FUNCTION public.is_post_visible_to_parent(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_post_visible_to_parent(uuid) TO authenticated;
```

Políticas RLS y Storage:

```sql
-- public.posts
CREATE POLICY posts_select_same_daycare ON public.posts FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = posts.author_id
      AND u.daycare_id = (SELECT public.current_user_daycare_id())
      AND u.role IN ('staff', 'admin')
  )
  OR (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = (SELECT auth.uid()) AND u.role = 'parent')
    AND (SELECT public.is_post_visible_to_parent(posts.id))
  )
);

CREATE POLICY posts_insert_staff_same_daycare ON public.posts FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = (SELECT auth.uid())
      AND u.daycare_id = (SELECT public.current_user_daycare_id())
      AND u.role IN ('staff', 'admin')
  )
  AND author_id = (SELECT auth.uid())
  AND (room_id IS NULL OR EXISTS (
    SELECT 1 FROM public.rooms r
    WHERE r.id = room_id AND r.daycare_id = (SELECT public.current_user_daycare_id())
  ))
);

-- public.post_children
CREATE POLICY post_children_select_same_daycare ON public.post_children FOR SELECT TO authenticated
USING (
  (EXISTS (
    SELECT 1 FROM public.users u
    JOIN public.posts p ON p.author_id = u.id
    WHERE p.id = post_children.post_id
      AND u.daycare_id = (SELECT public.current_user_daycare_id())
      AND u.role IN ('staff', 'admin')
  ))
  OR (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = (SELECT auth.uid()) AND u.role = 'parent')
    AND (SELECT public.is_parent_linked_child(post_children.child_id))
  )
);

CREATE POLICY post_children_insert_staff_same_daycare ON public.post_children FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.users u
    JOIN public.posts p ON p.author_id = u.id
    WHERE p.id = post_children.post_id
      AND u.daycare_id = (SELECT public.current_user_daycare_id())
      AND u.role IN ('staff', 'admin')
  )
  AND EXISTS (
    SELECT 1 FROM public.childrens c
    JOIN public.rooms r ON r.id = c.room_id
    WHERE c.id = post_children.child_id
      AND r.daycare_id = (SELECT public.current_user_daycare_id())
  )
);

CREATE POLICY post_children_delete_staff_same_daycare ON public.post_children FOR DELETE TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.users u
    JOIN public.posts p ON p.author_id = u.id
    WHERE p.id = post_children.post_id
      AND u.daycare_id = (SELECT public.current_user_daycare_id())
      AND u.role IN ('staff', 'admin')
  )
);

-- public.post_photos
CREATE POLICY post_photos_select_same_daycare ON public.post_photos FOR SELECT TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.users u
    JOIN public.posts p ON p.author_id = u.id
    WHERE p.id = post_photos.post_id
      AND u.daycare_id = (SELECT public.current_user_daycare_id())
      AND u.role IN ('staff', 'admin')
  )
  OR (
    EXISTS (SELECT 1 FROM public.users u WHERE u.id = (SELECT auth.uid()) AND u.role = 'parent')
    AND (SELECT public.is_post_visible_to_parent(post_photos.post_id))
  )
);

CREATE POLICY post_photos_insert_staff_same_daycare ON public.post_photos FOR INSERT TO authenticated
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.users u
    JOIN public.posts p ON p.author_id = u.id
    WHERE p.id = post_photos.post_id
      AND u.daycare_id = (SELECT public.current_user_daycare_id())
      AND u.role IN ('staff', 'admin')
  )
);

-- storage.buckets y storage.objects
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('post-photos', 'post-photos', false, 5242880, ARRAY['image/webp', 'image/jpeg'])
ON CONFLICT (id) DO NOTHING;

CREATE POLICY post_photos_insert_staff_same_daycare ON storage.objects FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'post-photos'
  AND (storage.foldername(name))[1] = (SELECT public.current_user_daycare_id()::text)
  AND EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = (SELECT auth.uid()) AND u.role IN ('staff', 'admin')
  )
);

CREATE POLICY post_photos_select_visible ON storage.objects FOR SELECT TO authenticated
USING (
  bucket_id = 'post-photos'
  AND EXISTS (
    SELECT 1 FROM public.post_photos pp
    WHERE pp.url = name
      AND (
        (EXISTS (
          SELECT 1 FROM public.users u
          JOIN public.posts p ON p.author_id = u.id
          WHERE p.id = pp.post_id
            AND u.daycare_id = (SELECT public.current_user_daycare_id())
            AND u.role IN ('staff', 'admin')
        ))
        OR (
          EXISTS (SELECT 1 FROM public.users u WHERE u.id = (SELECT auth.uid()) AND u.role = 'parent')
          AND (SELECT public.is_post_visible_to_parent(pp.post_id))
        )
      )
  )
);
```

Grants: `REVOKE ALL` de `PUBLIC, anon, authenticated` y `GRANT SELECT, INSERT` a `authenticated` sobre `posts` y `post_photos`; `GRANT SELECT, INSERT, DELETE` a `authenticated` sobre `post_children` (sin `UPDATE`); `GRANT ALL` a `service_role` en las tres tablas. Sin `FORCE ROW LEVEL SECURITY`.

Semilla (3 filas en `posts`, sin `title`, `published_at` con horas `14:20`, `09:40` y `07:50` del día de aplicación, `author_id` = staff semilla):

| Post | `type` | `room_id` | `post_children` | `body` |
| --- | --- | --- | --- | --- |
| 1 | `achievement` | `NULL` | Mateo Fernández (`098a64f5-d08a-42f7-a69a-1c4e422afd18`) | «¡Usó el orinal solito por primera vez! Estaba feliz de contárselo a todos. Un gran paso.» |
| 2 | `activity` | `NULL` | Mateo Fernández (`098a64f5-d08a-42f7-a69a-1c4e422afd18`) | «Pintamos con témperas esta mañana. Mateo eligió el azul para todo y se concentró un montón mezclando colores.» |
| 3 | `announcement` | Sala Soles (`f91a2b29-2653-4672-893d-f5beb830afd5`) | ninguno | «El viernes salimos al parque por la mañana. Recuerden mandar gorra y una botellita de agua.» |

Convenciones:

- Las búsquedas se hacen por `name` y UUIDs comprobados en migraciones previas, nunca hardcodeando `daycare_id`.
- `post_photos.url` guarda la **ruta del objeto** dentro de `post-photos` (`<daycare_id>/<post_id>/<uuid>.webp`), no una URL pública; la app genera URLs firmadas al leer.
- «Toda la sala» se persiste como `room_id` no nulo y `post_children` vacío; los destinatarios individuales se persisten en `post_children` con `room_id` nulo.
- Los posts etiquetados a Mateo no llevan `room_id`, aunque Mateo pertenezca a Sala Lunas; el anuncio general lleva `room_id` de Sala Soles para coincidir con el encabezado del feed.
- Nombres de tablas, columnas, enums, funciones y políticas en inglés; copy visible en español.

## Plan de implementación

1. Crear `supabase/migrations/026_posts_and_storage.sql` con el enum, las tres tablas, índices, trigger y grants. Verificar que `npx tsc --noEmit` y `npm run build` siguen pasando sin cambios de aplicación.
2. Agregar a la misma migración `is_post_visible_to_parent(uuid)`, las políticas RLS de `posts`, `post_children` y `post_photos`, y el bucket privado con sus políticas en `storage.objects`. Aplicar la migración con `apply_migration` delegando en `db-migrator`.
3. Verificar en BD con consultas de solo lectura: `pg_type`, `information_schema.columns`, `pg_indexes`, `pg_trigger`, `pg_proc`, `pg_policies`, `storage.buckets` y `storage.objects` policies.
4. Sembrar los 3 posts y sus `post_children` dentro de la misma migración con `INSERT ... SELECT` por `full_name` y `email`, comprobando que no existan duplicados. Verificar con `SELECT` que hay 3 posts, 2 filas en `post_children` y 0 en `post_photos`.
5. Probar permisos con transacciones `ROLLBACK` simulando `authenticated` mediante `request.jwt.claim.sub`: staff de «Guardería Sala Soles» ve 3 posts y puede `INSERT`; un padre de prueba vinculado simultáneamente a Mateo Fernández (Sala Lunas) y Benjamín Ruiz (Sala Soles) ve los 3 posts (2 por `post_children` y 1 general de Sala Soles); un padre vinculado solo a Benjamín ve únicamente el anuncio general; no puede `INSERT`, `UPDATE` ni `DELETE` en `posts`, `post_children`, `post_photos` ni `storage.objects`. Eliminar cualquier fixture temporal antes de cerrar.
6. Ejecutar `/verify-spec 17-posts-y-storage` y completar el `## Informe de verificación` con la evidencia SQL. No se requieren capturas ni artefactos de Playwright.

## Criterios de aceptación

- [ ] Existe `026_posts_and_storage.sql` aplicada con `apply_migration` y crea `public.post_type` con los 7 valores incluyendo `encouragement`.
- [ ] Existen `posts`, `post_children` y `post_photos` con las columnas, tipos, FKs, índices y trigger `posts_set_updated_at` definidos en el modelo de datos.
- [ ] Existe `public.is_post_visible_to_parent(uuid)` `SECURITY DEFINER`, `STABLE`, `search_path = public`, con `REVOKE`/`GRANT` explícitos y sin acceso de `PUBLIC`/`anon`.
- [ ] `posts_select_same_daycare` y las políticas de `post_children` y `post_photos` permiten a `staff`/`admin` leer y escribir solo su guardería, y a `parent` solo lectura de posts de sus hijos vinculados más los generales (`room_id`) de la sala de sus hijos, con cualquier `post_type`.
- [ ] Con RLS, un `parent` no puede `INSERT`, `UPDATE` ni `DELETE` en `posts`, `post_children`, `post_photos` ni `storage.objects`, y no ve publicaciones de otros padres ni de otras guarderías.
- [ ] Existe el bucket privado `post-photos` con `public = false`, `file_size_limit = 5242880` y `allowed_mime_types = ARRAY['image/webp','image/jpeg']`, con políticas `SELECT` e `INSERT` en `storage.objects`.
- [ ] La siembra deja exactamente 3 filas en `posts` con los textos, tipos y destinatarios de `data/mock.ts`, 2 filas en `post_children` y 0 en `post_photos`.
- [ ] Al terminar la verificación no quedan padres, vínculos ni usuarios de prueba añadidos por esta spec; `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan.

## Informe de verificación

Pendiente de ejecutar `/verify-spec 17-posts-y-storage`.

### Evidencia visual

No aplica — spec de base de datos.

## Decisiones tomadas y descartadas

- **Sí:** agregar `encouragement` a `post_type`. SPEC 06 ya ofrece el chip «Ánimo» y el badge `ÁNIMO`, así que el enum debe aceptar los 7 tipos de la UI.
- **Sí:** helper `SECURITY DEFINER` `is_post_visible_to_parent`. `posts`, `post_children` y `post_photos` se consultan entre sí; sin un helper que salte RLS las políticas entrarían en recursión, igual que en SPEC 16 con `is_parent_linked_child`.
- **Sí:** todo post con `room_id` de la sala de un hijo vinculado es visible para su familia, sin importar `post_type`. Hace honesto el chip «Toda la sala» del modal, aunque difiere de la frase literal de §8 del diccionario («+ `announcement` de su sala»).
- **Sí:** `post_photos.url` guarda la ruta del objeto en Storage. Permite comprobar en RLS de `storage.objects` que quien firma la URL tiene acceso al post, sin exponer URLs públicas.
- **Sí:** bucket privado con límite de 5 MB y MIME `image/webp`/`image/jpeg`. Son los dos formatos que puede producir la conversión en navegador de SPEC 18 (WebP con fallback JPEG).
- **No:** `reactions` ni `comments` en esta migración. SPEC 19 define el detalle como solo lectura; esas tablas pertenecen a una spec futura.
- **No:** subir el binario de `post-2` desde SQL. `storage.objects` no tiene columna de contenido; el archivo se sube en SPEC 18 con sesión de staff.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Recursión de RLS entre `posts`, `post_children` y `post_photos` | `is_post_visible_to_parent` es `SECURITY DEFINER`, `STABLE`, con `search_path = public` y `REVOKE`/`GRANT` explícitos. |
| Un post general de Sala Soles no sea visible para una familia de Sala Lunas | Es el comportamiento acordado («generales de su sala»); la verificación usa un padre con hijos en ambas salas para probar los dos caminos. |
| `storage.objects` no permite inserts desde SQL | La migración crea solo bucket y políticas; SPEC 18 sube el asset de ejemplo mediante la sesión del staff. |
| Políticas de `storage.objects` bloqueen `createSignedUrl` | `createSignedUrl` exige política `SELECT` sobre el objeto; se verifica con una transacción `ROLLBACK` simulando staff y padre. |

## Lo que NO está en esta spec

- Server Actions, DAL de aplicación, UI ni conversión de imágenes a WebP.
- `reactions`, `comments`, edición o borrado de publicaciones.
- Subida del archivo binario de ejemplo para `post-2`.
- Control de `childrens.photo_consent`.
- Cambios en `daycares`, `users`, `rooms`, `childrens`, `invitations` ni `parent_children`.

Cada una de esas cosas, si llega, va en su propia spec.
