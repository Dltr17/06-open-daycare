# SPEC 12 — Niños reales en `/kids` y alta persistente en Supabase

> **Estado:** Aprobado
> **Depende de:** SPEC 02, SPEC 04, SPEC 08, SPEC 09, SPEC 10, SPEC 11
> **Fecha:** 2026-12-26
> **Objetivo:** Listar los niños reales de `public.childrens` agrupados por las salas de `public.rooms` en `/kids`, filtrarlos por nombre y persistir el alta del modal «Agregar niño» en Supabase con una política RLS de inserción para staff/admin.

## Estado real previo (verificado en Supabase el 2026-12-26)

- Migraciones aplicadas: `001_create_daycares_table`, `002_create_users_table`, `003_seed_staff_user`, `004_create_rooms_table`, `005_create_childrens_table`. No existe migración `006`.
- `public.rooms`: 3 filas (`Sala Soles`, `Sala Lunas`, `Sala Estrellas`) en «Guardería Sala Soles».
- `public.childrens`: 8 filas semilla con `status = 'active'`, `photo_consent = true`. Distribución actual real: **Sala Soles 6** (Sofía Méndez, Benjamín Ruiz, Valentina Soto, Emma Castro, Lucas Romero, Olivia Vega), **Sala Lunas 1** (Mateo Fernández), **Sala Estrellas 1** (Tomás Díaz). Esta distribución difiere del informe de SPEC 11 («8 en Sala Soles»); la base es la fuente de verdad y esta spec no mueve datos semilla.
- Políticas RLS existentes: `rooms_select_same_daycare` y `childrens_select_same_daycare` (solo `SELECT`, `authenticated`). **No existe política `INSERT`**: hoy la app no puede guardar niños en `public.childrens`.
- Usuario staff de prueba: `staff@salasoles.test` / `Password123!`; en `public.users` figura como `Martha Martínez`, `role = 'staff'`, `status = 'active'`, guardería «Guardería Sala Soles».
- `/kids` actual: `KidsDirectory` → `KidsSearch` (buscador y secciones desde `rooms` mock) + `AddChildModal` (alta en memoria en `ChildrenProvider`). `ChildCard` enlaza con slug a `/kids/[id]`; `/kids/[id]`, `CreatePostModal` y `PostsProvider` también consumen `ChildrenProvider`.

## Alcance

**In:**

- Migración `supabase/migrations/006_childrens_insert_policy.sql` con la política `childrens_insert_staff_same_daycare` (`FOR INSERT TO authenticated`) cuyo `WITH CHECK` exige `room_id` de una sala de la guardería del usuario (`public.current_user_daycare_id()`) y rol `staff` o `admin` en `public.users` (`auth.uid()`). Sin políticas `UPDATE`/`DELETE`, sin cambios de columnas y sin tocar los datos semilla. Aplicada con `apply_migration`.
- DAL de servidor en `utils/supabase/kids.ts`: `getKidsData()` memoizado con `cache()` de React e `io()`, usando `createClient(await cookies())` bajo `requireAuth()`/`getClaims()` y la clave publishable (sin `service_role`). Lee `public.rooms` y `public.childrens` con la RLS existente.
- `getKidsData()` devuelve las salas con orden fijo `Sala Soles`, `Sala Lunas`, `Sala Estrellas` y, de ahí en adelante, alfabético (fallback para futuras salas); los niños se ordenan por `full_name` con `localeCompare("es")` dentro de cada sala.
- Mapeador puro `components/kids/childMapper.ts` de fila `public.childrens` → `Child` de `data/mock.ts`: `id` = UUID, `roomId` = `room_id`, `name` = `full_name`, `initial` derivada de `full_name`, `age` desde `birth_date` (`calculateAge`), `birthDateLabel` (`formatBirthDateLabel`), `joinedLabel` desde `enrolled_at` (`mmm yyyy`), `allergies` desde `allergy_tags` (`normalizeAllergyTags`), `medicalNotes` desde `medical_notes`, `avatarTone` determinista por UUID sobre `avatarToneOrder`, y `parents`/`allergyNote` por coincidencia exacta de `full_name` con `data/mock.ts` (los 8 semilla conservan sus padres mock; cualquier niño nuevo tiene `parents: []` y `allergyNote: undefined`).
- `app/(app)/kids/page.tsx` pasa a ser async (`export const instant = false`), obtiene `getKidsData()` y pasa `rooms` y `children` como props a `KidsDirectory`.
- `KidsDirectory` y `KidsSearch` consumen las props reales en lugar de `useChildren()`: mismo buscador por nombre sin distinguir mayúsculas (`toLocaleLowerCase("es").includes`), secciones por sala real con contador derivado, ocultar salas sin coincidencias al buscar, «No encontramos niños con ese nombre.» y «No hay niños en esta sala.».
- `AddChildModal` recibe `rooms: KidsRoom[]` reales (UUID + etiqueta `shortName` derivada quitando el prefijo «Sala ») y, al Guardar con datos válidos, invoca la Server Action `createChild` en `app/(app)/kids/actions.ts`. Mantiene diseño, accesibilidad (`showModal()`, focus trap, `Esc`, backdrop, retorno de foco), validación inline y chips de alergias de SPEC 04, y añade estado pendiente («Guardando…», botón deshabilitado, `aria-busy="true"`) y un error general en español si la acción falla.
- `createChild` (`"use server"`): verifica sesión con `requireAuth()`, revalida nombre, fecha real no futura y `roomId` UUID, normaliza alergias y notas, e inserta en `public.childrens` con `room_id`, `full_name`, `birth_date`, `enrolled_at` = fecha local de hoy (`YYYY-MM-DD`), `allergy_tags` y `medical_notes` (solo si no está vacío), dejando `photo_consent` y `status` en sus defaults. Devuelve `{ ok: true, id }` o `{ ok: false, error }` con mensaje en español (incluido rechazo por RLS). Tras éxito, el modal cierra, resetea el formulario, limpia la búsqueda y `router.refresh()` recarga la lista desde Supabase.
- `ChildCard` deriva el `href` con un slug del `full_name` (reutilizando la normalización de `buildChildId`) y añade `?created=1` solo a los niños creados en la sesión, conservando los enlaces actuales de los 8 semilla (p. ej. `/kids/mateo-fernandez`).
- `ChildrenProvider` se mantiene montado en `app/(app)/layout.tsx` y sin cambios de contrato para el perfil mock (`/kids/[id]`), `CreatePostModal` y `PostsProvider`.
- Identificadores en inglés y copy visible en español; sin nuevas variables de entorno; sin `references/` importado ni modificado.

