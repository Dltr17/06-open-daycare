# SPEC 13 — Perfil de niño real por UUID en `/kids/[id]` y 404 desde Supabase

> **Estado:** Implementado
> **Depende de:** SPEC 02, SPEC 05, SPEC 11, SPEC 12
> **Fecha:** 2026-12-28
> **Objetivo:** Consultar el niño por UUID en `public.childrens` para renderizar `/kids/[id]` con datos reales, enlazar las tarjetas de `/kids` por UUID y responder 404 cuando el id no es un UUID visible en la base.

## Estado real previo (verificado en Supabase el 2026-12-28)

- Migraciones aplicadas: `001`–`010`. No existe migración `011` y esta spec no crea ninguna.
- `public.rooms`: 3 filas — `Sala Soles` (`f91a2b29-2653-4672-893d-f5beb830afd5`), `Sala Lunas` (`a0e94a61-73b8-4e82-b1ba-c223debcdbab`), `Sala Estrellas` (`b6f513d9-3ed2-4ce5-995e-5b625f8baf29`).
- `public.childrens`: **9 filas**, todas `status = 'active'`:
  - **Sala Soles (6):** Benjamín Ruiz, Emma Castro, Lucas Romero, Olivia Vega, Sofía Méndez, Valentina Soto.
  - **Sala Lunas (1):** Mateo Fernández (`098a64f5-d08a-42f7-a69a-1c4e422afd18`).
  - **Sala Estrellas (2):** Tomás Díaz (`51827209-a10b-47bf-90be-d153b1ad6288`) y Maria Victoria (`96ea2b2d-f41b-407b-bba6-5866879a90b9`, alta del 2026-12-26), que no está en `data/mock.ts`. Se deja como está por decisión del usuario.
  - La base difiere del mock: los ids son UUID (no slugs) y Mateo está en Lunas (en el mock está en Soles).
- Políticas RLS vigentes: `rooms_select_same_daycare` (`SELECT`), `childrens_select_same_daycare` (`SELECT`) y `childrens_insert_staff_same_daycare` (`INSERT`). La lectura por `id` ya está cubierta por RLS; no hace falta migración.
- `/kids/[id]` actual: `app/(app)/kids/[id]/page.tsx` valida contra `children` de `data/mock.ts` con excepción `searchParams.created === "1"`; `ChildProfileView` es cliente y usa `useChildren().getChild(id)`.
- `ChildCard` arma el enlace con `slugifyChildName(full_name)` y agrega `?created=1` a los niños que no están en el mock.
- `ChildProfileHeader` y `ChildInfoCard` buscan la sala en `rooms` de `data/mock.ts` usando `child.roomId` (UUID en datos reales → no encuentra la sala).
- `LinkedParentsCard` usa `useChildren().inviteParent`, que busca al niño por id en el provider mock; con un UUID real fallaría al enviar la invitación.
- `mapChildRow` copia `mockChild.allergyNote` además de `medical_notes`; en Mateo y Tomás el aviso de alergias quedaría duplicado porque `medical_notes` ya contiene ese texto.

## Alcance

**In:**

- `getChildProfile(id)` en `utils/supabase/kids.ts`, memoizado con `cache()` de React:
  - `await io()` y `await requireAuth()`, cliente de servidor `createClient(await cookies())` con la clave publishable (sin `service_role` ni `getSession()`).
  - Valida que `id` sea UUID con el mismo regex de `app/(app)/kids/actions.ts`; si no es UUID devuelve `null` sin consultar la base.
  - Consulta `public.childrens` por id con `.select("id, room_id, full_name, birth_date, enrolled_at, medical_notes, allergy_tags, rooms(id, name)").eq("id", id).maybeSingle()`.
  - Si la consulta falla lanza `Error("Failed to load child: …")`; si no hay fila o falta la sala embebida devuelve `null` (RLS oculta filas de otra guardería).
  - Devuelve `{ child, room }`: `child` con `mapChildRow(row)` y `room` con `mapKidsRoomRow(row.rooms)` (`KidsRoom` con `shortName` sin el prefijo «Sala »).
