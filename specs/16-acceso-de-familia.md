# SPEC 16 — Acceso de solo lectura para familiares

> **Estado:** Borrador
> **Depende de:** SPEC 02, SPEC 09, SPEC 12, SPEC 13, SPEC 14
> **Fecha:** 2026-12-28
> **Objetivo:** Limitar a los padres, madres y tutores (`role = 'parent'`) al feed de solo lectura y a la lista de sus propios niños vinculados, con toda la información del niño en modo lectura y sin acciones de creación ni vinculación.

## Estado real previo (verificado en Supabase y en el código el 2026-12-28)

- `public.users.role` usa `user_role` (`staff`, `parent`, `admin`); la activación de SPEC 14 crea padres con `role = 'parent'`, `status = 'active'` y filas en `public.parent_children`.
- `public.childrens` tiene `childrens_select_same_daycare`: cualquier `authenticated` de la misma guardería ve **todos** los niños. `parent_children_select_same_daycare` permite a cualquier `authenticated` de la misma guardería leer **todos** los vínculos.
- `utils/supabase/kids.ts` (`getKidsData`, `getChildProfile`) usa `requireAuth()` y no filtra por rol; un padre ve los 9 niños y puede abrir cualquier `/kids/[uuid]`.
- `components/ui/Sidebar.tsx` y `NavLinks.tsx` muestran a todos los roles «Nueva publicación», Feed, Niños, Avisos y Mi cuenta.
- `app/(app)/page.tsx` muestra `ComposerCard` y `PostCard` incluye «publicado por vos» y «Editar»; no hay guard de rol en `createChild` (`app/(app)/kids/actions.ts`) ni en `createParentInvitation` (`app/(app)/kids/[id]/actions.ts`) más allá de RLS/RPC.
- `KidsDirectory`/`KidsHeader` muestran «Agregar niño»; `ChildProfileHeader` muestra «Editar»; `LinkedParentsCard` muestra «Vincular otro padre» y monta `LinkParentModal` para todos los roles.
- El feed sigue alimentado por `data/mock.ts` (SPEC 01/12); no existen todavía `posts` ni publicaciones reales en Supabase.

## Alcance

**In:**

- Migración `supabase/migrations/018_parent_access_rls.sql`:
  - Función auxiliar `public.is_parent_linked_child(p_child_id uuid)` (`SECURITY DEFINER`, `STABLE`, `search_path = public`, `REVOKE ALL` de `PUBLIC`/`anon`, `GRANT EXECUTE` a `authenticated`) que consulta `parent_children` para `auth.uid()` sin recursión de RLS.
  - Reemplazo de `childrens_select_same_daycare`: staff/admin conserva el acceso de su guardería; `parent` solo puede seleccionar niños con los que está vinculado en `parent_children`.
  - Reemplazo de `parent_children_select_same_daycare`: staff/admin conserva el acceso de su guardería; `parent` solo puede leer vínculos de sus propios niños (incluidos los demás padres de ese niño). Sin políticas de `INSERT`/`UPDATE`/`DELETE` para padres (ya inexistentes).
  - Sin cambios en `invitations`, `users`, `rooms`, `daycares` ni `childrens_insert_staff_same_daycare`.
- DAL `utils/supabase/kids.ts`:
  - Usa `requireAppUser()` en lugar de `requireAuth()`.
  - `getKidsData()`: para `role = 'parent'`, filtra `children` a los `child_id` de `parent_children` donde `parent_id = auth.uid()`, y filtra `rooms` a las salas que contienen esos niños (evita salas vacías). Para staff/admin, sin cambios.
  - `getChildProfile(id)`: para `role = 'parent'`, devuelve `null` si el niño no está vinculado al usuario; para staff/admin, sin cambios. `parents` sigue armándose con `getParentsByChildIds`.
