# SPEC 09 — Autenticación real (email y contraseña) y protección de rutas

> **Estado:** Aprobado
> **Depende de:** SPEC 02, SPEC 03
> **Fecha:** 2026-12-26
> **Objetivo:** Conectar `/login` a Supabase Auth con email y contraseña y proteger las rutas de `(app)` mediante `proxy.ts` y verificación de sesión en servidor.

## Alcance

**In:**

- Login real en `components/auth/LoginForm.tsx` con `supabase.auth.signInWithPassword({ email, password })` usando el cliente de navegador `utils/supabase/client.ts`. Solo email y contraseña.
- Validación mínima en cliente antes de llamar a Supabase: si email (con `trim`) o contraseña están vacíos, se muestra error inline y no se hace la petición.
- Errores inline en español bajo el campo de contraseña, con `role="alert"` y asociados a los campos con `aria-invalid` y `aria-describedby`:
  - campos vacíos → «Ingresá tu email y tu contraseña.»
  - `error.code === "invalid_credentials"` → «Email o contraseña incorrectos.»
  - `error.code === "email_not_confirmed"` → «Confirmá tu email antes de iniciar sesión.»
  - cualquier otro error → «No pudimos iniciar sesión. Intentá de nuevo.»
- El error se limpia al editar email o contraseña y al volver a enviar el formulario.
- Estado pendiente en `/login`: mientras `signInWithPassword` está en curso, el botón «Iniciar sesión» queda `disabled`, con texto «Ingresando…» y `aria-busy="true"`; evita envíos dobles.
- Login exitoso: `router.replace("/")` seguido de `router.refresh()`, manteniendo el estado pendiente hasta que la navegación ocurra. Las cookies de sesión las escribe `@supabase/ssr` en el navegador.
- Protección de rutas en `utils/supabase/middleware.ts` (invocado por `proxy.ts`), después de `await supabase.auth.getClaims()`:
  - rutas públicas de auth: `/login` y `/activate` (y sus subrutas);
  - toda ruta que no sea de auth está protegida (incluye `/`, `/kids`, `/kids/[id]` y futuras rutas de `(app)`);
  - sin claims en ruta protegida → `NextResponse.redirect` a `/login`, copiando las cookies de `supabaseResponse` (incluidos los headers de cache que entrega `setAll`) al response del redirect;
  - con claims en `/login` o `/activate` → `NextResponse.redirect` a `/`;
  - cualquier otro caso → devuelve `supabaseResponse` tal cual, con las cookies refrescadas y los headers de cache propagados por `setAll`.
- Defensa en profundidad en servidor: DAL en `utils/supabase/auth.ts` con `getCurrentUser()` (memoizado con `cache()` de React) y `requireAuth()`; `requireAuth()` usa `utils/supabase/server.ts`, verifica con `supabase.auth.getClaims()` y hace `redirect("/login")` si no hay sesión.
- `app/(app)/layout.tsx` verifica la sesión en servidor antes de renderizar el shell: un componente async dentro de `<Suspense fallback={<div className="min-h-dvh bg-cream" />}>` llama `await requireAuth()` y luego devuelve el shell existente (providers, `Sidebar`, `MobileTopBar` y `children`).
- Logout real: nuevo `components/ui/LogoutButton.tsx` (cliente) que llama `supabase.auth.signOut()` con el cliente de navegador, deshabilita el botón mientras está pendiente y luego navega con `router.replace("/login")` + `router.refresh()`. Reemplaza el `<Link href="/login" title="Cerrar sesión">` de `SidebarContent` en `components/ui/Sidebar.tsx`, por lo que funciona en la sidebar desktop y en `MobileDrawer`.
- No se agregan variables de entorno: se reutilizan `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` de `.env` / `.env.local`.
- Se reutiliza el usuario de prueba sembrado por `supabase/migrations/003_seed_staff_user.sql` (`staff@salasoles.test` / `Password123!`, email confirmado) para verificar el flujo.

**Fuera de alcance (para futuras specs):**

