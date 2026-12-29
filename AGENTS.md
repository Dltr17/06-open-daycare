<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

## Project

Open DayCare: UI de la guardería **Sala Soles** construida con Next.js (App Router) a partir de los mockups en `references/`, conectada a **Supabase** (Auth + Postgres con RLS) y **Resend** para invitaciones de familias. El copy visible está en español; nombres de archivos, componentes, tipos y variables en inglés. No hay tests ni CI.

- **Datos reales (Supabase, con RLS):** `daycares`, `users`, `rooms`, `childrens`, `invitations`, `parent_children`, `posts`, `post_children`, `post_photos`, RPCs/funciones `SECURITY DEFINER`, trigger `handle_new_user()` y bucket privado `post-photos`. Perfil/guardería del usuario, directorio y perfiles de niños, alta de niños, vínculos, invitaciones, publicaciones y fotos.
- **`data/mock.ts` (tipos y estáticos):** `PostKind`, `POST_KIND_OPTIONS`, `navItems`, etiqueta de sala en auth/encabezado y tipos auxiliares; `mockPosts` ya no se renderiza (los posts iniciales están sembrados en `posts`). `public/seed/pintando-con-temperas.webp` es el asset de ejemplo del post 2.
- **Rutas:** `/` (feed real; composer y publicación para `staff`/`admin`, solo lectura para `parent`), `/kids` (directorio, búsqueda y alta para staff), `/kids/[id]` (perfil por UUID, 404 si no existe o no está vinculado), `/posts/[id]` (detalle de publicación en solo lectura, 404 si RLS la oculta), `/posts/[id]/photos/[photoId]` (visor de foto), `/login` (email y contraseña), `/activate?code=…&token=…` (activación de cuenta familiar desde una invitación). Pendientes con enlaces `#`: avisos y mi cuenta; «Me encanta», «Comentar» y «Editar» en el detalle siguen inertes.
- **Estructura:**
  - `app/(app)/` — shell autenticado con sidebar/drawer, feed, `/kids`, `/kids/[id]`, `/posts/[id]`, `/posts/[id]/photos/[photoId]` y Server Actions (`actions.ts`, `kids/actions.ts`, `kids/[id]/actions.ts`).
  - `app/(auth)/` — `/login` y `/activate` (con Server Actions para validar y activar invitaciones).
  - `components/ui/`, `components/home/`, `components/kids/`, `components/posts/`, `components/auth/` — shared shell y piezas por pantalla (incluye `photoUpload.ts`, `postFormat.ts` y `PostDetailCard.tsx`).
  - `utils/supabase/` — clientes de navegador y servidor, sesión/proxy, helpers de auth, kids y posts; `utils/email/` (Resend y plantilla); `utils/user.ts` (tipos y etiquetas de roles).
  - `proxy.ts` — refresco de sesión y protección de rutas.
  - `data/mock.ts`, `public/seed/`, `supabase/migrations/`, `specs/` y `specs/database/`.
- **Fuentes:** Fredoka y Nunito vía `next/font/google`.

## Commands

