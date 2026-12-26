# SPEC 11 — Tablas `rooms` y `childrens` en Supabase

> **Estado:** Implementado
> **Depende de:** SPEC 07, SPEC 08
> **Fecha:** 2026-12-26
> **Objetivo:** Crear `public.rooms` y `public.childrens` con RLS por guardería, `room_id` obligatorio y las tres salas y los ocho niños de los mocks como datos semilla.

## Alcance

**In:**

- Tabla `public.rooms` según `../../../07-DB-Schema/opendaycare-database-schema.md`, añadiendo `updated_at`.
- Enum `public.child_status` (`active`, `archived`).
- Tabla `public.childrens` según el diccionario (nombre literal `childrens`), con `room_id` obligatorio y sin columna de padre.
- Índices `rooms_daycare_id_idx` y `childrens_room_id_idx`.
- Triggers `rooms_set_updated_at` y `childrens_set_updated_at` reutilizando `public.set_updated_at()` de SPEC 08.
- RLS habilitado en ambas tablas con política `SELECT` para `authenticated` acotada a su guardería mediante `public.current_user_daycare_id()` de SPEC 08. Sin políticas de `INSERT`, `UPDATE` ni `DELETE`.
- Migración `004_create_rooms_table.sql` con las tres salas de los mocks en «Guardería Sala Soles».
- Migración `005_create_childrens_table.sql` con el enum, la tabla, el índice, el trigger, la política y la semilla de los ocho niños de `data/mock.ts` en «Sala Soles».

**Fuera de alcance (para futuras specs):**

- Tabla `parent_children` y cualquier columna de padre en `childrens`.
- Tablas `invitations`, `posts`, `post_children`, `post_photos`, `reactions`, `comments`, `daily_summaries` y `devices`.
- Enums `relationship_type`, `invitation_status` y `post_type`.
- Políticas de escritura directa para `authenticated` (staff/admin).
- Conectar la UI o `data/mock.ts` a Supabase.

## Modelo de datos

```sql
-- 004_create_rooms_table.sql
CREATE TABLE public.rooms (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  daycare_id uuid NOT NULL REFERENCES public.daycares(id),
  name       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX rooms_daycare_id_idx ON public.rooms (daycare_id);

CREATE TRIGGER rooms_set_updated_at
  BEFORE UPDATE ON public.rooms
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;

CREATE POLICY rooms_select_same_daycare ON public.rooms
  FOR SELECT
  TO authenticated
  USING (daycare_id = (SELECT public.current_user_daycare_id()));
```

Semilla de `rooms`: `Sala Soles`, `Sala Lunas` y `Sala Estrellas` (de `data/mock.ts`, líneas 277–297), las tres con el `daycare_id` de «Guardería Sala Soles». Inserción no duplicada con `WHERE NOT EXISTS` sobre `(daycare_id, name)`.