- `/activate` real: sigue con el comportamiento mock de SPEC 03 (checkbox + navegación a `/`), sin `signUp`, sin validar códigos de invitación y sin tabla `invitations`. Con sesión activa, el proxy redirige `/activate` a `/`.
- Recuperación de contraseña: «¿Olvidaste tu contraseña?» sigue inerte.
- Roles y permisos por `public.users`: no hay redirección por rol, ni vista de familia, ni restricciones por `role`/`status`.
- Mostrar el usuario real (`public.users.full_name`, `avatar_url`, `role`) en la sidebar: `data/mock.ts` (`currentUser`) sigue alimentando el bloque de perfil.
- Migrar el feed, `/kids` o los providers a datos reales de Supabase; solo existen `public.daycares` y `public.users` en la base.
- Cambios visuales al mockup de `/login` más allá del error inline y el estado pendiente del botón.
- Accesos a `/login` o botón de perfil funcional en la sidebar.

## Modelo de datos

No se crean tablas, columnas, políticas ni migraciones nuevas. Se usan Supabase Auth (email + contraseña) y las tablas existentes `public.daycares` y `public.users` (creadas por `supabase/migrations/001_create_daycares_table.sql` y `002_create_users_table.sql`).

Contrato del DAL en `utils/supabase/auth.ts`:

```ts
export interface AuthUser {
  id: string;
  email: string | null;
}

export function getCurrentUser(): Promise<AuthUser | null>;
export function requireAuth(): Promise<AuthUser>;
```

Convenciones:

- `getCurrentUser()` crea el cliente con `createClient(await cookies())`, llama `supabase.auth.getClaims()` y, si `data?.claims` existe, devuelve `{ id: claims.sub, email: claims.email ?? null }`; si no, `null`. Se memoiza por request con `cache()` de `react`.
- `requireAuth()` devuelve `AuthUser` o ejecuta `redirect("/login")` (el `redirect` lanza, por lo que no se cachea un resultado vacío).
- La autorización nunca usa `getSession()`: tanto `utils/supabase/middleware.ts` como el DAL usan `getClaims()`.

Rutas en `utils/supabase/middleware.ts`:

```ts
const AUTH_ROUTES = ["/login", "/activate"];
```

`isAuthRoute(pathname)` es `true` si `pathname` coincide con una ruta de `AUTH_ROUTES` o empieza con ella seguida de `/`.

Credenciales de prueba (seed de desarrollo, no producción): `staff@salasoles.test` / `Password123!`.

## Plan de implementación

1. **Login real.** Modificar `components/auth/LoginForm.tsx`: importar `createClient` de `@/utils/supabase/client`; agregar estados `error` y `pending`; validar campos vacíos; llamar `signInWithPassword` con email `trim` y contraseña sin modificar; mapear errores a los mensajes en español; renderizar el error inline debajo del campo de contraseña (`role="alert"`, `aria-invalid`, `aria-describedby` en ambos campos, usando los props que `AuthField` ya reenvía al `<input>`); deshabilitar el botón con «Ingresando…» y `aria-busy`; al éxito `router.replace("/")` + `router.refresh()`. Sin protección todavía: iniciar sesión con el usuario seed escribe cookies `sb-*-auth-token` y navega a `/`; con credenciales inválidas queda en `/login` con el error visible.
2. **Protección en proxy.** Extender `utils/supabase/middleware.ts`: capturar el resultado de `await supabase.auth.getClaims()`, clasificar la ruta con `isAuthRoute`, redirigir sin claims desde rutas protegidas a `/login` y con claims desde `/login` o `/activate` a `/`. En los redirects, copiar `supabaseResponse.cookies.getAll()` y los headers de `supabaseResponse` al response de redirect para no perder cookies refrescadas ni headers de cache. `proxy.ts` y su `matcher` quedan igual. Prueba manual: sin sesión, `/` y `/kids` redirigen a `/login`; `/login` y `/activate` responden 200; con sesión iniciada desde el paso 1, `/login` y `/activate` redirigen a `/`.
3. **DAL y layout protegido.** Crear `utils/supabase/auth.ts` con `AuthUser`, `getCurrentUser()` y `requireAuth()`. Convertir `app/(app)/layout.tsx` para envolver el shell existente en `<Suspense fallback={<div className="min-h-dvh bg-cream" />}>` alrededor de un componente async que llama `await requireAuth()` antes de renderizar providers, `Sidebar`, `MobileTopBar` y `{children}`. `npx tsc --noEmit` y `npm run build` pasan; con sesión, `/` y `/kids` renderizan el shell; sin sesión, el proxy ya redirige y el layout nunca renderiza contenido protegido.
4. **Logout.** Crear `components/ui/LogoutButton.tsx` (cliente, `createClient` de `@/utils/supabase/client`, `signOut()`, `router.replace("/login")` + `router.refresh()`, estado pendiente deshabilitado) con el mismo markup y clases que el actual `<Link>` de cierre de sesión (`LogoutIcon`, `title` y `aria-label` «Cerrar sesión»). Reemplazar el `<Link href="/login" title="Cerrar sesión">` en `SidebarContent` (`components/ui/Sidebar.tsx`) por `<LogoutButton />` y quitar imports sin uso. Prueba manual: en desktop y en el drawer mobile, cerrar sesión limpia las cookies `sb-*-auth-token`, navega a `/login` y luego `/` redirige a `/login`.
5. **Verificación visual y funcional.** Levantar `npm run dev`, probar con Playwright MCP los flujos (sin sesión → redirects, credenciales inválidas, credenciales seed, reload autenticado, logout en desktop y mobile, `/activate` con y sin sesión) a 1440px y 390px y guardar artefactos en `.playwright-mcp/spec-09-email-password-auth/` (`screens/`, `mockup/`, `compare/`, `snapshots/`, `console/`). Confirmar que no hay errores de consola ni overflow horizontal con el error inline visible.

