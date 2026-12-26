# SPEC 10 — Perfil real y nombre de guardería tras iniciar sesión

> **Estado:** Borrador
> **Depende de:** SPEC 01, SPEC 06, SPEC 08, SPEC 09
> **Fecha:** 2026-12-26
> **Objetivo:** Leer `public.users` y `public.daycares` en servidor tras el login para que el shell autenticado, el encabezado del feed y el autor de las publicaciones nuevas muestren el nombre real de la persona y de la guardería en lugar de `data/mock.ts`.

## Alcance

**In:**

- Extender el DAL de `utils/supabase/auth.ts` con `getAppUser()` (memoizado con `cache()` de React) y `requireAppUser()`, que leen el perfil de `public.users` y su guardería embebida de `public.daycares` usando el cliente de servidor con la clave publishable y las políticas RLS existentes (`users_select_same_daycare` y `daycares_read`). Sin migraciones ni cambios de esquema.
- Tipos `UserRole` (`"staff" | "parent" | "admin"`) y `AppUser` (`id`, `fullName`, `role`, `initial`, `daycare: { id, name }`) en `utils/user.ts`, junto con los formateadores `formatUserRole(role)` y `formatUserInitial(fullName)`.
- Traducción del rol a español para la línea de perfil de la sidebar: `staff` → «Maestra», `parent` → «Familia», `admin` → «Administración». Sin sufijo de sala.
- `app/(app)/layout.tsx` obtiene `appUser` con `await requireAppUser()` dentro de `AuthenticatedShell` y lo pasa como prop a `Sidebar`, `MobileTopBar` y `PostsProvider`.
- `app/(app)/page.tsx` pasa a ser async, obtiene `appUser` con `await requireAppUser()` (reutiliza el resultado cacheado del layout) y lo pasa como prop a `PageHeader` y `ComposerCard`.
- `components/ui/Brand.tsx` acepta prop opcional `daycareName?: string`. Si se pasa (vacío o no), muestra ese texto como nombre de guardería en lugar de `room.name`; si se omite, conserva el fallback mock `room.name`. Si el texto es vacío, no renderiza la línea.
- `components/ui/Sidebar.tsx`: `Sidebar` y `SidebarContent` reciben `user: AppUser`; el logo usa `daycareName={user.daycare.name}`, el avatar `user.initial`, el nombre `user.fullName` y el rol `formatUserRole(user.role)`. Aplica también al drawer mobile.
- `components/ui/MobileDrawer.tsx` recibe `user: AppUser` y lo pasa a `SidebarContent`.
- `components/ui/MobileTopBar.tsx` recibe `user: AppUser`; muestra `user.initial` en el avatar y `daycareName={user.daycare.name}` en `<Brand compact />`.
- `components/home/PageHeader.tsx` recibe `user: AppUser`: el eyebrow muestra `daycares.name` en mayúsculas sin prefijo adicional («GUARDERÍA SALA SOLES»; si el nombre viene vacío, «GUARDERÍA») y el saludo usa el primer nombre de `user.fullName` («Buenas, Sofía»). El subtítulo `{room.children} niños · {room.dateLabel}` sigue con datos mock.
- `components/home/ComposerCard.tsx` recibe `user: AppUser` y muestra `user.initial` en el avatar.
- `components/home/postFormat.ts` (`buildPost`) y `components/home/PostsProvider.tsx`: las publicaciones creadas en la sesión usan `user.fullName` e `user.initial` como `author` e `initial` («Sofía Martínez», «S»).
- Limpieza de `data/mock.ts`: se eliminan el export `currentUser` y la interfaz `CurrentUser` al quedar sin consumidores. `room`, `invitation`, `navItems`, `rooms` y los datos mock de feed y niños se mantienen.
- Verificación funcional y visual con Playwright MCP usando el usuario semilla `staff@salasoles.test` / `Password123!` a 1440px y 390px, con artefactos en `.playwright-mcp/spec-10-perfil-y-guarderia-reales/`.

**Fuera de alcance (para futuras specs):**