**Fuera de alcance (para futuras specs):**

- Migrar `/kids/[id]` a UUIDs reales: consulta a `public.childrens`, 404 por base de datos y eliminación de `?created=1` y del marcador en `ChildCard`. Queda listo para la siguiente spec.
- `parent_children`, invitaciones reales y persistencia de padres: los padres siguen siendo los del mock por coincidencia de `full_name`.
- Actualizar el feed, `room.children`, `PageHeader` ni los chips «PARA» de `CreatePostModal`/`PostsProvider` a datos reales.
- Filtro por sala, orden interactivo, paginación, edición, archivado (`status = archived`), borrado, consentimiento de fotos (`photo_consent`) e imágenes.
- Cambios en `data/mock.ts`, en los datos semilla de `public.rooms`/`public.childrens`, en el esquema de tablas existentes ni en `/login` o `/activate`.

## Modelo de datos

No se crean columnas ni tablas. Se reutilizan `public.rooms` y `public.childrens` de SPEC 11, el enum `child_status` y el tipo `Child` de `data/mock.ts`.

```sql
-- 006_childrens_insert_policy.sql
CREATE POLICY childrens_insert_staff_same_daycare ON public.childrens
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.rooms r
      WHERE r.id = room_id
        AND r.daycare_id = (SELECT public.current_user_daycare_id())
    )
    AND EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = (SELECT auth.uid())
        AND u.role IN ('staff', 'admin')
    )
  );
```

```ts
// utils/supabase/kids.ts
export interface KidsRoomRow {
  id: string;
  name: string;
  daycare_id: string;
}

export interface ChildRow {
  id: string;
  room_id: string;
  full_name: string;
  birth_date: string;       // "YYYY-MM-DD"
  enrolled_at: string;      // "YYYY-MM-DD"
  medical_notes: string | null;
  allergy_tags: string[];
}

// components/kids/childMapper.ts
export interface KidsRoom {
  id: string;               // UUID de public.rooms
  name: string;             // "Sala Soles"
  shortName: string;        // "Soles"
}

export interface KidsSection {
  room: KidsRoom;
  children: Child[];        // Child de data/mock.ts, con id = UUID y roomId = room.id
}

// app/(app)/kids/actions.ts
export interface NewChildInput {
  name: string;
  birthDate: string;        // "YYYY-MM-DD" del input date
  roomId: string;           // UUID de public.rooms
  allergies: string[];
  medicalNotes: string;
}

export type CreateChildResult =
  | { ok: true; id: string }
  | { ok: false; error: string };
```

Convenciones:

- `enrolled_at = hoy` (fecha local del servidor) para las altas nuevas; los 8 semilla conservan su `enrolled_at` existente (día 1 del mes).
- `allergy_tags` mantiene el literal en mayúsculas del mock (`MANÍ`, `LACTOSA`), coherente con `normalizeAllergyTags()` de SPEC 11.
- `medical_notes` se guarda con `trim` y como `NULL` si queda vacío.
- `initial` = primer carácter de `full_name` con `toLocaleUpperCase("es")`; `avatarTone` = `avatarToneOrder[index(UUID) % 5]` para que un mismo niño mantenga su tono entre renders y navegaciones.
- `allergyNote` de los semilla proviene del mock por `full_name`; `medicalNotes` proviene siempre de `medical_notes`.
- Sin `parent_children`: los padres se adjuntan solo para presentación por coincidencia exacta de `full_name` contra `data/mock.ts`; los niños nuevos quedan con `parents: []` y muestran el badge `VINCULAR` (salvo alergia).
- La Server Action usa el cliente de servidor de cookies (`utils/supabase/server.ts`) y `requireAuth()`; nunca `service_role` ni `getSession()`.
- Los mensajes de error de `createChild` reutilizan los textos de validación de SPEC 04 y añaden «No tenés permisos para agregar niños.» para rechazo RLS y «No pudimos guardar el niño. Intentá de nuevo.» para el resto.

## Plan de implementación

1. Crear `supabase/migrations/006_childrens_insert_policy.sql`, aplicarlo con `apply_migration` y verificar con `pg_policies` y una prueba en transacción con `ROLLBACK`: como `authenticated` staff de «Guardería Sala Soles», `INSERT` en `Sala Soles` tiene éxito; `INSERT` con `room_id` de otra guardería y `INSERT` como `parent` fallan por RLS. Tras el `ROLLBACK`, `childrens` sigue con 8 filas.
2. Crear `utils/supabase/kids.ts` (`getKidsData`) y `components/kids/childMapper.ts` (mapeo, orden fijo de salas, orden de niños y `children` por sala). Comprobar con la sesión staff que se obtienen 3 salas (Soles 6, Lunas 1, Estrellas 1) y 8 niños con sus padres mock por nombre. `npx tsc --noEmit` pasa.
3. Crear `app/(app)/kids/actions.ts` con `createChild` y su validación de servidor; añadir a `AddChildModal` la prop `rooms: KidsRoom[]`, el estado pendiente y el error general. Sin conectar todavía: el modal sigue guardando en memoria y la app compila.
4. Convertir `app/(app)/kids/page.tsx` en async con `getKidsData()` (`export const instant = false`), pasar `rooms` y `children` a `KidsDirectory` y `KidsSearch`, y conectar `handleSave` a `createChild` + `router.refresh()`. Quitar `useChildren()` de `KidsDirectory` y `KidsSearch`; conservar `ChildrenProvider` en `(app)/layout.tsx` para el perfil, el feed y `CreatePostModal`.
5. Ajustar `ChildCard` para derivar el `href` por slug de `full_name` con `?created=1` en los niños creados en la sesión, sin tocar `app/(app)/kids/[id]/page.tsx` ni `ChildrenProvider`.
6. Verificar con `npm run lint`, `npx tsc --noEmit`, `npm run build` y Playwright MCP a 1440px y 390px: listado real agrupado, búsqueda por nombre, alta que persiste tras recarga, errores de validación y de permisos, enlaces de los 8 semilla y ausencia de regresión en feed, perfil mock y modal de publicación. Guardar artefactos en `.playwright-mcp/spec-12-kids-y-alta-en-supabase/` (`screens/`, `compare/`, `snapshots/`, `console/`).

## Criterios de aceptación