- Package manager is npm (`package-lock.json`).
- `npm run dev`, `npm run build`, `npm run start`, `npm run lint` (bare `eslint` with the flat config).
- There is no test suite and no typecheck script: use `npx tsc --noEmit` to typecheck and the Playwright MCP to verify UI behavior.
- `/spec <descripción>`: diseña una spec por fases, sin escribir código (`.agents/skills/spec`).
- `/spec-impl <NN-slug>`: implementa una spec aprobada en la rama `spec-NN-slug` (`.agents/skills/spec-impl`).
- `/verify-spec <spec>`: runs the `spec-verifier` agent on `specs/NN-slug.md` (UI) or `specs/database/NN-slug.md` (database); accepts the full name (`01-feed-home`), the number (`01`) or the slug (`feed-home`); defined in `.opencode/commands/verify-spec.md`.
- `/react-best-practices <files>`: runs the generic, read-only `react-best-practices` agent on the given files or component paths; checks current React docs via Context7 and reports findings without modifying code; defined in `.opencode/commands/react-best-practices.md`.
- `/db-migrate [migración]`: runs the `db-migrator` subagent to check that versioned migrations exist in `supabase/migrations/` and apply pending ones to the remote project in order (with an argument, that migration plus its prerequisites); defined in `.opencode/commands/db-migrate.md`.
- `/accessibility-checker <archivo>`: runs the `accessibility-checker` subagent to statically review and fix WCAG 2.2 A/AA accessibility issues in the given file, using official W3C docs via Context7 (no browser); defined in `.opencode/commands/accessibility-checker.md`.
- `/db-security-audit [alcance]`: runs the read-only `db-security-auditor` subagent to audit Supabase/Postgres best practices, alerts, errors, consistency, coherence with the app's data-access code and RLS, delivering a prioritized report with evidence; defined in `.opencode/commands/db-security-audit.md`.

## Toolchain quirks

- Next.js 16.5.3 (App Router, Turbopack) + React 19. Tailwind v4 is wired through the `@tailwindcss/turbopack` loader in `next.config.ts` (`turbopack.rules`), not PostCSS. Do not add a `postcss.config` or switch to `@tailwindcss/postcss`.
- `cacheComponents: true`, `partialPrefetching: true` and `experimental.agentFeedback: true` are enabled in `next.config.ts`, along with `experimental.serverActions.bodySizeLimit = "8mb"` (needed for `FormData` with up to 3 post photos). Caching and PPR semantics differ from older Next versions: read `node_modules/next/dist/docs/` (start at `index.md`) before touching data fetching, `use cache`, `dynamic`, `io()`, or route segment config.
- Data-reading pages and DAL helpers under `cacheComponents: true` declare `export const instant = false` (in pages) and call `await io()` before querying with `cache(...)` helpers (`utils/supabase/kids.ts`, `utils/supabase/posts.ts`).
- The `@/*` path alias maps to the repo root (`./*`), not `src/`.

## Design references

- `references/pantallas/*.dc.html` are static HTML mockups (with `support.js`); `references/screenshots/` holds screenshots of the target app. They are the visual source of truth and the UI copy is Spanish. Do not import them into `app/` or edit them as if they were app code.

## Spec workflow

- Feature work follows the spec-driven workflow in `.agents/skills/spec` and `.agents/skills/spec-impl`. These skills are pinned in `skills-lock.json` and hardcode `specs/NN-slug.md`, so **this section is the source of truth** for where specs are saved and how they are numbered: when creating or implementing a database-only spec, ignore the skill's `specs/` path and use `specs/database/` instead. Do not hand-edit skill files.
- **Organization and numbering:**
  - UI/feature specs: `specs/NN-slug.md` (e.g. `specs/19-detalle-y-visor-de-publicacion.md`).
  - Database-only specs (migrations, tables, RLS, seeds, DB roles/functions): `specs/database/NN-slug.md` (e.g. `specs/database/07-daycares-table.md`, `specs/database/17-posts-y-storage.md`).
  - Numbering is **global and shared** across both folders: take the highest existing `NN` in `specs/` and `specs/database/` (currently `19`), add one, zero-padded to two digits. Never restart numbering inside `specs/database/`.
  - Workflow config is in `specs/.spec-config.yml` (`AutoCreateBranch: true`, `AutoCommitSteps: false`); implementation branches are named `spec-NN-slug` (no `database/` in the branch name), and cross-spec references use `SPEC NN`.
  - Reference screenshots for UI specs go in `specs/assets/NN-slug/`. Database-only specs do not produce screenshots or Playwright artifacts.
  - Relative links inside `specs/database/*.md` are two levels deeper than in `specs/*.md`: use `../../../07-DB-Schema/opendaycare-database-schema.md` (or the `db-schema` project reference) for the DB schema dictionary.