- Guards de rol en servidor:
  - `utils/supabase/auth.ts`: helper `isStaffRole(role)` para `staff`/`admin`.
  - `app/(app)/kids/actions.ts`: `createChild` rechaza explícitamente a `role = 'parent'` con «No tenés permisos para agregar niños.» antes de intentar el `INSERT`.
  - `app/(app)/kids/[id]/actions.ts`: `createParentInvitation` rechaza explícitamente a `role = 'parent'` con «No tenés permisos para invitar padres.» antes de llamar al RPC.
- Navegación y feed de solo lectura:
  - `components/ui/Sidebar.tsx`: `NewPostButton` solo para `staff`/`admin` en desktop y en `MobileDrawer`.
  - `components/ui/NavLinks.tsx`: recibe `role`; para `parent` muestra únicamente **Feed** y **Niños**. Para staff/admin mantiene los cuatro ítems actuales.
  - `app/(app)/page.tsx`: `ComposerCard` solo para `staff`/`admin`.
  - `components/home/FeedPosts.tsx` y `components/home/PostCard.tsx`: reciben `canEdit`; para `parent` ocultan el enlace «Editar» y el texto «publicado por vos» (muestran solo la hora del post).
- Directorio y perfil en modo lectura:
  - `components/kids/KidsDirectory.tsx` y `KidsHeader.tsx`: reciben `canManage`; para `parent` ocultan «Agregar niño» y no montan `AddChildModal`. La búsqueda por nombre sigue funcionando sobre sus propios niños.
  - `ChildCard.tsx` conserva el contador de padres y el badge `VINCULAR` derivado de datos reales (no se modifica).
  - `components/kids/ChildProfileView.tsx` y `ChildProfileHeader.tsx`: reciben `canManage`; para `parent` ocultan el botón «Editar» y conservan encabezado, `AllergyNotice` y `ChildInfoCard` con toda la información del niño.
  - `components/kids/LinkedParentsCard.tsx`: recibe `canManage`; para `parent` muestra las filas `ACTIVA`/`PENDIENTE` en solo lectura y **oculta «Vincular otro padre»**, sin montar `LinkParentModal`.
- `proxy.ts`, `AUTH_ROUTES`, `/login`, `/activate`, `data/mock.ts`, `references/` y los permisos de staff/admin no cambian.

**Fuera de alcance (para futuras specs):**

- Feed real con datos de Supabase filtrados por hijo/sala (hoy el feed es mock y lo ven todos los roles).
- Pestañas «Avisos» y «Mi cuenta» (inertes) ni nuevos permisos para ellas.
- Endurecer `users_select_same_daycare` para padres (hoy cualquier `authenticated` de la guardería ve nombres de `public.users`).
- Edición de niños, gestión de vínculos, reenviar/cancelar invitaciones o cambio de rol de un padre.
- Acceso de padres a niños de otra guardería o a cuentas de otros padres.

## Modelo de datos

```sql
-- 018_parent_access_rls.sql
CREATE FUNCTION public.is_parent_linked_child(p_child_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.parent_children pc
    WHERE pc.child_id = p_child_id
      AND pc.parent_id = (SELECT auth.uid())
  );
$$;

REVOKE ALL ON FUNCTION public.is_parent_linked_child(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_parent_linked_child(uuid) TO authenticated;
```

```ts
// utils/supabase/auth.ts
export function isStaffRole(role: UserRole): boolean; // role === "staff" || role === "admin"
```

Convenciones:

- `UserRole` se mantiene en `utils/user.ts` (`staff`, `parent`, `admin`); visible copy en español; identificadores en inglés.
- `canManage` / `canEdit` son `true` solo para `staff`/`admin`; se pasan desde Server Components hacia Client Components.
- La lista de `/kids` para `parent` sigue agrupada por sala y ordenada por `full_name` (`localeCompare("es")`); si un padre tiene varios hijos en la misma sala, aparecen todos en esa sección.

## Plan de implementación

