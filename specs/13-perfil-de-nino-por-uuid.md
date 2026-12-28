# SPEC 13 — Perfil de niño real por UUID en `/kids/[id]` y 404 desde Supabase

> **Estado:** Aprobado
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

- [ ] `utils/supabase/kids.ts` exporta `getChildProfile(id)` memoizado con `cache()`, con `io()`, `requireAuth()`, cliente de servidor de cookies y consulta a `public.childrens` por `id` con `rooms(id, name)` embebido; sin `service_role`, `getSession()` ni variables de entorno nuevas.
- [ ] Un id que no es UUID (`/kids/mateo-fernandez`) devuelve 404 con la página por defecto de Next sin consultar Supabase.
- [ ] Un UUID inexistente (p. ej. `00000000-0000-0000-0000-000000000000`) devuelve 404 con la página por defecto de Next.
- [ ] Una fila de otra guardería no es visible por RLS y `getChildProfile` devuelve `null` (404), verificado con consulta/transacción de solo lectura o con `ROLLBACK`.
- [ ] Las 9 tarjetas de `/kids` enlazan a `/kids/<uuid>`; ninguna contiene slug ni `?created=1`.
- [ ] `/kids/098a64f5-d08a-42f7-a69a-1c4e422afd18` (Mateo Fernández) muestra «3 años · Sala Lunas», fecha de nacimiento «12 mar 2022», sala «Lunas» e ingreso «feb 2025»; Tomás Díaz muestra «Sala Estrellas» e «Intolerancia a la lactosa…»; Maria Victoria abre su perfil real con «Sala Estrellas», «Sin padres vinculados.» y sin notas de alergia.
- [ ] El aviso de alergias y notas sale solo de `allergy_tags` y `medical_notes`, cada texto una sola vez en Mateo y Tomás; un niño sin alergias ni notas no muestra el aviso.
- [ ] `ChildProfileView` ya no es cliente ni usa `useChildren`/`getChild`; `app/(app)/kids/[id]/page.tsx` no importa `data/mock.ts` ni lee `searchParams`; `/kids/<uuid>?created=1` renderiza el mismo perfil ignorando el parámetro.
- [ ] `LinkedParentsCard` muestra padres mock por `full_name` o «Sin padres vinculados.», conserva el botón «Vincular otro padre» sin funcionalidad (sin `onClick`) y no monta `LinkParentModal` ni usa `useChildren` o estado.
- [ ] `getChildProfile` devuelve `null` para ids inválidos/inexistentes, lanza en errores reales de Supabase y devuelve `{ child, room }` con `child.id` y `room.id` UUID reales y `room.shortName` sin el prefijo «Sala ».
- [ ] `mapChildRow` ya no copia `allergyNote` del mock y conserva `parents` del mock por coincidencia exacta de `full_name`.
- [ ] No hay migraciones ni cambios en `supabase/`, `public.childrens`, `public.rooms`, `data/mock.ts`, `ChildrenProvider` ni en el feed/`CreatePostModal`; la base sigue con las 9 filas.
- [ ] `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan; sin errores de consola ni overflow horizontal a 1440px y 390px; archivos, tipos y variables en inglés; copy visible en español.
- [ ] Nada de `references/` se importa desde `app/` ni se modifica.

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