- Verification is part of the workflow: `/verify-spec` runs the `spec-verifier` agent, which resolves the spec in `specs/` or `specs/database/`, verifies, fixes, marks the checklist, writes the `## Informe de verificación` inside the spec (table per criterion with ✅/❌/⚠️, evidence, fixes and observations) plus visual evidence only for specs with UI, and summarizes it in the chat. The spec report is mandatory, even when there are no observations ("Sin observaciones") or no UI.
- Every verified spec contains, after `## Criterios de aceptación`:
  - `## Informe de verificación` with the blockquote header (`Fecha`, `Resultado: X/Y criterios cumplidos`, `Arreglos necesarios`), the table `| # | Criterio | Resultado | Evidencia |`, fixes listed with file + what changed, and `**Observaciones (fuera de los criterios, sin cambios):**` (write "Sin observaciones" if none).
  - `### Evidencia visual` linking 1–2 representative screenshots from `specs/assets/NN-slug/` **only for specs with UI**. For database-only specs in `specs/database/`, no screenshots or Playwright artifacts are requested: the evidence is the SQL/MCP query output in the report table, and `### Evidencia visual` states "No aplica — spec de base de datos" (or the section is omitted).
  - Never rewrite acceptance criteria or other sections; re-verification updates the existing report instead of duplicating it.
- The chat reply after `/verify-spec` is a summary of the report already written in the spec.

## Agents