- `/login` y `/activate` siguen con datos mock: `AuthBrandPanel` muestra «🌿 Guardería Sala Soles», `Brand compact` del login mobile muestra «Sala Soles» e `InviteCard` muestra «Mateo · Sala Soles». No leen `daycares` sin sesión.
- Feed, publicaciones existentes, niños, salas y contadores siguen con `data/mock.ts`: los 3 posts mock, `room.children`, `room.dateLabel`, los nombres de sala en `KidsSearch`, `ChildProfileHeader`, `ChildInfoCard` y `AddChildModal`.
- Asignar sala al usuario o agregar «· Soles» a la etiqueta de rol: `public.users` no tiene `room_id` y la tabla `rooms` no existe.
- Roles y permisos: sin redirección por rol, sin vista de familia y sin restricciones por `role`/`status`.
- Mostrar `avatar_url`: el avatar sigue siendo la inicial en un círculo.
- Edición de perfil desde la app y actualización en tiempo real: los cambios de `full_name` o `daycares.name` en la base se ven en la siguiente navegación o recarga, sin suscripción a Supabase Realtime.
- Flujo de `/activate` real (`signUp`, códigos de invitación y tabla `invitations`).
- Avatar o insignia de guardería en el panel de marca de `/login`.

## Modelo de datos

No se crean tablas, columnas, políticas ni migraciones. Se leen las tablas existentes `public.users` y `public.daycares` (SPEC 08 y SPEC 07).

Tipos y formateadores puros en `utils/user.ts` (sin imports de servidor ni de cliente, para poder usarse en componentes server y client):

```ts
export type UserRole = "staff" | "parent" | "admin";

export interface AppUser {
  id: string;
  fullName: string;
  role: UserRole;
  initial: string;
  daycare: { id: string; name: string };
}

export function formatUserRole(role: UserRole): string;
export function formatUserInitial(fullName: string): string;
```

Contrato del DAL en `utils/supabase/auth.ts`:

```ts
export function getCurrentUser(): Promise<AuthUser | null>; // existente, sin cambios
export function requireAuth(): Promise<AuthUser>; // existente, sin cambios
export function getAppUser(): Promise<AppUser | null>; // nuevo, memoizado con cache()
export function requireAppUser(): Promise<AppUser>; // nuevo
```

Convenciones:

- `getAppUser()` llama a `getCurrentUser()`; si no hay sesión devuelve `null`. Después crea el cliente de servidor con `createClient(await cookies())` (mismo patrón que `getCurrentUser()`) y ejecuta:

  ```ts
  supabase
    .from("users")
    .select("full_name, role, daycare_id, daycares(id, name)")
    .eq("id", authUser.id)
    .maybeSingle();
  ```

  La fila se tipa con una interfaz local `UserProfileRow` (`full_name`, `role`, `daycare_id`, `daycares: { id, name } | null`) porque el proyecto no genera tipos de `Database`; `role` proviene del enum `public.user_role` y por eso es `UserRole`.
- Con fila y guardería embebida presentes, `getAppUser()` devuelve `{ id: authUser.id, fullName: row.full_name, role: row.role, initial: formatUserInitial(row.full_name), daycare: { id: row.daycares.id, name: row.daycares.name } }`.
- Si no hay fila en `public.users` o falta la guardería embebida (usuario de Auth creado sin `daycare_id` en `raw_user_meta_data`, donde el trigger no inserta), `getAppUser()` no lanza ni redirige: devuelve un perfil degradado `{ id: authUser.id, fullName: <parte local del email o "Usuario">, role: "parent", initial: formatUserInitial(fullName), daycare: { id: "", name: "" } }`. Nunca llama a `redirect()` porque el proxy rebotaría a `/` a un usuario autenticado (bucle); la sidebar y el botón «Cerrar sesión» siguen disponibles.
- `requireAppUser()` llama a `requireAuth()` (redirige a `/login` solo si no hay sesión) y luego devuelve `getAppUser() ?? <perfil degradado del mismo usuario>`. Con sesión siempre devuelve un `AppUser`.
- `formatUserInitial(fullName)`: toma `fullName.trim()`, el primer carácter con `Array.from(...)[0]` y lo convierte con `toLocaleUpperCase("es")`; si queda vacío devuelve `"?"`.
- `formatUserRole(role)`: `{ staff: "Maestra", parent: "Familia", admin: "Administración" }[role]`.
- La autorización sigue siendo exclusivamente `getClaims()` (vía `getCurrentUser()`); nunca `getSession()`. La consulta usa la sesión de cookies del usuario, así que RLS devuelve solo su propia fila de `public.users` y su fila de `public.daycares`; no se usa `service_role` ni variables de entorno nuevas.