1. **Migración 018 (RLS).** Crear `supabase/migrations/018_parent_access_rls.sql` y aplicarla con `apply_migration`. Verificar con `pg_policies`, `pg_proc` y transacciones con `ROLLBACK` simulando `authenticated`: staff de la guardería ve todos los niños y vínculos; un padre de prueba con 2 vínculos ve solo esos 2 niños y los vínculos de esos niños; no ve niños ni vínculos de otros; no puede `INSERT`/`UPDATE`/`DELETE` en `childrens` ni `parent_children`; otro rol o guardería queda bloqueado. `npm run build` sigue pasando.
2. **DAL filtrado.** Actualizar `utils/supabase/kids.ts` (`requireAppUser`, filtro de `children`/`rooms` en `getKidsData` y control de vínculo en `getChildProfile`). `npx tsc --noEmit` pasa.
3. **Guards de servidor.** Agregar `isStaffRole` en `utils/supabase/auth.ts` y rechazos tempranos por rol en `app/(app)/kids/actions.ts` y `app/(app)/kids/[id]/actions.ts`. Verificar que los mensajes «No tenés permisos para agregar niños.» y «No tenés permisos para invitar padres.» se devuelvan sin tocar la base.
4. **Navegación y feed.** Actualizar `Sidebar.tsx`, `NavLinks.tsx`, `app/(app)/page.tsx`, `FeedPosts.tsx` y `PostCard.tsx` para que un padre vea solo Feed y Niños, sin «Nueva publicación», sin composer, sin «Editar» y sin «publicado por vos».
5. **Directorio y perfil.** Actualizar `KidsDirectory.tsx`, `KidsHeader.tsx`, `ChildProfileView.tsx`, `ChildProfileHeader.tsx` y `LinkedParentsCard.tsx` con `canManage`: sin «Agregar niño», sin «Editar», sin «Vincular otro padre» y sin `AddChildModal`/`LinkParentModal`; toda la información del niño y la lista de padres en solo lectura.
6. **Verificación y limpieza.** Crear y aplicar migración de prueba que siembre un padre temporal vinculado a dos niños de la misma sala (y, si hace falta, a otro niño no vinculado en otra sala para comprobar el bloqueo); ejecutar `npm run lint`, `npx tsc --noEmit`, `npm run build`; probar con Playwright a 1440px y 390px: login del padre, menú reducido, feed sin crear/editar, `/kids` con solo sus dos hijos en la misma sala, perfil completo sin «Editar» ni «Vincular otro padre», `/kids/<otro-uuid>` → 404, llamada directa a acciones bloqueada, consola y overflow; guardar artefactos en `.playwright-mcp/spec-16-acceso-de-familia/` y capturas en `specs/assets/16-acceso-de-familia/`; aplicar migración de limpieza que elimine usuarios, vínculos y datos de prueba, dejando 9 niños, 1 staff, 0 padres de prueba.

## Criterios de aceptación