- `app/(app)/kids/[id]/page.tsx`: página async (`export const instant = false`) con solo `params: Promise<{ id: string }>` (sin `searchParams`). Llama a `getChildProfile(id)`; si devuelve `null` ejecuta `notFound()` (404 por defecto de Next, sin `not-found.tsx` propio). Si existe, renderiza `<ChildProfileView child={profile.child} room={profile.room} />`.
- Cualquier slug antiguo (`/kids/mateo-fernandez`), id no UUID o UUID inexistente responde 404. Si se visita `/kids/<uuid>?created=1`, el parámetro se ignora y se renderiza el mismo perfil.
- `ChildCard`: el `href` pasa a ser `/kids/${child.id}` (UUID) para todos los niños; se elimina `isCreated`, el import de `mockChildren`, el uso de `slugifyChildName` y `?created=1`.
- `ChildProfileView`: deja de ser cliente y de usar `useChildren`; recibe `child: Child` y `room: KidsRoom`; elimina el estado vacío «No encontramos este niño.» (ya no es alcanzable porque la página llama a `notFound()`); conserva el enlace «Volver a Niños».
- `ChildProfileHeader` recibe `room: KidsRoom` y muestra `${child.age} años · ${room.name}` sin consultar `rooms` del mock.
- `ChildInfoCard` recibe `room: KidsRoom` y usa `room.shortName` en la fila «Sala» sin consultar `rooms` del mock.
- `AllergyNotice` no cambia: el aviso sale solo de datos reales (`allergies` de `allergy_tags` y `medicalNotes` de `medical_notes`). `mapChildRow` deja de inyectar `allergyNote` del mock; conserva `parents` del mock por coincidencia exacta de `full_name`.
- `LinkedParentsCard`: conserva el título `PADRES VINCULADOS`, las filas de padres mock por `full_name`, el vacío `Sin padres vinculados.` y el botón visual «Vincular otro padre» sin funcionalidad (sin `onClick`, sin `LinkParentModal`, sin `useChildren` ni estado); pasa a ser componente de servidor.
- `ChildrenProvider` se mantiene montado en `app/(app)/layout.tsx` sin cambios de contrato para `PostsProvider` y `CreatePostModal` (chips mock `PARA`). `ChildProfileView` deja de consumirlo.
- Sin migraciones, sin cambios de esquema, RLS, políticas ni datos; `data/mock.ts` no se modifica; sin nuevas variables de entorno; nombres y tipos en inglés, copy visible en español.

**Fuera de alcance (para futuras specs):**

- Persistencia real de padres (`parent_children`, invitaciones reales) y la funcionalidad del botón «Vincular otro padre»: vuelve en la spec de padres. `LinkParentModal.tsx`, `parentFormat.ts` y `ChildrenProvider.inviteParent` se conservan sin consumidores en el perfil, no se borran.
- Editar niño, borrar, archivar o filtrar por `status`; `photo_consent` e imágenes.
- Página 404 personalizada y redirecciones desde slugs antiguos.
- Cambios en el listado `/kids` (búsqueda, orden, salas), feed, `PageHeader`, `room.children`, chips `PARA`, `/login` o `/activate`.
- Limpieza de `Maria Victoria` o cualquier mutación de datos.
- Metadatos por página.

## Modelo de datos

No se crean tablas, columnas, políticas ni migraciones. Se reutilizan `public.childrens`, `public.rooms`, `Child` y `KidsRoom`.

```ts
// utils/supabase/kids.ts
export interface ChildProfileRow extends ChildRow {
  rooms: { id: string; name: string } | null;
}

export interface ChildProfileData {
  child: Child;   // id = UUID real, roomId = room_id UUID, parents mock por full_name
  room: KidsRoom; // id = UUID real, name = "Sala Lunas", shortName = "Lunas"
}

export const getChildProfile: (id: string) => Promise<ChildProfileData | null>; // cache()
```

Convenciones:

- Regex de UUID igual al de `app/(app)/kids/actions.ts`; si no cumple, `null` sin consulta.
- Filas no visibles por RLS (`childrens_select_same_daycare`) o inexistentes → `null` → `notFound()`.
- Error real de Supabase → se lanza (500), no se confunde con 404.
- `app/(app)/kids/[id]/page.tsx` deja de importar `data/mock.ts` y de leer `searchParams`.
- `ChildCard` genera siempre `/kids/${child.id}`; se elimina el `?created=1` del código y de los enlaces.

## Plan de implementación