## Plan de implementación

1. **Tipos y formateadores puros.** Crear `utils/user.ts` con `UserRole`, `AppUser`, `formatUserRole` y `formatUserInitial`. Sin consumidores todavía; `npm run lint` y `npx tsc --noEmit` pasan.
2. **DAL de perfil.** Agregar `getAppUser()` y `requireAppUser()` en `utils/supabase/auth.ts` con la consulta embebida a `users`/`daycares`, el fallback degradado y el `cache()` por request. Sin cambios de UI; el login actual sigue funcionando. Prueba manual: con sesión del staff, el servidor obtiene `Sofía Martínez`, `staff` y `Guardería Sala Soles` (se confirma al consumirlo en el paso 3).
3. **Shell autenticado con usuario real.** En `app/(app)/layout.tsx`, reemplazar `await requireAuth()` por `const appUser = await requireAppUser()` y pasar `user={appUser}` a `Sidebar`, `MobileTopBar` y `PostsProvider`. Actualizar props: `Brand` (`daycareName?: string`, fallback a `room.name` solo si se omite, sin renderizar la línea si es vacío), `Sidebar`/`SidebarContent`, `MobileDrawer` (`user: AppUser`) y `MobileTopBar` (`user: AppUser`). Prueba manual: tras login con el seed, sidebar desktop, drawer mobile y top bar mobile muestran «Guardería Sala Soles», avatar «S», «Sofía Martínez» y «Maestra»; `/login` y `/activate` sin sesión siguen mostrando «Sala Soles» e invitación «Mateo · Sala Soles».
4. **Encabezado del feed y composer.** En `app/(app)/page.tsx`, hacer el componente async, obtener `user` con `await requireAppUser()` y pasarlo a `PageHeader` y `ComposerCard`. En `PageHeader`, eyebrow = `(user.daycare.name.trim() || "Guardería").toLocaleUpperCase("es")` y saludo con el primer token de `user.fullName`; conservar `{room.children} niños · {room.dateLabel}`. En `ComposerCard`, avatar con `user.initial`. Prueba manual: `/` muestra «GUARDERÍA SALA SOLES», «Buenas, Sofía» y avatar «S» en el composer; recargar mantiene los valores.
5. **Autor real en publicaciones nuevas.** En `components/home/postFormat.ts`, cambiar la firma a `buildPost(input, existingPosts, childrenList, user: AppUser)` y usar `user.fullName` e `user.initial` para `author` e `initial`. En `components/home/PostsProvider.tsx`, recibir `user: AppUser` por prop y pasarlo a `buildPost`. Prueba manual: crear una publicación muestra «Sofía Martínez» y avatar «S» en la tarjeta nueva; los 3 posts mock no cambian.
6. **Limpieza del mock y chequeos estáticos.** Eliminar `currentUser` y `CurrentUser` de `data/mock.ts`; confirmar con grep que no quedan referencias a `currentUser` en `app/`, `components/` ni `utils/`. Ejecutar `npm run lint`, `npx tsc --noEmit` y `npm run build` (con `cacheComponents: true`).
7. **Verificación visual y funcional.** Levantar `npm run dev`, probar con Playwright MCP en contextos aislados a 1440px y 390px con `staff@salasoles.test` / `Password123!`: login, feed, `/kids`, drawer mobile, recarga, logout, nueva publicación, `/login` y `/activate` sin sesión. Guardar artefactos en `.playwright-mcp/spec-10-perfil-y-guarderia-reales/` (`screens/`, `mockup/`, `compare/`, `snapshots/`, `console/`) y confirmar que no hay overflow horizontal ni errores de consola.