```sql
-- 005_create_childrens_table.sql
CREATE TYPE public.child_status AS ENUM ('active', 'archived');

CREATE TABLE public.childrens (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id       uuid NOT NULL REFERENCES public.rooms(id),
  full_name     text NOT NULL,
  birth_date    date NOT NULL,
  enrolled_at   date NOT NULL,
  medical_notes text,
  allergy_tags  text[] NOT NULL DEFAULT '{}',
  photo_consent boolean NOT NULL DEFAULT true,
  status        public.child_status NOT NULL DEFAULT 'active',
  created_at    timestamptz NOT NULL DEFAULT now(),
  updated_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX childrens_room_id_idx ON public.childrens (room_id);

CREATE TRIGGER childrens_set_updated_at
  BEFORE UPDATE ON public.childrens
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.childrens ENABLE ROW LEVEL SECURITY;

CREATE POLICY childrens_select_same_daycare ON public.childrens
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1
      FROM public.rooms r
      WHERE r.id = room_id
        AND r.daycare_id = (SELECT public.current_user_daycare_id())
    )
  );

INSERT INTO public.childrens
  (room_id, full_name, birth_date, enrolled_at, allergy_tags, medical_notes)
SELECT r.id, v.full_name, v.birth_date, v.enrolled_at, v.allergy_tags, v.medical_notes
FROM (VALUES
  ('Mateo Fernández',  date '2022-03-12', date '2025-02-01', ARRAY['MANÍ'],    'Alergia al maní. Evitar frutos secos. Lleva inhalador en la mochila.'),
  ('Sofía Méndez',     date '2023-07-08', date '2025-03-01', ARRAY[]::text[], NULL::text),
  ('Benjamín Ruiz',    date '2022-01-21', date '2025-01-01', ARRAY[]::text[], NULL::text),
  ('Valentina Soto',   date '2023-11-03', date '2025-04-01', ARRAY[]::text[], NULL::text),
  ('Tomás Díaz',       date '2022-11-17', date '2025-02-01', ARRAY['LACTOSA'], 'Intolerancia a la lactosa. Evitar lácteos; en la merienda toma bebida vegetal.'),
  ('Emma Castro',      date '2023-05-05', date '2025-05-01', ARRAY[]::text[], NULL::text),
  ('Lucas Romero',     date '2022-09-30', date '2025-01-01', ARRAY[]::text[], NULL::text),
  ('Olivia Vega',      date '2024-02-14', date '2025-06-01', ARRAY[]::text[], NULL::text)
) AS v(full_name, birth_date, enrolled_at, allergy_tags, medical_notes)
JOIN public.rooms r ON r.name = 'Sala Soles'
 AND r.daycare_id = (SELECT id FROM public.daycares WHERE name = 'Guardería Sala Soles')
WHERE NOT EXISTS (
  SELECT 1 FROM public.childrens c
  WHERE c.room_id = r.id AND c.full_name = v.full_name
);
```

Convenciones:

- Persistencia en inglés (enums, valores `active`/`archived`); etiquetas en español solo en UI.
- `room_id` es obligatorio: no se puede crear un niño sin sala.
- Sin `parent_id`: un niño se crea sin padre asociado; el vínculo llega con `parent_children` en otra spec.
- `allergy_tags` usa el tipo array de Postgres, por simplicidad y como indica el diccionario.
- Excepción de idioma en `allergy_tags`: la semilla copia el texto literal del mock (`MANÍ`, `LACTOSA`), alineado con `normalizeAllergyTags()` en `components/kids/childFormat.ts`.
- `enrolled_at` de la semilla usa el día 1 del mes de `joinedLabel`, porque el mock solo guarda mes y año.
- `medical_notes` de la semilla es `allergyNote` de Mateo Fernández y Tomás Díaz; `NULL` para los otros seis.
- `age`, `initial`, `avatarTone` y `parents` del mock no se persisten; `photo_consent` y `status` quedan con el default (`true` y `active`).

## Plan de implementación

1. Crear `supabase/migrations/004_create_rooms_table.sql` con tabla, índice, trigger, RLS, política `rooms_select_same_daycare` y las tres salas semilla. Aplicar con `apply_migration` y verificar columnas, FK, `relrowsecurity`, política, trigger y las 3 filas.
2. Crear `supabase/migrations/005_create_childrens_table.sql` con enum `child_status`, tabla, índice, trigger, RLS, política `childrens_select_same_daycare` y la semilla de los ocho niños. Aplicar con `apply_migration` y verificar enum, columnas/defaults, FK `room_id NOT NULL`, índice, trigger, política y las 8 filas semilla.
3. Verificar con consultas de solo lectura: `information_schema.columns`, `pg_constraint`, `pg_policies`, `pg_enum`, `pg_trigger`, `list_migrations` y comparación del SQL remoto con los archivos versionados.
4. Probar en transacción con `ROLLBACK`: como `authenticated` con el JWT del staff de SPEC 08, `SELECT` solo devuelve salas y niños de «Guardería Sala Soles» (los 8 niños semilla); un niño puede insertarse sin padre; `INSERT` con `room_id` NULL falla; un niño en una sala de otra guardería no es visible.
5. Ejecutar `/verify-spec 11` para añadir el `## Informe de verificación` a esta spec (sin evidencia visual: spec de base de datos).

## Criterios de aceptación