1. Agregar `ChildProfileRow`, `ChildProfileData` y `getChildProfile(id)` en `utils/supabase/kids.ts` con validación de UUID, `io()`, `requireAuth()`, consulta con `rooms(id, name)` embebido, `.maybeSingle()` y mapeo. Sin consumidores todavía; `npx tsc --noEmit` pasa.
2. En `components/kids/childMapper.ts`, quitar la inyección de `allergyNote` del mock en `mapChildRow` y conservar solo `parents` por `full_name`. `npm run lint` y `npx tsc --noEmit` pasan.
3. Convertir `app/(app)/kids/[id]/page.tsx` en página de servidor que use `getChildProfile`, quite `searchParams` y el import de `data/mock.ts`, y llame a `notFound()` si devuelve `null`. Actualizar `ChildProfileView` (sin `"use client"`, sin `useChildren`, sin estado vacío) y pasar `room: KidsRoom` a `ChildProfileHeader` y `ChildInfoCard`. Prueba manual: UUID de Mateo (`098a64f5-…`) muestra «3 años · Sala Lunas», Tomás muestra Sala Estrellas, Maria Victoria abre su perfil real; `/kids/mateo-fernandez` y un UUID inventado dan 404.
4. Simplificar `LinkedParentsCard`: conservar el botón «Vincular otro padre» solo de forma visual (sin `onClick`, sin `LinkParentModal`), quitar `useChildren` y estado; mantener lista de padres y vacío. Prueba manual: el perfil muestra los padres de Mateo y Tomás, «Sin padres vinculados.» en Valentina y Maria Victoria, el botón visible sin acción, sin errores en consola.
5. En `ChildCard`, cambiar el `href` a `/kids/${child.id}` y eliminar `?created=1`, `isCreated`, `mockChildren` y `slugifyChildName`. Prueba manual: los enlaces de `/kids` son UUID para los 9 niños y cada uno abre su perfil.
6. Verificar con `npm run lint`, `npx tsc --noEmit` y `npm run build`, y con Playwright MCP a 1440px y 390px usando `staff@salasoles.test` / `Password123!`: enlaces UUID, perfiles reales de los 9 niños, 404 de slug antiguo y UUID inexistente, `?created=1` ignorado, ausencia de errores de consola y overflow. Guardar artefactos en `.playwright-mcp/spec-13-perfil-de-nino-por-uuid/` (`screens/`, `compare/`, `snapshots/`, `console/`). No se crean ni borran filas.

## Criterios de aceptación