- [ ] Existe `018_parent_access_rls.sql` aplicada con `apply_migration`: crea `is_parent_linked_child(uuid)` `SECURITY DEFINER`, `STABLE`, `search_path = public`, con `REVOKE`/`GRANT` explícitos, y reemplaza las políticas `childrens_select_same_daycare` y `parent_children_select_same_daycare`.
- [ ] Con RLS, staff/admin de la guardería sigue viendo todos los niños y vínculos de su guardería; un padre ve únicamente los niños vinculados en `parent_children` y los vínculos de esos niños; no ve niños ni vínculos de otros padres ni de otras guarderías.
- [ ] Con RLS, un padre no puede `INSERT`, `UPDATE` ni `DELETE` en `parent_children` ni `childrens`; tampoco puede crear ni actualizar invitaciones.
- [ ] `getKidsData()` devuelve a un padre solo sus niños vinculados y solo las salas que los contienen, agrupados y ordenados como en SPEC 12; staff/admin conserva el listado completo.
- [ ] `getChildProfile(id)` devuelve `null` (404 en `/kids/[id]`) cuando un padre abre un niño que no está vinculado a él; con un niño vinculado devuelve `{ child, room, parents }` reales.
- [ ] Un padre con varios hijos en la misma sala ve todos en la lista de `/kids` y al abrir cualquiera ve toda su información (encabezado, edad, sala, alergias/notas, fecha de nacimiento e ingreso, padres vinculados).
- [ ] La navegación de un padre muestra solo «Feed» y «Niños» en sidebar desktop y drawer mobile; no aparece «Nueva publicación», «Avisos» ni «Mi cuenta». Staff/admin conserva la navegación actual.
- [ ] En el feed de un padre no aparecen «Compartí un momento…», «publicado por vos» ni «Editar»; solo puede visualizar publicaciones.
- [ ] En `/kids` de un padre no aparece «Agregar niño» ni `AddChildModal`; en `/kids/[id]` no aparece «Editar» ni «Vincular otro padre» y no se monta `LinkParentModal`.
- [ ] `LinkedParentsCard` muestra para el padre las filas `ACTIVA`/`PENDIENTE` de los padres de ese niño en solo lectura, sin botón de invitación.
- [ ] `createChild` y `createParentInvitation` rechazan a `role = 'parent'` en servidor con los mensajes exactos «No tenés permisos para agregar niños.» y «No tenés permisos para invitar padres.», sin escribir en la base.
- [ ] El comportamiento de staff/admin en `/`, `/kids`, `/kids/[id]`, alta de niños e invitaciones es idéntico al de SPEC 12–14.
- [ ] `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan; sin errores de consola ni overflow horizontal a 1440px y 390px.
- [ ] Al terminar la verificación no quedan padres, vínculos, invitaciones ni usuarios de prueba en Supabase; los 9 niños y el staff inicial siguen intactos.

## Decisiones tomadas y descartadas

- **Sí:** helper `SECURITY DEFINER` `is_parent_linked_child` para que las políticas de `childrens` y `parent_children` no consulten `parent_children` bajo RLS y eviten recursión. Sigue el patrón de `current_user_daycare_id()` de SPEC 08.
- **Sí:** un padre ve la lista de padres vinculados de **sus** hijos en solo lectura. «Toda la información del niño» incluye quiénes son su familia; se oculta únicamente la acción «Vincular otro padre».
- **Sí:** `/kids` para padres filtra también salas. Evita mostrar tres encabezados de sala con «No hay niños en esta sala» cuando el padre solo tiene hijos en una.
- **Sí:** `canManage` calculado en servidor desde `role` y pasado como prop; la UI no decide permisos desde `user_metadata` ni desde estado del cliente.
- **No:** filtrar el contenido real del feed en esta spec. Hoy el feed es mock (SPEC 01/12) y no hay tabla `posts`; el filtrado por hijo/sala requiere su propia spec de feed real.
- **No:** modificar `users_select_same_daycare` ni `invitations` en esta spec. El riesgo de lectura de nombres de `public.users` por un padre autenticado queda documentado para una futura spec de endurecimiento de RLS.
- **No:** cambiar `proxy.ts`, `/login` ni `/activate`; la activación de nuevos padres (SPEC 14/15) sigue igual.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Recursión de RLS entre `childrens` y `parent_children` | `is_parent_linked_child` es `SECURITY DEFINER` con `search_path = public` y `REVOKE`/`GRANT`; las políticas no consultan `parent_children` bajo RLS del llamador. |
| `users_select_same_daycare` sigue permitiendo leer nombres de toda la guardería | Documentado como fuera de alcance; se ataca en una futura spec de RLS de `users`, sin impacto en la lista de niños de esta spec. |
| El feed mock muestra publicaciones de todos los niños a los padres | El feed real filtrado por `parent_children` queda para la spec de feed real; esta spec solo quita acciones de creación/edición. |
| Datos de prueba de padres en Auth y `parent_children` | Se insertan y eliminan exclusivamente mediante migraciones versionadas aplicadas con `apply_migration`. |

## Lo que NO está en esta spec

- Feed real ni filtrado de publicaciones por hijo/sala.
- Pestañas «Avisos» y «Mi cuenta», ni nuevas pantallas para padres.
- Endurecimiento de `users` RLS, edición/baja de niños o gestión de vínculos e invitaciones.
- Cambios en `proxy.ts`, `/login`, `/activate`, `data/mock.ts` ni `references/`.