- `spec-verifier` (`.opencode/agents/spec-verifier.md`): verifies a spec's acceptance criteria, fixes what blocks them (lint, types, visual mismatches, broken behavior) and marks the checklist with real evidence. It writes the verification report (and visual evidence only for specs with UI) into the spec itself, never commits or pushes, and never edits `references/`, `node_modules/` or `.git/`.
- `react-best-practices` (`.opencode/agents/react-best-practices.md`): generic, read-only verifier that checks the user-specified files against current React documentation from Context7, reports findings with sources, and asks whether to apply them (explaining implications) without applying them itself; never reads `.env` files, edits files, widens scope, commits, or pushes.
- `db-migrator` (`.opencode/agents/db-migrator.md`): automatic subagent that verifies versioned migration files exist in `supabase/migrations/`, compares them by full filename with the remote `list_migrations()` history and applies pending migrations with `apply_migration`, asking for confirmation on destructive statements, duplicate prefixes or remote drift; never edits already-applied migrations, commits or pushes.
- `accessibility-checker` (`.opencode/agents/accessibility-checker.md`): reviews and fixes WCAG 2.2 A/AA accessibility issues in the user-specified file using static analysis contrasted with official W3C docs via Context7; reports corrections and statically unverifiable criteria, edits only the indicated file, does not use Playwright or a browser, and never reads `.env` files, commits, or pushes.
- `db-security-auditor` (`.opencode/agents/db-security-auditor.md`): read-only auditor of Supabase/Postgres best practices, alerts (`get_issues`), errors (`query_logs` and Supabase's error catalog), consistency (migrations, schema, referential integrity), coherence with the app's data-access code and RLS; delivers a prioritized report with evidence and recommendations, executes only `SELECT` via `execute_sql`, never modifies files or the database, and never reads `.env` files, commits, or pushes.
- **Automatic invocation of `db-migrator`:** any workflow that creates or modifies schema, tables, columns, RLS policies, functions, triggers or persisted data (including `/spec-impl`, database specs and DB fixes during `/verify-spec`) must delegate to the `db-migrator` subagent (`subagent` with `agent: "db-migrator"`) the check that a versioned migration exists and its application to the remote project before considering the work done. `experimental.subagent_depth: 2` in `opencode.json` allows subagents to invoke it as well.

## Supabase

Backend en producción/desarrollo del proyecto `ogrnzotniyxrlklzswnt`: Auth con email y contraseña (**Confirm email desactivado** para que `signUp` devuelva sesión inmediata al activar una invitación), Postgres con RLS en todas las tablas y migraciones versionadas en `supabase/migrations/`.

- Tablas: `daycares`, `users`, `rooms`, `childrens`, `invitations`, `parent_children`, `posts`, `post_children`, `post_photos`. Escrituras gobernadas por políticas RLS y RPCs/funciones `SECURITY DEFINER` (`create_parent_invitation`, `validate_invitation`, `get_invitation_by_code`, `is_parent_linked_child`, `is_post_visible_to_parent`); trigger `on_auth_user_created` → `handle_new_user()` crea la fila de `public.users` desde `raw_user_meta_data`.
- Enum `public.post_type`: `meal`, `nap`, `activity`, `achievement`, `encouragement`, `photo`, `announcement`. Bucket privado `post-photos` (5 MB, `image/webp` y `image/jpeg`) con políticas `SELECT`/`INSERT` en `storage.objects`; `post_photos.url` es la ruta del objeto y las URLs se firman en el DAL por 3600 s.
- **Roles** (`utils/user.ts`): `staff`/`admin` ven su guardería completa y pueden publicar (hasta 3 fotos), agregar niños e invitar familias; `parent` tiene acceso de solo lectura a sus niños vinculados en `parent_children` y a los posts que etiquetan a esos niños o son generales (`room_id`) de su sala, sin composer ni gestión, y solo «Feed» y «Niños» en la navegación.
- The Supabase MCP server is configured globally in `~/.config/opencode/opencode.jsonc` (not in the project's `opencode.json`): `mcp.servers.supabase` is a remote server at `https://mcp.supabase.com/mcp`, scoped to `project_ref=ogrnzotniyxrlklzswnt` with the `docs,account,database,debugging,development,functions,branching,feedback,notebooks` features. Its tools are called through `execute` under `tools["supabase"]`. Authentication is OAuth 2.1 (browser flow); CI and scripts need a scoped personal access token.
- MCP usage rules: inspect existing tables before any schema change; when debugging, start with the project's issues and logs (security, performance, health) before making changes; look up the project's API URL and publishable keys in the MCP tools when configuring client-side integrations. SQL runs on the project's database server — never read server-side files or run OS commands via SQL.
- The DB design lives in the `db-schema` project reference (wired in `opencode.json`): `../07-DB-Schema/opendaycare-database-schema.md`. It is a dictionary of tables, columns, enums and relationships — **reference only, not the implemented schema**. Everything persisted (enums, tags, codes) is in English; visible labels are translated to Spanish in the UI. `users.id` mirrors `auth.users(id)` (`ON DELETE CASCADE`); don't duplicate `email` or `password_hash`.
- **Always use migrations for every database manipulation.** Any change to schema, tables, columns, RLS policies, indexes, triggers, functions or persisted data must be written as a versioned SQL file in `supabase/migrations/` with the next sequential prefix (e.g. `035_<name>.sql`, or `supabase migration new <name>`) and applied to the remote project via the MCP `apply_migration` tool (or `supabase migration up` locally). Never apply ad-hoc DDL/DML through `execute_sql` or direct queries; `execute_sql` is only for read-only inspection and verification (wrap write tests in a transaction with `ROLLBACK`). There is no local Supabase stack or `.mcp.json` in the repo yet, so migrations go directly to the remote project — apply them carefully and verify with a read query afterwards. Discover CLI commands with `supabase --help` (never guess them).
- Env vars: `.env` and `.env.local` are gitignored; `.env.template` is the committed, secret-free template (allowed by `!.env.template` in `.gitignore`). App vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `RESEND_API_KEY`, `RESEND_FROM_EMAIL`, `APP_URL` (values in `.env.local`); `SUPABASE_DB_PASSWORD` is only for CLI/MCP migrations. Never commit secrets, never expose `service_role`/secret keys in client code (`NEXT_PUBLIC_` reaches the browser) and use publishable keys for the frontend.
- For every Supabase or Postgres task, load the `supabase` and `supabase-postgres-best-practices` skills described below.

### App-side Supabase clients (Next.js)

From the application, all database and Auth interactions go through Supabase's own packages (already declared in `package.json` and pinned in `package-lock.json`) — not direct Postgres connections, raw REST calls, or MCP queries:

- `@supabase/supabase-js`: core Supabase client and types.
- `@supabase/ssr`: cookie-based session handling for the App Router (`createBrowserClient`, `createServerClient`).
- Client factories and helpers live in `utils/supabase/` (imported via `@/utils/supabase/*`, since there is no `src/` folder):
  - `client.ts` → `createClient()` using `createBrowserClient` for Client Components.
  - `server.ts` → `createClient(cookieStore)` using `createServerClient` with `cookieStore` from `await cookies()` for Server Components, Server Actions and Route Handlers. Use `getAll`/`setAll` cookie handlers (`get`/`set`/`remove` are deprecated); guard `setAll` with `try/catch` because Server Components cannot write cookies. Calling `cookies()` opts the request out of Next.js data caching (relevant with `cacheComponents: true`).
  - `middleware.ts` → `updateSession(request)`, delegated to by `proxy.ts` at the repo root (same level as `app/`, Next.js 16's replacement for `middleware.ts`). It creates a `createServerClient` reading `request.cookies` and writing refreshed cookies to both `request.cookies` and `NextResponse.next({ request })`, then calls `supabase.auth.getClaims()` to refresh the session and avoid random logouts; redirects to `/login` without session and to `/` with session on `/login` or `/activate`. The `matcher` in `proxy.ts` skips static assets (`_next/static`, `_next/image`, `favicon.ico`, image files).
  - `auth.ts` → `getCurrentUser()`, `requireAuth()`, `getAppUser()`, `requireAppUser()`, `isStaffRole()`. Reads `public.users` with `daycares(id, name)` embedded using the publishable key; if the profile row is missing, returns a degraded `parent` profile instead of a redirect loop.
  - `kids.ts` → queries/mutations for children, rooms and parent links.
  - `posts.ts` → `getPostsData()`, `getPostById(id)` y `getPostPhoto(postId, photoId)`, con `cache()` + `await io()`, validación de UUID y URLs firmadas de 3600 s para `post-photos` (`createSignedUrl`); si falla la firma, devuelve `url: ""` para que la UI muestre el fallback punteado.
- Publicaciones y fotos: `createPost(formData)` en `app/(app)/actions.ts` (solo `staff`/`admin`) inserta `posts`/`post_children`/`post_photos` y sube a `post-photos` bajo `<daycare_id>/<post_id>/<uuid>.<ext>`; `components/home/photoUpload.ts` optimiza en el navegador (máx. 3 fotos, originales ≤ 5 MB, ancho ≤ 1600 px, WebP con fallback JPEG) y `next.config.ts` eleva `bodySizeLimit` a `"8mb"`. Detalle y visor en `app/(app)/posts/[id]/` y `components/posts/PostDetailCard.tsx` son de solo lectura y devuelven `notFound()` cuando RLS oculta el post.
- Invitaciones por correo: `utils/email/resend.ts` y `utils/email/parentInvitationTemplate.ts` usan `resend` **solo en servidor** con `RESEND_API_KEY` y `RESEND_FROM_EMAIL`; el enlace `${APP_URL}/activate?code=…&token=…` se valida y activa en `app/(auth)/activate/actions.ts`.
- Read and write data with the client API (`supabase.from('table').select(...)`, `.insert(...)`, `.update(...)`, `.upsert(...)`, `.delete()`) or Server Actions, with RLS governing every query. Never use `service_role`/secret keys in the app, and never trust cookie sessions directly for authorization — verify the user with `getClaims()` / `getUser()`.
- Consult current docs (Context7 `/supabase/ssr` and `/websites/supabase`, or Supabase MCP `search_docs`) before writing or changing client/session code:
  - `https://supabase.com/docs/guides/auth/server-side/creating-a-client` (framework: Next.js)
  - `https://supabase.com/docs/guides/getting-started/tutorials/with-nextjs`
  - `https://supabase.com/docs/reference/javascript/introduction`
- The Supabase MCP server and `execute_sql` are agent-side tooling for inspecting and migrating the database, **not** a runtime dependency of the app. Schema and persisted-data changes still go through versioned migrations as described above.

## Skills

Skills live in `.agents/skills/` and are pinned in `skills-lock.json` (source, commit and hash). Do not hand-edit skill files; add or update them with the skills CLI (e.g. `npx skills add supabase/agent-skills`) so the lockfile stays in sync.

- `spec`, `spec-impl` — from `Klerith/fernando-skills` (`0c33d2f`), the spec-driven workflow described in "Spec workflow".
- `grill-me` — from `mattpocock/skills` (`558baad`), interactive design/implementation review through targeted questions.
- `supabase` — from `supabase/agent-skills` (v0.1.2, commit `c9be0e9`). Load it for ANY task involving Supabase (Database, Auth, RLS, Storage, Edge Functions, SSR clients, CLI/MCP, debugging). Check `https://supabase.com/changelog.md` and current docs first, verify changes with a test query, run its security checklist (RLS on exposed schemas, `TO` clause instead of `auth.role()`, `SECURITY DEFINER` traps, never expose `service_role`) and read `references/skill-feedback.md` when its guidance was wrong or incomplete.
- `supabase-postgres-best-practices` — from `supabase/agent-skills` (v1.1.1, commit `c9be0e9`). Load it BEFORE writing or changing anything that lives in Postgres (tables/columns, schema design, migrations, RLS policies, indexes, triggers, functions, SQL) and when diagnosing slow queries, locking, timeouts or rows visible to the wrong user. Rules are in `references/*.md`, grouped into 8 priority categories (`query-`, `conn-`, `security-`, `schema-`, `lock-`, `data-`, `monitor-`, `advanced-`).

## MCPs

- `playwright`: local, configurado en `opencode.json` (`npx -y @playwright/mcp@latest`), sin credenciales. Verificación visual y funcional a 1440/390 px. Las capturas y cualquier cosa relacionada con Playwright tienen que estar en la carpeta `.playwright-mcp` (ya está gitignoreada).
  - Cada spec con UI guarda sus artefactos en `.playwright-mcp/spec-NN-slug/` con las subcarpetas `screens/`, `mockup/`, `compare/`, `snapshots/` y `console/`; los specs de base de datos no generan artefactos de Playwright.
  - Los nombres de las capturas incluyen viewport y estado: `feed-desktop-1440.png`, `drawer-mobile-390.png`.
  - Nada se borra: lo que ya no aplica se mueve a `.playwright-mcp/archive/`.
  - Al terminar la verificación de una spec, mover sus artefactos a la carpeta correspondiente.
- `supabase`: remoto, configurado globalmente en `~/.config/opencode/opencode.jsonc` y disponible en `tools["supabase"]` vía `execute` (ver la sección "Supabase").
- `context7`: remoto, configurado globalmente en `~/.config/opencode/opencode.jsonc`; usarlo para traer documentación actualizada de librerías y frameworks antes de escribir código que los use (y en los agentes `spec-verifier`, `react-best-practices` y `accessibility-checker`).
- Además, `opencode.json` declara la **referencia de proyecto** `db-schema` (`../07-DB-Schema`): no es un MCP, es el diccionario de tablas, columnas y relaciones de diseño.

## Reglas de código

- Usar código limpio, nombres, funciones, variables y demás en inglés; el copy visible en la UI en español.
- No editar a mano los archivos de `.agents/skills/` ni los bloques generados por Next.js al inicio de este archivo.