- [x] Existe `public.rooms` con `id`, `daycare_id` FK → `public.daycares(id)` NOT NULL, `name` NOT NULL, `created_at` y `updated_at`.
- [x] `public.rooms` tiene índice en `daycare_id`, trigger `rooms_set_updated_at` y RLS habilitado con única política `SELECT` `rooms_select_same_daycare` para `authenticated` por `current_user_daycare_id()`, sin políticas de escritura.
- [x] Existen 3 filas semilla en `public.rooms`: `Sala Soles`, `Sala Lunas` y `Sala Estrellas`, asociadas a «Guardería Sala Soles» y sin duplicados.
- [x] Existen exactamente 8 filas semilla en `public.childrens`, todas en «Sala Soles», con los `full_name`, `birth_date` y `enrolled_at` del bloque SQL del modelo; `allergy_tags = {'MANÍ'}` para Mateo Fernández y `{'LACTOSA'}` para Tomás Díaz, `{}` para los otros seis; `medical_notes` no nulo solo en Mateo y Tomás; `photo_consent = true`, `status = 'active'` y ningún vínculo de padre.
- [x] Existe el enum `public.child_status` con valores `active` y `archived`.
- [x] Existe `public.childrens` con las 11 columnas del modelo, defaults indicados y `room_id` FK → `public.rooms(id)` NOT NULL.
- [x] `public.childrens` no tiene columna de padre ni depende de otra tabla para crearse.
- [x] `public.childrens` tiene índice en `room_id`, trigger `childrens_set_updated_at` y RLS habilitado con única política `SELECT` `childrens_select_same_daycare` para `authenticated`, sin políticas de escritura.
- [x] Como `authenticated` con el JWT del staff de SPEC 08, `SELECT` en `childrens` solo devuelve niños de salas de su guardería y no se ven filas de otra guardería.
- [x] `004_create_rooms_table.sql` y `005_create_childrens_table.sql` están versionados en `supabase/migrations/` (incluida la semilla de los 8 niños en `005`) y coinciden con las migraciones aplicadas vía `apply_migration`.
- [x] No hay cambios en `daycares`, `users`, enums previos, `data/mock.ts` ni en la UI.

## Informe de verificación

> **Fecha:** 2026-12-26
> **Resultado:** 11/11 criterios cumplidos
> **Arreglos necesarios:** Ninguno