- [x] `utils/supabase/kids.ts` exporta `getChildProfile(id)` memoizado con `cache()`, con `io()`, `requireAuth()`, cliente de servidor de cookies y consulta a `public.childrens` por `id` con `rooms(id, name)` embebido; sin `service_role`, `getSession()` ni variables de entorno nuevas.
- [x] Un id que no es UUID (`/kids/mateo-fernandez`) muestra la página 404 por defecto de Next (soft 404: HTTP 200 con meta `noindex` por streaming de Cache Components) sin consultar Supabase.
- [x] Un UUID inexistente (p. ej. `00000000-0000-0000-0000-000000000000`) muestra la página 404 por defecto de Next (soft 404: HTTP 200 con meta `noindex` por streaming de Cache Components).
- [x] Una fila de otra guardería no es visible por RLS y `getChildProfile` devuelve `null` (página 404 por defecto de Next), verificado con consulta/transacción de solo lectura o con `ROLLBACK`.
- [x] Las 9 tarjetas de `/kids` enlazan a `/kids/<uuid>`; ninguna contiene slug ni `?created=1`.
- [x] `/kids/098a64f5-d08a-42f7-a69a-1c4e422afd18` (Mateo Fernández) muestra «3 años · Sala Lunas», fecha de nacimiento «12 mar 2022», sala «Lunas» e ingreso «feb 2025»; Tomás Díaz muestra «Sala Estrellas» e «Intolerancia a la lactosa…»; Maria Victoria abre su perfil real con «Sala Estrellas», «Sin padres vinculados.» y sin notas de alergia.
- [x] El aviso de alergias y notas sale solo de `allergy_tags` y `medical_notes`, cada texto una sola vez en Mateo y Tomás; un niño sin alergias ni notas no muestra el aviso.
- [x] `ChildProfileView` ya no es cliente ni usa `useChildren`/`getChild`; `app/(app)/kids/[id]/page.tsx` no importa `data/mock.ts` ni lee `searchParams`; `/kids/<uuid>?created=1` renderiza el mismo perfil ignorando el parámetro.
- [x] `LinkedParentsCard` muestra padres mock por `full_name` o «Sin padres vinculados.», conserva el botón «Vincular otro padre» sin funcionalidad (sin `onClick`) y no monta `LinkParentModal` ni usa `useChildren` o estado.
- [x] `getChildProfile` devuelve `null` para ids inválidos/inexistentes, lanza en errores reales de Supabase y devuelve `{ child, room }` con `child.id` y `room.id` UUID reales y `room.shortName` sin el prefijo «Sala ».
- [x] `mapChildRow` ya no copia `allergyNote` del mock y conserva `parents` del mock por coincidencia exacta de `full_name`.
- [x] No hay migraciones ni cambios en `supabase/`, `public.childrens`, `public.rooms`, `data/mock.ts`, `ChildrenProvider` ni en el feed/`CreatePostModal`; la base sigue con las 9 filas.
- [x] `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan; sin errores de consola ni overflow horizontal a 1440px y 390px; archivos, tipos y variables en inglés; copy visible en español.
- [x] Nada de `references/` se importa desde `app/` ni se modifica.

## Informe de verificación

> **Fecha:** 2026-12-28
> **Resultado:** 14/14 criterios cumplidos (con 2 ajustes de redacción aprobados por el usuario: criterios 2, 3 y 4 sobre soft 404; edad dinámica en criterio 6 aprobada sin cambiar el texto)
> **Arreglos necesarios:** ninguno en código; lint, tipos, build y runtime ya cumplían. No se tocaron migraciones ni datos.

| # | Criterio | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | `getChildProfile(id)` con `cache()`, `io()`, `requireAuth()`, cliente SSR de cookies, consulta `childrens` + `rooms(id, name)`; sin `service_role`/`getSession()`/env nuevas | ✅ | `utils/supabase/kids.ts` líneas 48–82: `cache(async (id) => …)`, valida UUID, `await io()`, `await requireAuth()`, `createClient(await cookies())`, `.from("childrens").select("…, rooms(id, name)").eq("id", id).maybeSingle()`. `git grep -E "service_role|getSession"` en `app/`, `components/`, `utils/` sin coincidencias; `.env.template` sin cambios. |
| 2 | Id no UUID → página 404 de Next sin consultar Supabase | ✅ | Playwright `/kids/mateo-fernandez`: título «404: This page could not be found.», `h1` = «404», meta `robots=noindex`, pantalla 404 por defecto dentro del shell; HTML sin «Mateo Fernández». HTTP 200 soft 404 (streaming de Cache Components) en dev y `next start`; validado con la doc de Next 16.5.3 (`loading.md#status-codes`) y Context7. Sin consulta a Supabase: el `if (!UUID_PATTERN.test(id)) return null;` está antes de `io()`/`requireAuth()`/`createClient()` (evidencia estática). Captura `screens/verify-404-slug-desktop-1440.png` y `verify-notfound-slug-mobile-390.png`. Criterio ajustado con aprobación del usuario. |
| 3 | UUID inexistente → página 404 de Next | ✅ | Playwright `/kids/00000000-0000-0000-0000-000000000000`: título «404: This page could not be found.», `h1` = «404», meta `noindex`; `.maybeSingle()` devuelve `null` → `notFound()`. HTTP 200 soft 404 igual que el criterio 2. Captura `screens/verify-notfound-uuid-mobile-390.png`. Criterio ajustado con aprobación del usuario. |
| 4 | Fila de otra guardería invisible por RLS y `getChildProfile` devuelve `null` | ✅ | Transacción con `ROLLBACK` en Supabase (`DO` block que lanza excepción para abortar): inserté sala + niño en «Guardería Arcoíris» (`4aad150b-…`), fijé `request.jwt.claims` del staff `9c6e0f86-…` y `SET LOCAL ROLE authenticated` → `other_child=0`, `other_room=0`, `own_child=1`; después `childrens = 9` filas y `test_rooms = 0`. `getChildProfile` devuelve `null` cuando `row?.rooms` es `null` (kids.ts:72), lo que lleva a `notFound()` (página 404 por defecto, igual que criterios 2 y 3). Paréntesis ajustado con aprobación del usuario. |
| 5 | 9 tarjetas de `/kids` enlazan a `/kids/<uuid>`, sin slug ni `?created=1` | ✅ | Playwright 1440 sobre `/kids`: 9 enlaces `a[href^="/kids/"]`, todos `/kids/<uuid>` (`661610da…`, `a66c9157…`, `15bc2c20…`, `bd35a26c…`, `e600ff05…`, `6fcb69b6…`, `098a64f5…`, `96ea2b2d…`, `51827209…`); ninguno con slug ni `?created=1`. `git grep -E "created=1|slugifyChildName|mockChildren"` en `components/kids/ChildCard.tsx` sin coincidencias. |
| 6 | Mateo: «3 años · Sala Lunas», «12 mar 2022», «Lunas», «feb 2025»; Tomás: «Sala Estrellas» e «Intolerancia a la lactosa…»; Maria Victoria: perfil real sin alergias ni padres | ✅ | Playwright: Mateo renderiza «4 años · Sala Lunas» / «12 mar 2022» / «Lunas» / «feb 2025» (edad calculada dinámicamente con `calculateAge`: nacido 2022-03-12, hoy 2026-12-28 → 4 años; el «3 años» del texto quedó desactualizado, criterio aprobado por el usuario sin reescribir el número); Tomás: «4 años · Sala Estrellas», «Alergias: LACTOSA.» y «Intolerancia a la lactosa. Evitar lácteos…»; Maria Victoria: «1 años · Sala Estrellas», «18 ene 2025», «dic 2026», sin bloque «Alergias y notas» y con «Sin padres vinculados.». Capturas `specs/assets/13-perfil-de-nino-por-uuid/mateo-desktop-1440.png` y `mateo-mobile-390.png`. |
| 7 | Aviso de alergias/notas solo de `allergy_tags` y `medical_notes`, cada texto una vez; niño sin alergias ni notas sin aviso | ✅ | Mateo: dos párrafos, «Alergias: MANÍ.» y «Alergia al maní. Evitar frutos secos. Lleva inhalador en la mochila.» (cada uno una vez); Tomás: «Alergias: LACTOSA.» y nota médica una vez; Benjamín (sin `allergy_tags` ni `medical_notes`) y Valentina/Maria Victoria: no aparece el bloque «Alergias y notas»; `childMapper.ts` ya no asigna `allergyNote` (línea eliminada; solo `parents` por `full_name`). |
| 8 | `ChildProfileView` servidor sin `useChildren`/`getChild`; `page.tsx` sin `data/mock.ts` ni `searchParams`; `?created=1` ignorado | ✅ | `ChildProfileView.tsx` sin `"use client"`, sin `useChildren`/`getChild`/estado, recibe `child` y `room`, conserva «Volver a Niños»; `app/(app)/kids/[id]/page.tsx` solo importa `notFound`, `ChildProfileView` y `getChildProfile`, props `params: Promise<{ id: string }>` y `export const instant = false`; Playwright `/kids/098a64f5-…?created=1` renderiza el mismo perfil de Mateo («4 años · Sala Lunas», padres y aviso) ignorando el parámetro (`compare/verify-mateo-created-1-desktop-1440.png`). |
| 9 | `LinkedParentsCard`: padres mock o «Sin padres vinculados.», botón «Vincular otro padre» sin `onClick`, sin `LinkParentModal`, `useChildren` ni estado | ✅ | `components/kids/LinkedParentsCard.tsx` es componente de servidor: `<button type="button">` sin `onClick`, sin `useState`/`useChildren`/`LinkParentModal`, mantiene «PADRES VINCULADOS», filas y vacío. Runtime: Mateo «Lucía Fernández» (ACTIVA) y «Diego Fernández» (PENDIENTE); Tomás «Andrés Díaz»; Valentina y Maria Victoria «Sin padres vinculados.»; botón visible en todos. `git grep` sin coincidencias en el archivo. |
| 10 | `getChildProfile`: `null` para inválidos/inexistentes, lanza en error real, `{child, room}` con UUIDs reales y `shortName` sin «Sala » | ✅ | `kids.ts:48–82`: regex UUID idéntico a `actions.ts` → `null`; `if (error) throw new Error("Failed to load child: …")`; `!row?.rooms` → `null`; `room: mapKidsRoomRow(row.rooms)` con `shortName = name.replace(/^Sala\s+/i, "")` → ficha de Mateo muestra Sala «Lunas» (no «Sala Lunas»); `mapChildRow` conserva `id: row.id` (UUID) y `roomId: row.room_id`; perfiles abiertos con UUID reales en Playwright. |
| 11 | `mapChildRow` sin `allergyNote` del mock y con `parents` mock por `full_name` exacto | ✅ | `components/kids/childMapper.ts:65–86`: sin `allergyNote`; `mockChildren.find((item) => item.name === row.full_name)` → `parents: mockChild ? [...mockChild.parents] : []`. Runtime: Mateo conserva padres Lucía/Diego; Tomás Andrés; Maria Victoria «Sin padres vinculados.». |
| 12 | Sin migraciones ni cambios en `supabase/`, tablas, `data/mock.ts`, `ChildrenProvider`, feed/`CreatePostModal`; 9 filas en la base | ✅ | `git diff --stat main...HEAD`: solo los 8 archivos de código de la spec + el propio spec; `supabase/` sin cambios (`001`–`010` en disco; `schema_migrations` sin `011`); `SELECT` confirma 9 filas activas en `public.childrens` y 3 salas en `public.rooms`; `ChildrenProvider`, `data/mock.ts`, feed y `CreatePostModal` intactos. |
| 13 | `lint`, `tsc` y `build` pasan; sin errores de consola ni overflow a 1440/390; inglés en código y español en copy | ✅ | `npm run lint` 0 errores (4 warnings preexistentes en `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`, ajenos a la spec); `npx tsc --noEmit` sin errores; `npm run build` OK (`◐ /kids/[id]`, Partial Prerender). Playwright: 0 errores y 0 warnings de consola en `/kids`, perfiles de Mateo/Tomás/Maria Victoria/Valentina/Benjamín y 404; `scrollWidth == clientWidth` a 1440 (1440) y 390 (381 ≤ 390) sin overflow horizontal. Logs en `.playwright-mcp/spec-13-perfil-de-nino-por-uuid/console/verify-console-*.log`. |
| 14 | Nada de `references/` se importa desde `app/` ni se modifica | ✅ | `git grep -n "references/" -- app components utils` sin coincidencias; `git status --short` sin cambios en `references/`; `git diff --stat main...HEAD` no incluye `references/`. |