Referencias consultadas (Context7 + docs locales de Next.js 16.5.3): `/vercel/next.js` (convención `proxy.ts`, guía de autenticación), `/supabase/ssr` (patrón middleware, `getClaims` vs `getUser` vs `getSession`, `setAll` con headers de cache), `/websites/supabase_guides` (`signInWithPassword`, `signOut`, tutorial Next.js), `node_modules/next/dist/docs/app/guides/authentication.md` y `authentication-with-cache-components.md`.

## Criterios de aceptación

- [ ] Sin sesión, `GET /` y `GET /kids` responden con redirect a `/login`; `/login` y `/activate` responden 200 y renderizan.
- [ ] `/login` con `staff@salasoles.test` y `Password123!` inicia sesión en Supabase, escribe cookies `sb-*-auth-token` y navega a `/`, que renderiza el feed.
- [ ] Recargar `/` con la sesión activa mantiene el feed sin redirigir a `/login`.
- [ ] `/login` con contraseña incorrecta muestra «Email o contraseña incorrectos.» inline, permanece en `/login`, no escribe cookies `sb-*-auth-token` y no navega a `/`.
- [ ] Enviar `/login` con email o contraseña vacíos muestra «Ingresá tu email y tu contraseña.» inline y no llama a Supabase (sin request de red).
- [ ] El error inline usa `role="alert"` y los campos tienen `aria-invalid="true"` y `aria-describedby` apuntando al mensaje; el error se limpia al editar un campo.
- [ ] Mientras el login está pendiente, el botón «Iniciar sesión» está `disabled`, muestra «Ingresando…» y `aria-busy="true"`, y no se pueden disparar envíos dobles.
- [ ] Con sesión activa, `/login` y `/activate` redirigen a `/`.
- [ ] `utils/supabase/middleware.ts` y `utils/supabase/auth.ts` usan `getClaims()` (no `getSession()`) para decidir autorización; los redirects del proxy conservan las cookies y headers de `supabaseResponse`.
- [ ] `app/(app)/layout.tsx` llama `requireAuth()` dentro de `<Suspense>` antes de renderizar el shell y `npx tsc --noEmit` + `npm run build` pasan con `cacheComponents: true`.
- [ ] `SidebarContent` muestra el botón «Cerrar sesión» en la sidebar desktop y en `MobileDrawer`; al pulsarlo llama `signOut()`, limpia las cookies `sb-*-auth-token`, navega a `/login` y luego `/` redirige a `/login`.
- [ ] El botón «Cerrar sesión» queda deshabilitado mientras `signOut()` está en curso.
- [ ] La sesión persiste solo en cookies de Supabase; no hay tokens en `localStorage` ni en `sessionStorage`.
- [ ] `/activate` conserva el comportamiento de SPEC 03 y «¿Olvidaste tu contraseña?» sigue inerte.
- [ ] El flujo de login funciona a 1440px y 390px sin overflow horizontal ni errores en consola; el error inline no rompe el layout del formulario.
- [ ] Nombres de archivos, componentes, tipos y variables en inglés; copy visible en español.
- [ ] `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan.
- [ ] Nada de `references/` se importa desde `app/` ni se modifica.

## Decisiones tomadas y descartadas

- **Sí:** solo email y contraseña. Pedido explícito del usuario; sin OTP, magic link ni proveedores sociales.
- **Sí:** `signInWithPassword` en el cliente de navegador (`utils/supabase/client.ts`) reutilizando el `LoginForm` controlado de SPEC 03. Mantiene el patrón de formulario existente y `@supabase/ssr` sincroniza las cookies con el proxy.
- **No:** Server Action para el login. No aporta ventaja frente al cliente de navegador y obligaría a reescribir el formulario como `useActionState`.
- **Sí:** protección en `proxy.ts` → `utils/supabase/middleware.ts` con `getClaims()` + redirects, replicando la guía de Supabase para SSR y Next.js 16. Es un chequeo optimista que evita renderizar rutas protegidas sin sesión.
- **Sí:** DAL (`utils/supabase/auth.ts`) y verificación en `app/(app)/layout.tsx` como defensa en profundidad. Next.js documenta que el proxy no debe ser la única defensa.
- **No:** `getSession()` para autorizar. Lee la cookie sin validarla; solo `getClaims()` (o `getUser()`) verifican la sesión.
- **No:** `getUser()` en el proxy. `getClaims()` valida firma/expiración y refresca; `getUser()` agrega una llamada de red por request.
- **Sí:** redirects también para usuarios autenticados en `/login` y `/activate` → `/`. Evita que un usuario con sesión vea el login.
- **Sí:** errores inline y estado pendiente en `/login`. SPEC 03 los había diferido «hasta que hubiera backend»; con Supabase Auth ya son necesarios.
- **Sí:** logout en la sidebar (desktop y drawer). Reutiliza el ícono y la posición existentes, que hoy son un `<Link>` inerte a `/login`.
- **No:** logout por Server Action. El botón de sidebar ya vive en un árbol cliente (`MobileDrawer`), y `signOut()` en navegador limpia las cookies de `@supabase/ssr` directamente.
- **No:** `signUp` ni validación de códigos en `/activate`. La activación real requiere definir la tabla `invitations` y el flujo de invitación en su propia spec.
- **No:** roles, permisos ni perfil real en sidebar. `public.users` solo tiene la fila seed y no hay vistas de familia.
- **Sí:** redirección sin query `next`. Un solo destino post-login (`/`) coincide con el mockup y con la única vista autenticada del MVP.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Con `cacheComponents: true`, leer `cookies()` en `app/(app)/layout.tsx` falla en build si no está en `<Suspense>` | Envolver el componente async que llama `requireAuth()` en `<Suspense>` con fallback neutro; validar con `npm run build`. No usar `use cache` sobre datos de sesión. |
| Los redirects del proxy pierden cookies refrescadas o headers de `setAll` | Copiar `supabaseResponse.cookies.getAll()` y los headers de cache al response del redirect; verificar con sesión expirada/renovada. |
| Prefetch de `<Link>` con cookies aún no actualizadas tras el login | `router.replace("/")` seguido de `router.refresh()` al iniciar sesión; el proxy corre en la navegación. |
| Refresh tokens de un solo uso en requests concurrentes | El proxy refresca en cada navegación; el DAL trata `getCurrentUser() === null` como sin sesión y redirige a `/login`. |
| Sin sesión, el formulario de login no debe romper el layout a 390px con el error visible | Probar con Playwright a 1440px y 390px y revisar overflow horizontal. |
| Cookies de auth no escribibles desde Server Components | El cliente de navegador escribe las cookies en el login y el `setAll` del proxy las refresca en cada request; el `setAll` de `utils/supabase/server.ts` mantiene el `try/catch`. |

## Lo que NO está en esta spec

- Registro/activación real, códigos de invitación y tabla `invitations`.
- Recuperación de contraseña.
- Roles, permisos por `public.users`, vista de familia o redirección por rol.
- Datos reales del feed, niños, publicaciones o perfil en sidebar.
- Agregar login social, OTP o magic link.

Cada una de esas cosas, si llega, va en su propia spec.