| # | Criterio | Resultado | Evidencia |
| - | -------- | --------- | --------- |
| 1 | `public.rooms` con columnas y FK | ✅ | `information_schema.columns`: 5 columnas (`id` uuid PK `gen_random_uuid()`, `daycare_id` uuid NOT NULL, `name` text NOT NULL, `created_at`/`updated_at` timestamptz NOT NULL `now()`); `pg_constraint`: `rooms_pkey` y `rooms_daycare_id_fkey` → `daycares(id)`. |
| 2 | Índice, trigger, RLS y política de `rooms` | ✅ | `pg_indexes`: `rooms_daycare_id_idx` en `(daycare_id)`; `pg_trigger`: `rooms_set_updated_at` BEFORE UPDATE FOR EACH ROW `set_updated_at()`; `pg_class.relrowsecurity = true`; `pg_policies`: única política `rooms_select_same_daycare`, `SELECT`, rol `authenticated`, `USING (daycare_id = ( SELECT current_user_daycare_id()))`; sin políticas `INSERT`/`UPDATE`/`DELETE`. |
| 3 | 3 salas semilla sin duplicados | ✅ | `SELECT` sobre `public.rooms JOIN public.daycares`: exactamente 3 filas (`Sala Soles`, `Sala Lunas`, `Sala Estrellas`) con `daycare = 'Guardería Sala Soles'` y `created_at`/`updated_at` no nulos; consulta de duplicados por `(daycare_id, name)` devuelve 0 filas. |
| 4 | 8 niños semilla con datos y defaults | ✅ | `count(*)` de `public.childrens` = 8 (tras `ROLLBACK` de la prueba de escritura); las 8 filas en `Sala Soles` / `Guardería Sala Soles` con `birth_date` y `enrolled_at` del bloque SQL (p. ej. Mateo `2022-03-12`/`2025-02-01`, Olivia `2024-02-14`/`2025-06-01`); `allergy_tags`: Mateo `{MANÍ}`, Tomás `{LACTOSA}`, resto `{}`; `medical_notes` no nulo solo en Mateo y Tomás; todas `photo_consent = true`, `status = 'active'`; la tabla no tiene columna de padre; consulta de duplicados por `(room_id, full_name)` devuelve 0 filas. |
| 5 | Enum `public.child_status` | ✅ | `pg_type` + `pg_enum`: `child_status` con `active` (1) y `archived` (2). |
| 6 | `public.childrens` con 11 columnas, defaults y FK | ✅ | `information_schema.columns`: 11 columnas en orden del modelo; defaults `gen_random_uuid()` en `id`, `now()` en `created_at`/`updated_at`, `'{}'::text[]`, `true`, `'active'::child_status`; `room_id` uuid NOT NULL; `pg_constraint`: `childrens_pkey` y `childrens_room_id_fkey` → `rooms(id)`. |
| 7 | Sin columna de padre ni dependencia adicional | ✅ | Columnas de `childrens` (11) sin `parent_id`/equivalente; `pg_constraint` solo PK y FK `room_id`; en transacción con `ROLLBACK`, `INSERT` de un niño en `Sala Soles` solo con `room_id, full_name, birth_date, enrolled_at` tuvo éxito con defaults (`allergy_tags={}`, `photo_consent=true`, `status=active`); `INSERT` con `room_id NULL` falló con `not-null constraint` en `childrens.room_id`. |
| 8 | Índice, trigger, RLS y política de `childrens` | ✅ | `pg_indexes`: `childrens_room_id_idx` en `(room_id)`; `pg_trigger`: `childrens_set_updated_at` BEFORE UPDATE FOR EACH ROW `set_updated_at()`; `relrowsecurity = true`; `pg_policies`: única política `childrens_select_same_daycare`, `SELECT`, rol `authenticated`, `USING (EXISTS (SELECT 1 FROM rooms r WHERE r.id = childrens.room_id AND r.daycare_id = (SELECT current_user_daycare_id())))`; sin políticas de escritura. |
| 9 | RLS efectiva como `authenticated` (staff SPEC 08) | ✅ | Transacción con `ROLLBACK` y `set_config('request.jwt.claims','{"sub":"9c6e0f86-4b7a-4c2d-9f13-7b2fa5d8e411","role":"authenticated"}')` + `SET LOCAL ROLE authenticated`: `SELECT` en `rooms` devolvió solo las 3 salas de Sala Soles; `SELECT` en `childrens` devolvió los 8 semilla + el niño de prueba insertado en Sala Soles; 0 filas visibles de la sala y del niño creados en «Guardería Arcoíris»; `INSERT` en `childrens` y `rooms` rechazado con `42501 new row violates row-level security policy`; `UPDATE`/`DELETE` afectaron 0 filas. Tras `ROLLBACK`, la BD volvió a 3 salas y 8 niños. |
| 10 | Migraciones versionadas y coincidentes con las aplicadas | ✅ | `list_migrations` / `supabase_migrations.schema_migrations`: `20261226222951 004_create_rooms_table` y `20261226223016 005_create_childrens_table` aplicadas; el contenido remoto de `statements[1]` es idéntico al de `supabase/migrations/004_create_rooms_table.sql` y `005_create_childrens_table.sql`: `md5(statements[1])` = `2d4f1237efa6ee8422462297e8c84290` y `0d5054ec29abde9df88263e534b46e79`, iguales al MD5 de los archivos locales sin el salto de línea final (que `apply_migration` recorta). `005` incluye la semilla de los 8 niños. |
| 11 | Sin cambios colaterales | ✅ | `git status --short`: solo `specs/database/11-rooms-and-childrens-tables.md`, `supabase/migrations/004_create_rooms_table.sql` y `005_create_childrens_table.sql` (todos nuevos); `git diff` vacío (sin cambios en `daycares`, `users`, `data/mock.ts`, `app/` ni `components/`); en remoto `daycares` sigue con 4 filas y 5 columnas, `users` con 1 fila y 10 columnas, y los enums de `public` son solo `user_role`, `user_status` y el nuevo `child_status`. |

**Observaciones (fuera de los criterios, sin cambios):**