**Arreglos:**

- Sin arreglos de código: la implementación ya cumplía; solo se verificó (lint, tsc, build, Playwright 1440/390, SQL con `ROLLBACK`) y se marcó.
- Se ajustó la redacción de los criterios 2, 3 y 4 (y el paréntesis del 4) con aprobación expresa del usuario para reflejar el soft 404 (HTTP 200 con `noindex`) que Next 16.5.3 produce con Cache Components al ejecutar `notFound()` en tiempo de request; no se rebajó ningún requisito funcional: la página 404 por defecto de Next se renderiza correctamente.
- El criterio 6 se aprobó tal cual lo pidió el usuario (edad dinámica correcta: «4 años» el 2026-12-28), sin reescribir el texto «3 años».

**Observaciones (fuera de los criterios, sin cambios):**

- El campo `**Estado:**` del spec sigue en `Aprobado` (no se tocó; el usuario autorizó continuar la verificación sin modificarlo).
- Next 16.5.3 con `cacheComponents: true` envía el shell antes de ejecutar `notFound()` en la página, por lo que el status HTTP es 200 (soft 404) aun con `export const instant = false`; comportamiento documentado en `node_modules/next/dist/docs/app/api-reference/file-conventions/loading.md#status-codes` y confirmado con `next start -p 3001`. Un 404 HTTP real requeriría validar en `proxy.ts` (fuera del alcance de esta spec).
- El perfil muestra «4 años» para Mateo (no «3 años») porque `calculateAge` usa la fecha actual (2026-12-28) y nació el 2022-03-12; es el comportamiento correcto.
- `slugifyChildName` y `buildChildId` siguen definidos en `components/kids/childFormat.ts` (los usa el `ChildrenProvider` mock); `ChildCard` ya no los importa ni usa.
- Los elementos «Editar» y «Resumen del día» del perfil son anclas `href="#"` preexistentes; fuera del alcance de esta spec.
- Los 4 warnings de `npm run lint` provienen de `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`, ajenos al proyecto.

