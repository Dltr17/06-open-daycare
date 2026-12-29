# Open DayCare

UI de la guardería **Sala Soles** construida con Next.js (App Router) a partir de los mockups de `references/`, conectada a **Supabase** (Auth + Postgres con RLS) y **Resend** para invitaciones de familias. El copy visible está en español; nombres de archivos, componentes, tipos y variables en inglés.

## Requisitos

| Herramienta / servicio | Para qué se usa |
| --- | --- |
| Node.js `>= 20.9` y npm | Ejecutar y compilar la app (ver `engines` en `node_modules/next/package.json`) |
| Git | Control de versiones y ramas de specs |
| Cuenta de Supabase | Auth, Postgres, RLS y migraciones (proyecto de desarrollo: `ogrnzotniyxrlklzswnt`) |
| Cuenta de Resend | Envío de correos de invitación a familias |
| OpenCode CLI (opcional) | Workflow de specs (`/spec`, `/spec-impl`, `/verify-spec`) y MCPs |
| Supabase CLI (opcional) | Migraciones locales / `supabase link` si se levanta un stack local |
| Referencia `db-schema` | Diccionario de tablas y relaciones en `../07-DB-Schema` (configurada en `opencode.json`) |

## Inicialización

1. **Instalar dependencias:**
   ```bash
   npm install
   ```