- [ ] Existe `supabase/migrations/006_childrens_insert_policy.sql` aplicada vía `apply_migration`, con la política nueva `childrens_insert_staff_same_daycare` (`INSERT`, `authenticated`) y sin políticas `UPDATE`/`DELETE` nuevas ni cambios en columnas o datos semilla.
- [ ] Como `authenticated` staff de «Guardería Sala Soles», `INSERT` en `public.childrens` con una sala propia tiene éxito; con `room_id` de otra guardería falla por RLS; como `parent` falla por RLS.
- [ ] `/kids` muestra las 3 salas reales en orden `SALA SOLES`, `SALA LUNAS`, `SALA ESTRELLAS` con contadores derivados (6, 1 y 1 al momento de verificar) y los 8 niños reales con nombre, edad e inicial derivados de `public.childrens`.
- [ ] El buscador filtra por nombre en todas las salas sin distinguir mayúsculas, oculta las salas sin coincidencias y muestra «No encontramos niños con ese nombre.» cuando no hay resultados.
- [ ] Los badges de alergia (`MANÍ`, `LACTOSA`) y `VINCULAR` salen de `allergy_tags` y de los `parents` derivados por `full_name`; Mateo Fernández (Lunas) y Tomás Díaz (Estrellas) conservan sus notas médicas y padres mock.
- [ ] El modal «Agregar niño» ofrece las salas reales y conserva el diseño, la accesibilidad, las validaciones inline y los chips de SPEC 04.
- [ ] Guardar con datos válidos inserta una fila en `public.childrens` con `enrolled_at` = hoy, `status = 'active'`, `photo_consent = true`, cierra y resetea el modal, limpia la búsqueda y muestra el niño en su sala tras `router.refresh()`.
- [ ] El niño agregado sigue visible tras recargar `/kids`, incrementa el contador de su sala y su tarjeta enlaza a `/kids/<slug>?created=1` con `parents: []` y badge `VINCULAR` (o de alergia si tiene).
- [ ] Mientras la Server Action está pendiente, «Guardar» queda deshabilitado con «Guardando…» y `aria-busy="true"`; un fallo de RLS o de red muestra un error inline en español sin cerrar el modal ni agregar filas en Supabase.
- [ ] Los 8 niños semilla enlazan a sus perfiles mock actuales por slug sin 404 inesperados; `/kids/[id]`, `ChildrenProvider`, el feed y `CreatePostModal` no cambian.
- [ ] `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan; sin errores en consola ni overflow horizontal a 1440px y 390px; archivos, tipos y variables en inglés, copy visible en español.
- [ ] Nada de `references/` se importa desde `app/` ni se modifica.

## Decisiones tomadas y descartadas

- **Sí:** nueva spec 12 sobre las migraciones `001`–`005` ya aplicadas, sin reescribir ni duplicar los datos semilla existentes.
- **Sí:** listado agrupado por salas reales de `public.rooms`, con orden fijo `Soles`, `Lunas`, `Estrellas` en la UI (sin columna `sort_order` en la base).
- **Sí:** «filtro de niños» = únicamente la búsqueda por nombre existente, ahora sobre datos reales; sin selector de sala.
- **Sí:** RLS `INSERT` acotada a `staff`/`admin` y a la guardería del usuario, comprobada en el `WITH CHECK`.
- **Sí:** Server Action con cliente de servidor de cookies + `router.refresh()`, siguiendo el patrón SSR del proyecto; sin `service_role`.
- **Sí:** padres mock por coincidencia exacta de `full_name` mientras no exista `parent_children`.
- **Sí:** enlaces por slug derivado de `full_name` y `?created=1` en los niños nuevos para no romper `/kids/[id]` en esta spec.
- **No:** migrar `/kids/[id]`, el 404 por UUID ni el contador del feed: quedan explícitamente para la siguiente spec.
- **No:** política `INSERT` para `parent`, ni `UPDATE`/`DELETE`, ni archivado, ni `parent_children`, ni columnas nuevas en `rooms`/`childrens`.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `cacheComponents: true` y lectura de cookies en `/kids` | `getKidsData()` tras `await requireAuth()` en página async con `export const instant = false`, dentro del `<Suspense>` de `(app)/layout.tsx`; validar con `npm run build`. |
| El `INSERT` sea rechazado por RLS de forma poco clara | `WITH CHECK` explícito sobre `rooms` + `users`, prueba en `ROLLBACK` para staff y parent, y mapeo del error a mensaje en español en `createChild`. |
| `ChildrenProvider` y `/kids` tengan dos fuentes de datos distintas | Documentado en alcance y decisiones: `/kids` usa props del servidor; perfil, feed y post modal siguen con el provider mock hasta la siguiente spec. |
| `router.refresh()` no actualice la lista tras el alta | La página es dinámica (lee cookies) y `createChild` no usa caché estática; verificar persistencia tras recarga en Playwright. |
| El orden de salas o de niños varíe entre ejecuciones | Orden fijo de salas en `getKidsData()` y orden estable de niños por `full_name` (`localeCompare("es")`). |
| Datos semilla distintos de lo que dice el informe de SPEC 11 | La distribución real verificada (Soles 6, Lunas 1, Estrellas 1) es la fuente de verdad; los criterios y la verificación se basan en el estado de la base, no en el informe. |

## Lo que NO está en esta spec

- `/kids/[id]` por UUID, eliminación de `?created=1` y 404 desde base de datos.
- `parent_children`, invitaciones reales y persistencia de padres.
- Datos reales en el feed, `PageHeader`, `CreatePostModal` o `PostsProvider`.
- Edición, archivado, borrado, filtros de sala, paginación, imágenes o consentimiento de fotos.
- Cambios en los datos semilla, en el esquema existente de `rooms`/`childrens` o en `/login` y `/activate`.

Cada una de esas cosas, si llega, va en su propia spec.