- `apply_migration` guarda `statements[1]` sin el salto de línea final del archivo local, por lo que `md5(statements[1])` coincide con el MD5 del archivo tras recortar el LF final; el contenido SQL es idéntico carácter a carácter.
- `get_advisors(type: "security")` no reporta avisos nuevos para `rooms` ni `childrens`; siguen los avisos preexistentes de SPEC 08 (`public.current_user_daycare_id()` y `public.rls_auto_enable()` ejecutables por `authenticated`/`anon` como `SECURITY DEFINER`, y «Leaked Password Protection Disabled»).
- Las pruebas de escritura y de RLS se ejecutaron dentro de `BEGIN ... ROLLBACK`; tras ellas, `public.rooms` conserva 3 filas y `public.childrens` 8 filas, sin restos de prueba.
- El estado de la spec se mantuvo en `Aprobado` durante la verificación; se actualizó a `Implementado` después, con confirmación explícita del usuario.

### Evidencia visual

No aplica — spec de base de datos.

## Decisiones tomadas y descartadas

- **Sí:** nombre de tabla `childrens`, según indicación del usuario aunque el diccionario use `children`.
- **Sí:** una sola spec (SPEC 11) pero dos archivos de migración (`004` para `rooms`, `005` para `childrens`).
- **Sí:** `room_id NOT NULL REFERENCES public.rooms(id)`; era el requisito «run ID obligatorio».
- **Sí:** `childrens` sin columna de padre; el vínculo va en `parent_children` (spec futura).
- **Sí:** `updated_at` + trigger `public.set_updated_at()` en `rooms`, por consistencia con `daycares` y `users` aunque el diccionario no lo liste.
- **Sí:** RLS de solo `SELECT` para `authenticated` en ambas tablas, siguiendo el patrón de SPEC 08; `service_role` escribe.
- **Sí:** semilla de las tres salas de `data/mock.ts` en «Guardería Sala Soles» para poder probar RLS con el staff de SPEC 08.
- **Sí:** `full_name`, `birth_date`, `enrolled_at` NOT NULL; `medical_notes` nullable; `allergy_tags` y `photo_consent` con defaults del diccionario.
- **Sí:** semilla de los 8 niños de `data/mock.ts` al final de `005`, todos en «Sala Soles».
- **Sí:** `enrolled_at` = día 1 del mes de `joinedLabel` (p. ej. «feb 2025» → `2025-02-01`), porque el mock solo indica mes y año.
- **Sí:** `allergy_tags` con el texto literal del mock (`MANÍ`, `LACTOSA`), excepción deliberada a la convención de inglés, alineada con `normalizeAllergyTags()` de `components/kids/childFormat.ts`.
- **Sí:** `medical_notes` = `allergyNote` de Mateo Fernández y Tomás Díaz; `NULL` en los demás.
- **No:** persistir `age`, `initial`, `avatarTone` ni `parents` del mock; Valentina Soto (`parents: []`) deja constancia de que los niños se crean sin padre.
- **No:** políticas de escritura por rol staff/admin en esta spec.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `childrens` depende de `rooms` y la semilla de `004` debe conocer el `daycare_id` de «Guardería Sala Soles» | Buscar el `daycare_id` dentro del `INSERT` con `SELECT id FROM public.daycares WHERE name = 'Guardería Sala Soles'`, nunca hardcodear UUID. |
| Semilla duplicada si se re-ejecuta | `INSERT ... SELECT ... WHERE NOT EXISTS` por `(daycare_id, name)` en `rooms` y por `(room_id, full_name)` en `childrens`. |
| `allergy_tags` en español rompe la convención de inglés del diccionario | Aceptado por indicación del usuario y coherente con `normalizeAllergyTags()`; si se adopta la convención inglesa hará falta una migración de datos. |
| La política de `childrens` consulta `public.rooms` bajo RLS | La subconsulta usa `EXISTS` directo sobre `rooms`; como ambas tablas pertenecen a la misma guardería, `rooms_select_same_daycare` deja ver la sala del mismo `daycare_id`. Verificar con prueba real; si hubiera recursión o filtrado inesperado, usar un helper `SECURITY DEFINER` análogo a `current_user_daycare_id()`. |

## Lo que NO está en esta spec

- `parent_children` y cualquier relación padre ↔ niño.
- Las demás tablas del diccionario (`invitations`, `posts`, `post_children`, `post_photos`, `reactions`, `comments`, `daily_summaries`, `devices`).
- Enums `relationship_type`, `invitation_status` y `post_type`.
- Políticas de escritura directa desde la app.
- Integración de la UI o migración de `data/mock.ts` a Supabase.

Cada uno de esos, si llega, va en su propia spec.
