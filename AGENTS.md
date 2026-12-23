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

Open DayCare: a Next.js App Router UI built from the Spanish design mockups in `references/`. The feed home (`/`) is implemented with mock data; there is no auth, database, or real routes yet. No tests and no CI.

- `app/`: routes, layout and global styles (`app/page.tsx` is the feed home).
- `components/ui/`: shared shell (Sidebar, MobileTopBar, MobileDrawer, Brand, icons).
- `components/home/`: feed pieces (PageHeader, ComposerCard, PostCard, PostKindBadge, SectionDivider).
- `data/mock.ts`: typed mock data (English identifiers, Spanish UI copy).
- Fonts: Fredoka and Nunito via `next/font/google`.

## Commands

- Package manager is npm (`package-lock.json`).
- `npm run dev`, `npm run build`, `npm run lint` (bare `eslint` with the flat config).
- There is no test suite and no typecheck script: use `npx tsc --noEmit` to typecheck and the Playwright MCP to verify UI behavior.
- `/verify-spec <spec>`: runs the `spec-verifier` agent on `specs/NN-slug.md` (accepts `01-feed-home`, `01` or `feed-home`); defined in `.opencode/commands/verify-spec.md`.

## Toolchain quirks

- Next.js 16.5.3 with Turbopack. Tailwind v4 is wired through the `@tailwindcss/turbopack` loader in `next.config.ts` (`turbopack.rules`), not PostCSS. Do not add a `postcss.config` or switch to `@tailwindcss/postcss`.
- `cacheComponents: true` and `partialPrefetching: true` are enabled in `next.config.ts`. Caching and PPR semantics differ from older Next versions: read `node_modules/next/dist/docs/` (start at `index.md`) before touching data fetching, `use cache`, `dynamic`, or route segment config.
- The `@/*` path alias maps to the repo root (`./*`), not `src/`.

## Design references

- `references/pantallas/*.dc.html` are static HTML mockups (with `support.js`); `references/screenshots/` holds screenshots of the target app. They are the visual source of truth and the UI copy is Spanish. Do not import them into `app/` or edit them as if they were app code.

## Spec workflow

- Feature work follows the spec-driven workflow in `.agents/skills/spec` and `.agents/skills/spec-impl`.
- Specs live in `specs/NN-slug.md` (e.g. `specs/01-feed-home.md`); workflow config is in `specs/.spec-config.yml`.
- Reference screenshots for each spec go in `specs/assets/NN-slug/`.
- Implementation branches are named `spec-NN-slug`.
- Verification is part of the workflow: `/verify-spec` runs the `spec-verifier` agent, which verifies, fixes, marks the checklist, writes the `## Informe de verificación` inside the spec (table per criterion with ✅/❌/⚠️, evidence, fixes and observations) plus the `### Evidencia visual` section (1–2 screenshots under `specs/assets/NN-slug/`), and summarizes it in the chat. The spec report is mandatory, even when there are no observations ("Sin observaciones").
- Every verified spec contains, after `## Criterios de aceptación`:
  - `## Informe de verificación` with the blockquote header (`Fecha`, `Resultado: X/Y criterios cumplidos`, `Arreglos necesarios`), the table `| # | Criterio | Resultado | Evidencia |`, fixes listed with file + what changed, and `**Observaciones (fuera de los criterios, sin cambios):**` (write "Sin observaciones" if none).
  - `### Evidencia visual` linking 1–2 representative screenshots from `specs/assets/NN-slug/`.
  - Never rewrite acceptance criteria or other sections; re-verification updates the existing report instead of duplicating it.
- The chat reply after `/verify-spec` is a summary of the report already written in the spec.

## Agents

- `spec-verifier` (`.opencode/agents/spec-verifier.md`): verifies a spec's acceptance criteria, fixes what blocks them (lint, types, visual mismatches, broken behavior) and marks the checklist with real evidence. It writes the verification report and visual evidence into the spec itself, never commits or pushes, and never edits `references/`, `node_modules/` or `.git/`.

## MCPs
- Playwright MCP está configurado en `opencode.json`. Las capturas y cualquier cosa relacionada con Playwright tienen que estar en la carpeta `.playwright-mcp` (ya está gitignoreada).
  - Cada spec guarda sus artefactos en `.playwright-mcp/spec-NN-slug/` con las subcarpetas `screens/`, `mockup/`, `compare/`, `snapshots/` y `console/`.
  - Los nombres de las capturas incluyen viewport y estado: `feed-desktop-1440.png`, `drawer-mobile-390.png`.
  - Nada se borra: lo que ya no aplica se mueve a `.playwright-mcp/archive/`.
  - Al terminar la verificación de una spec, mover sus artefactos a la carpeta correspondiente.
- Context 7: usaremos este MCP para traer la documentación actualizada del framework. 

## Reglas de código
- Usar código limpio, nombres, funciones, variables y demás en inglés