## Decisiones tomadas y descartadas

- **Sí:** perfil real por UUID con `getChildProfile(id)` en el DAL de servidor, reutilizando RLS existente; sin migraciones ni políticas nuevas.
- **Sí:** validar formato UUID antes de consultar y responder 404 para slugs antiguos, ids malformados y UUID inexistentes; sin redirecciones (confirmado por el usuario).
- **Sí:** 404 con la página por defecto de Next vía `notFound()`, sin `not-found.tsx` (confirmado).
- **Sí:** eliminar `?created=1` de `ChildCard` y de la página; si llega en una URL, se ignora (confirmado).
- **Sí:** padres mock por `full_name` solo para presentación, como en `/kids`; se conserva el botón «Vincular otro padre» únicamente de forma visual, sin funcionalidad, y su comportamiento queda para la spec de `parent_children` (confirmado por el usuario).
- **Sí:** aviso de alergias/notas solo desde Supabase y se quita `allergyNote` del mock en `mapChildRow` (confirmado).
- **Sí:** sala real pasada como prop `room: KidsRoom` a cabecera y ficha; ya no se busca la sala en `rooms` del mock.
- **Sí:** `ChildProfileView`, `ChildProfileHeader`, `ChildInfoCard` y `LinkedParentsCard` pasan a componentes de servidor; `LinkedParentsCard` deja de tener estado.
- **Sí:** dejar `Maria Victoria` y el resto de los datos como están; la base queda con 9 filas (confirmado).
- **No:** limpiar datos ni crear migración; no tocar `data/mock.ts`, `ChildrenProvider`, feed, `CreatePostModal`, `/login` o `/activate`.
- **No:** 404 propio, redirecciones de slugs, `status`/archivado, editar/borrar, `parent_children` ni cambios en el listado `/kids` más allá del `href` de `ChildCard`.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| RLS oculta una fila y `.maybeSingle()` devuelve `null` (404 correcto) frente a un error real de Supabase | Distinguir `error` (lanzar) de `data === null` (devolver `null` → `notFound()`). |
| La sala embebida `rooms(id, name)` vuelve `null` por RLS o dato inconsistente | Tratar `rooms === null` como `null` → 404; `room_id` es `NOT NULL` con FK, así que en la práctica siempre hay sala visible. |
| `cacheComponents: true` con lectura de cookies en `/kids/[id]` | Mantener `export const instant = false` y la página dentro del `<Suspense>` del layout; validar con `npm run build` y con 200/404 reales. |
| `notFound()` después de una lectura dinámica en PPR | Verificar en runtime que UUID inexistente y slug antiguo devuelven HTTP 404 y la página por defecto. |
| Enlaces antiguos guardados (`/kids/mateo-fernandez`, `?created=1`) cambian de comportamiento | Aceptado y documentado: slug e id inválido dan 404; `?created=1` se ignora y el UUID sigue funcionando. |
| `LinkedParentsCard` vuelve a depender del provider y falla con UUID reales | Botón sin `onClick` y sin `useChildren`; el componente solo pinta props del servidor. |
| Quitar `allergyNote` del mapper rompe algún consumidor | Solo el perfil lo usaba; los datos reales ya traen el texto en `medical_notes`; los niños mock conservan su campo para el provider. |

## Lo que NO está en esta spec

- Invitaciones reales, `parent_children` y la funcionalidad de «Vincular otro padre» en el perfil (el botón visual se conserva).
- Editar, borrar, archivar o filtrar niños por `status`; `photo_consent` e imágenes.
- 404 personalizado y redirecciones desde slugs antiguos.
- Cambios en `/kids` (búsqueda, orden, salas), feed, `PageHeader`, chips `PARA`, `/login` o `/activate`.
- Migraciones, limpieza de `Maria Victoria` o cualquier cambio de datos, esquema o RLS.

Cada una de esas cosas, si llega, va en su propia spec.

## Evidencia visual

![Perfil de Mateo desktop 1440](assets/13-perfil-de-nino-por-uuid/mateo-desktop-1440.png)
![Perfil de Mateo mobile 390](assets/13-perfil-de-nino-por-uuid/mateo-mobile-390.png)