2. **Crear `.env.local`** a partir de `.env.template` y completar las claves de la tabla siguiente. `.env*` está gitignored; solo `.env.template` se versiona.
3. **Configurar Supabase Auth:** habilitar proveedor **Email** y desactivar **Confirm email** (así `signUp` devuelve sesión inmediata al activar una invitación).
4. **Aplicar las migraciones** de `supabase/migrations/` en orden sobre el proyecto remoto vía MCP `apply_migration` (o `supabase migration up` con la CLI, previo `supabase link`). Incluyen tablas, RLS, RPCs, trigger `handle_new_user()`, usuario staff de prueba, tablas de publicaciones y el bucket privado de fotos. Ver [Base de datos](#base-de-datos-y-migraciones).
5. **Configurar Resend:** cargar `RESEND_API_KEY`, `RESEND_FROM_EMAIL` y `APP_URL`. Para pruebas podés usar `onboarding@resend.dev` (solo entrega a la dirección dueña de la cuenta; otros destinatarios requieren dominio verificado).
6. **Levantar la app:**
   ```bash
   npm run dev
   ```
   Abre [http://localhost:3000](http://localhost:3000). Sin sesión, `proxy.ts` redirige a `/login`.
7. **Verificar** antes de commitear: `npm run lint`, `npx tsc --noEmit` y `npm run build`.

**Usuario staff de prueba** (creado por `003_seed_staff_user.sql`, solo para desarrollo): `staff@salasoles.test` / `Password123!` → Sofía Martínez, «Maestra» de «Guardería Sala Soles».

## Claves y variables de entorno

| Variable | Dónde obtenerla | Uso |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase → *Project Settings → API → Project URL* | URL del proyecto; se expone al navegador |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase → *Project Settings → API → Publishable key* | Clave pública para `@supabase/ssr` (cliente y servidor) |
| `SUPABASE_DB_PASSWORD` | Supabase → *Project Settings → Database → Database password* | Conexión de la CLI / MCP para migraciones; **no la usa la app** |
| `RESEND_API_KEY` | Resend → *API Keys* (`re_...`) | Envío de invitaciones (solo servidor, `server-only`) |
| `RESEND_FROM_EMAIL` | Remitente configurado en Resend | Remitente del correo, p. ej. `OpenDayCare <onboarding@resend.dev>` |
| `APP_URL` | Origen local o deployado | Arma el enlace `${APP_URL}/activate?code=…&token=…` |

**Reglas de seguridad:** nunca commitear `.env.local` ni claves reales; `NEXT_PUBLIC_` llega al navegador, por lo que **solo** se usa la publishable key (nunca `service_role` ni la secret key); las claves de Resend y `APP_URL` no llevan `NEXT_PUBLIC_`. Las credenciales de los MCPs se guardan en la configuración global de OpenCode (`~/.config/opencode/`), fuera del repo.

## Base de datos y migraciones

- Proyecto de desarrollo: `ogrnzotniyxrlklzswnt`. El diccionario de diseño está en la referencia de proyecto `db-schema` (`../07-DB-Schema/opendaycare-database-schema.md`): es documentación de referencia, **no** el esquema implementado.
- **Toda** manipulación de esquema o datos persistidos va en un archivo versionado `supabase/migrations/NN_<nombre>.sql` y se aplica con `apply_migration` (MCP) o `supabase migration up` (CLI). `execute_sql` queda reservado para inspección/verificación de solo lectura (o pruebas dentro de transacción con `ROLLBACK`).
- Tablas: `daycares`, `users`, `rooms`, `childrens`, `invitations`, `parent_children`, `posts`, `post_children` y `post_photos`. Todas con RLS habilitado; las escrituras pasan por políticas o RPCs/funciones `SECURITY DEFINER` (`create_parent_invitation`, `validate_invitation`, `get_invitation_by_code`, `is_parent_linked_child`, `is_post_visible_to_parent`).
- `public.post_type` enum: `meal`, `nap`, `activity`, `achievement`, `encouragement`, `photo`, `announcement`. Bucket privado `post-photos` en Supabase Storage (5 MB, `image/webp` y `image/jpeg`), con políticas `SELECT`/`INSERT` en `storage.objects`; `post_photos.url` guarda la ruta `<daycare_id>/<post_id>/<uuid>.<ext>` y la app genera URLs firmadas de 3600 s al leer.
- `users.id` refleja `auth.users(id)` (`ON DELETE CASCADE`); no se duplican `email` ni `password_hash`. El trigger `on_auth_user_created` / `handle_new_user()` crea la fila de `public.users` desde `raw_user_meta_data`.
- Próximo prefijo libre para migraciones: `035_<nombre>.sql`.

## Autenticación y roles

- **Proveedor:** Supabase Auth con email y contraseña, **Confirm email desactivado** para Development.
- **Sesión:** `@supabase/ssr` con cookies (`utils/supabase/server.ts`, `client.ts`, `middleware.ts`). `proxy.ts` (reemplazo de `middleware.ts` en Next.js 16) refresca la sesión con `getClaims()` y redirige a `/login` si no hay sesión, o a `/` si ya hay sesión en `/login` o `/activate`.
- **Perfil:** `getAppUser()` / `requireAppUser()` leen `public.users` con `daycares(id, name)` embebido y usan la clave publishable; si falta la fila de usuario, renderizan un perfil degradado en lugar de entrar en bucle de redirección.
- **Roles** (`utils/user.ts`): `staff`/`admin` ven su guardería completa y pueden publicar (con fotos), agregar niños e invitar familias; `parent` tiene acceso de solo lectura a sus niños vinculados en `parent_children` y a las publicaciones que etiquetan a esos niños o que son generales (`room_id`) de su sala, sin composer ni gestión, y solo «Feed» y «Niños» en la navegación.

## MCPs (3 servidores)

| # | Servidor | Dónde se configura | Tipo y autenticación | Para qué se usa |
| --- | --- | --- | --- | --- |
| 1 | `playwright` | `opencode.json` (repo) | Local: `npx -y @playwright/mcp@latest`, sin credenciales | Verificación visual y funcional a 1440/390 px; capturas y artefactos en `.playwright-mcp/spec-NN-slug/` |
| 2 | `supabase` | `~/.config/opencode/opencode.jsonc` (global, fuera del repo) | Remoto: `https://mcp.supabase.com/mcp?project_ref=ogrnzotniyxrlklzswnt&features=docs%2Caccount%2Cdatabase%2Cdebugging%2Cdevelopment%2Cfunctions%2Cbranching%2Cfeedback%2Cnotebooks`; **OAuth 2.1** por navegador (en CI/scripts, *personal access token* con scopes acotados) | Inspección de tablas, migraciones (`apply_migration`), logs, debugging y documentación de Supabase |
| 3 | `context7` | `~/.config/opencode/opencode.jsonc` (global, fuera del repo) | Remoto: `https://mcp.context7.com/mcp`; header `Authorization: Bearer <token de Context7>` configurado localmente (**nunca commitear**) | Documentación actualizada de librerías y frameworks antes de escribir código que los use |

Además, `opencode.json` declara la **referencia de proyecto** `db-schema` (`../07-DB-Schema`): no es un MCP, es el diccionario de tablas, columnas y relaciones que los agentes consultan como diseño de la base de datos.

## Skills y workflow de specs

Los skills están en `.agents/skills/` y fijados en `skills-lock.json` (source, commit y hash). **No editar a mano**: agregarlos o actualizarlos con `npx skills add <source>` para mantener el lockfile en sync.

| Skill | Origen | Uso |
| --- | --- | --- |
| `spec` | `Klerith/fernando-skills` (`0c33d2f`) | `/spec <descripción>`: diseña una spec por fases, sin escribir código |
| `spec-impl` | `Klerith/fernando-skills` (`0c33d2f`) | `/spec-impl <NN-slug>`: implementa una spec aprobada en la rama `spec-NN-slug` |
| `supabase` | `supabase/agent-skills` (`c9be0e9`, v0.1.2) | Cualquier tarea de Supabase (DB, Auth, RLS, SSR, CLI/MCP, debugging) |
| `supabase-postgres-best-practices` | `supabase/agent-skills` (`c9be0e9`, v1.1.1) | Antes de crear o cambiar cualquier objeto en Postgres |
| `grill-me` | `mattpocock/skills` (`558baad`) | Revisión/interrogatorio de diseño o implementación antes de avanzar |

- **Numeración global compartida:** UI/features en `specs/NN-slug.md`; base de datos en `specs/database/NN-slug.md` (se toma el `NN` más alto de ambas carpetas + 1; actualmente `19`). Config del workflow en `specs/.spec-config.yml`.
- `/verify-spec <spec>` (comando en `.opencode/commands/verify-spec.md`, agente `.opencode/agents/spec-verifier.md`): acepta `NN-slug`, número o slug; verifica criterios con evidencia real (lint, tipos, build, Playwright, Context7), arregla bloqueos y escribe `## Informe de verificación` dentro de la spec. Las capturas de specs con UI van en `specs/assets/NN-slug/`; los specs de base de datos no generan artefactos de Playwright.
- Otros comandos de OpenCode: `/db-migrate [migración]`, `/react-best-practices <archivos>`, `/accessibility-checker <archivo>` y `/db-security-audit [alcance]` (definidos en `.opencode/commands/`).

## Stack

- Next.js 16.5.3 (App Router, Turbopack, `cacheComponents`, `partialPrefetching`, `experimental.agentFeedback` y `serverActions.bodySizeLimit = '8mb'`) + React 19
- TypeScript
- Tailwind CSS v4 (vía `@tailwindcss/turbopack` en `next.config.ts`, sin PostCSS)
- Fuentes Fredoka y Nunito con `next/font/google`
- Supabase: `@supabase/ssr` y `@supabase/supabase-js`; Resend
- Alias `@/*` → raíz del repo (no hay `src/`)

## Scripts

| Comando | Qué hace |
| --- | --- |
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Build de producción |
| `npm run start` | Sirve el build |
| `npm run lint` | ESLint (flat config) |
| `npx tsc --noEmit` | Typecheck (no hay script para esto) |
| `/verify-spec <spec>` | Verifica una spec con el agente `spec-verifier` |

No hay tests ni CI.

## Rutas

| Ruta | Pantalla |
| --- | --- |
| `/` | Feed (home): publicaciones y composer para staff/admin, solo lectura para familias |
| `/kids` | Directorio de niños por sala, con búsqueda y alta para staff/admin |
| `/kids/[id]` | Perfil del niño por UUID (404 si no existe o no está vinculado) |
| `/posts/[id]` | Detalle de publicación en solo lectura (404 si RLS no la permite ver) |
| `/posts/[id]/photos/[photoId]` | Visor de una foto de la publicación (404 si no es visible) |
| `/login` | Inicio de sesión con email y contraseña |
| `/activate?code=…&token=…` | Activación de cuenta familiar a partir de una invitación |

Pendientes (enlaces inertes `#` en la navegación): avisos y mi cuenta. En el detalle, «Me encanta», «Comentar» y «Editar» siguen inertes (sin `reactions` ni `comments`).

## Datos reales vs. mock

- **Supabase (real, con RLS):** `daycares`, `users`, `rooms`, `childrens`, `invitations`, `parent_children`, `posts`, `post_children` y `post_photos`, más funciones RPC/helpers y el trigger `handle_new_user()`. Perfil y guardería del usuario logueado, directorio/perfiles de niños, alta de niños, vínculos, invitaciones, publicaciones y fotos.
- **`data/mock.ts` (tipos y datos estáticos):** `PostKind`, `POST_KIND_OPTIONS`, `navItems`, etiquetas de sala para auth/encabezado y tipos auxiliares de niños y padres. `mockPosts` ya no se renderiza (las 3 publicaciones iniciales se siembran en `posts`); `children` solo queda como apoyo de formato/fallback en `ChildrenProvider`.
- **`public/seed/pintando-con-temperas.webp`:** asset de ejemplo subido al bucket `post-photos` y registrado en `post_photos` para el post 2 sembrado.

## Invitaciones y activación (SPEC 14–16)

Desde el perfil de un niño, el staff genera una invitación con código y envía un correo vía Resend con `${APP_URL}/activate?code=<CODE>&token=<INVITATION_ID>`. Al abrir el enlace se muestran el niño, la sala y el email invitado (solo lectura); al crear la contraseña y aceptar el consentimiento de fotos se activa la cuenta en Auth y queda vinculada al niño. Las invitaciones tienen vigencia y son de uso único; los estados `expired`, `accepted`, `cancelled` o `not_found` muestran un aviso en lugar del formulario.

## Publicaciones y fotos (SPEC 17–19)

El staff crea publicaciones desde el modal del feed (`createPost` en `app/(app)/actions.ts`) eligiendo tipo, destinatarios (niños o «Toda la sala») y hasta 3 fotos. En el navegador, `components/home/photoUpload.ts` rechaza originales > 5 MB, redimensiona a 1600 px de ancho y convierte a WebP (fallback JPEG) con calidad 0.8. La Server Action sube los archivos al bucket privado `post-photos` bajo `<daycare_id>/<post_id>/<uuid>.<ext>`, registra `posts`, `post_children` y `post_photos`, y hace `revalidatePath('/')`; si alguna foto falla, la publicación se crea con las demás e informa cuántas se omitieron.

El DAL `utils/supabase/posts.ts` consulta con RLS y firma las URLs de Storage por 3600 s (si la firma falla, la UI muestra un recuadro punteado de fallback). Las familias solo ven publicaciones de sus niños vinculados y generales de su sala. Desde `PostCard` se accede al detalle (`/posts/[id]`) y al visor (`/posts/[id]/photos/[photoId]`), ambos de solo lectura.

## Estructura

- `app/(app)/` — shell autenticado con sidebar/drawer, feed, `/kids`, `/kids/[id]`, `/posts/[id]` y `/posts/[id]/photos/[photoId]` (con Server Actions en `actions.ts`, `kids/actions.ts` y `kids/[id]/actions.ts`)
- `app/(auth)/` — `/login` y `/activate` (con Server Actions para validar y activar invitaciones)
- `components/ui/`, `components/home/`, `components/kids/`, `components/posts/`, `components/auth/` — piezas compartidas y de cada pantalla (`photoUpload.ts`, `postFormat.ts`, `PostDetailCard.tsx`, etc.)
- `utils/supabase/` — clientes de navegador (`client.ts`), servidor (`server.ts`) y proxy (`middleware.ts`), más `auth.ts`, `kids.ts` y `posts.ts`; `utils/email/` (Resend y plantilla); `utils/user.ts`
- `proxy.ts` — refresco de sesión y protección de rutas
- `data/mock.ts` — tipos y datos estáticos todavía en uso; `public/seed/` — asset de ejemplo para el post sembrado
- `supabase/migrations/` — migraciones SQL versionadas (hasta `034_`)
- `specs/` (UI/features) y `specs/database/` (migraciones, tablas, RLS)
- `specs/assets/` y `.playwright-mcp/` — capturas de referencia y artefactos de verificación
- `AGENTS.md` — reglas del proyecto para agentes (Next.js, Supabase, specs, MCPs)
- `references/` — mockups y capturas de diseño (fuente de verdad visual; no se importan desde `app/` ni se editan)
- `.agents/skills/`, `.opencode/`, `skills-lock.json`, `opencode.json` — skills, agente/comando de verificación y configuración de MCPs/referencias