Referencias consultadas (Context7): `/supabase/ssr` y `/websites/supabase` para `from().select()` con recursos embebidos, `maybeSingle()` y RLS en server components (`createServerClient`); docs locales de Next.js 16.5.3 para `cacheComponents`, `cache()` de React y `Suspense`.

## Criterios de aceptación

- [ ] Con `staff@salasoles.test` / `Password123!`, el logo de la sidebar desktop muestra `Guardería Sala Soles` (valor literal de `public.daycares.name`) y no «Sala Soles».
- [ ] La tarjeta de perfil de la sidebar desktop muestra avatar «S», nombre «Sofía Martínez» y rol «Maestra» (sin sufijo de sala).
- [ ] El botón «Cerrar sesión» sigue visible y funcional junto al perfil real.
- [ ] El encabezado del feed muestra «GUARDERÍA SALA SOLES» (sin prefijo «Guardería» duplicado) y el saludo «Buenas, Sofía».
- [ ] El subtítulo del encabezado del feed conserva el contador y la fecha mock («8 niños · martes 17 jun»).
- [ ] El avatar del composer muestra «S» y el placeholder «Compartí un momento…» no cambia.
- [ ] Al crear una publicación nueva, la tarjeta muestra autor «Sofía Martínez» e inicial «S»; los 3 posts mock conservan sus autores y textos originales.
- [ ] A 390px, el top bar muestra `Guardería Sala Soles` y avatar «S», y el drawer mobile muestra `Guardería Sala Soles`, «Sofía Martínez», «Maestra» y el botón «Cerrar sesión».
- [ ] Con la sesión activa, `/kids` y `/kids/[id]` muestran la sidebar con la identidad real (`Sofía Martínez`, `Maestra`, `Guardería Sala Soles`).
- [ ] Recargar `/` con la sesión activa mantiene los nombres reales y no redirige a `/login`.
- [ ] Sin sesión, `/login` y `/activate` no cambian: panel de marca y logo mobile con «Sala Soles» e invitación «Mateo · Sala Soles».
- [ ] `utils/supabase/auth.ts` expone `getAppUser()` (memoizado con `cache()`) y `requireAppUser()`; leen `public.users` con `daycares(id, name)` embebido usando el cliente de servidor de cookies y `getClaims()` (sin `getSession()`, sin `service_role` y sin nuevas variables de entorno).
- [ ] Con sesión pero sin fila en `public.users`, el shell no entra en bucle de redirección: renderiza con perfil degradado (parte local del email o «Usuario», rol «Familia», línea de guardería oculta en `Brand` y eyebrow «GUARDERÍA») y el logout sigue disponible.
- [ ] `data/mock.ts` ya no exporta `currentUser` ni `CurrentUser`, y no quedan referencias a `currentUser` en `app/`, `components/` ni `utils/`; `room` sigue exportado y usado por las pantallas de auth, el fallback de `Brand`, el subtítulo del feed y las salas mock.
- [ ] No se agregan migraciones ni se modifican `supabase/migrations/`, `public.daycares` o `public.users`.
- [ ] El flujo funciona a 1440px y 390px sin overflow horizontal ni errores en consola.
- [ ] Nombres de archivos, tipos, componentes y variables en inglés; copy visible en español.
- [ ] `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan.
- [ ] Nada de `references/` se importa desde `app/` ni se modifica.

## Decisiones tomadas y descartadas

- **Sí:** consultar `public.users` con `daycares(id, name)` embebido desde el DAL de servidor con la clave publishable. Las políticas RLS existentes (`users_select_same_daycare` y `daycares_read`) ya permiten leer el perfil propio y su guardería; no hace falta migración ni función RPC nueva.
- **Sí:** reutilizar `getCurrentUser()` (`getClaims()`) como fuente del `auth.uid()` y memoizar `getAppUser()` con `cache()` de React para una sola consulta de perfil por request entre layout y página.
- **Sí:** `utils/user.ts` como módulo puro para tipos y formateadores, y pasar `AppUser` como prop serializable desde el servidor. `utils/supabase/auth.ts` importa `next/headers` y no puede entrar al bundle de componentes cliente (`MobileTopBar`, `MobileDrawer`, `ComposerCard`).
- **Sí:** mostrar el nombre literal de la base («Guardería Sala Soles») y que `PageHeader` imprima `daycares.name` en mayúsculas sin agregar el prefijo «GUARDERÍA ·», para evitar «Guardería Guardería…». Decisión confirmada por el usuario.
- **Sí:** etiqueta de rol traducida y sin sala (`staff` → «Maestra», `parent` → «Familia», `admin` → «Administración»), porque `public.users` no tiene `room_id` ni existe `rooms`. Decisión confirmada por el usuario.
- **Sí:** degradar sin redirigir cuando falta la fila de `public.users`. Un `redirect("/login")` desde `(app)` con sesión válida haría que el proxy lo devuelva a `/`, generando un bucle.
- **Sí:** eliminar `currentUser` y `CurrentUser` de `data/mock.ts` para que la identidad mock no quede como fuente accidental en futuros componentes.
- **No:** leer `public.daycares` en `/login` o `/activate`. Sin sesión no hay usuario ni guardería asociada; el usuario pidió dejarlas como están.
- **No:** fetch desde el cliente ni contexto React de usuario. El layout y la página ya corren en servidor por request; pasar props evita parpadeo de datos mock y estado duplicado.
- **No:** Supabase Realtime para reflejar cambios de perfil o guardería. Se leen en cada request; los cambios aparecen al recargar o navegar.
- **No:** usar `avatar_url` en esta spec. El diseño actual muestra la inicial; la imagen queda para otra spec.
- **No:** tocar el feed, los niños, las salas ni los proveedores de datos mock más allá de la firma de `buildPost` y la prop `user` de `PostsProvider`.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Importar `utils/supabase/auth.ts` desde un componente cliente arrastra `next/headers` al bundle y rompe el build | Tipos y formateadores viven en `utils/user.ts`; los componentes cliente solo importan `@/utils/user` y reciben `user: AppUser` como prop desde el servidor |
| La consulta devuelve `null` (fila inexistente o no visible por RLS) y rompe el render con `undefined` | `maybeSingle()` + perfil degradado con guardería vacía; `Brand` oculta la línea y `PageHeader` usa «GUARDERÍA» |
| Con `cacheComponents: true`, leer cookies en `app/(app)/page.tsx` async falla en build si queda fuera de `<Suspense>` | La página está dentro del `<Suspense>` de `app/(app)/layout.tsx` y el layout ya llamó a `getAppUser()`; validar con `npm run build` |
| Un `<Brand>` autenticado olvida pasar `daycareName` y cae silenciosamente al mock «Sala Soles» | Pasar `daycareName` en `SidebarContent` y `MobileTopBar`; verificar en Playwright que el logo autenticado muestra «Guardería Sala Soles» |
| Nombres largos de persona o guardería desbordan la sidebar o el top bar | Mantener `min-w-0 flex-1` en el bloque de perfil y agregar `truncate` donde el texto pueda exceder el ancho; comprobar overflow horizontal a 1440px y 390px |
| `requireAppUser()` duplicado en layout y página dispara dos consultas | `getAppUser()` memoizado con `cache()` de React; ambas llamadas comparten el resultado del mismo request |
| Las publicaciones nuevas siguen firmando «Caro Giménez» si `PostsProvider` conserva el mock | Eliminar `currentUser` de `data/mock.ts`; `npx tsc --noEmit` falla si queda algún consumidor sin migrar |

## Lo que NO está en esta spec

- Datos reales de `/login` y `/activate` (guardería e invitación siguen mock).
- Feed, publicaciones existentes, niños y salas reales.
- Sala del usuario, `room_id`, tabla `rooms` y etiqueta «Maestra · Soles».
- Permisos, vistas o redirecciones por rol.
- Avatar con `avatar_url`, edición de perfil y Realtime.
- Signup/activación real, invitaciones y recuperación de contraseña.

Cada una de esas cosas, si llega, va en su propia spec.
