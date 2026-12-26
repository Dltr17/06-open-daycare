# SPEC 08 — Tabla `users`, enums y usuario staff de prueba en Supabase

> **Estado:** Implementado
> **Depende de:** SPEC 07
> **Fecha:** 2026-12-26
> **Objetivo:** Crear `public.users` con los enums `user_role` y `user_status`, relación N:1 con `daycares`, trigger de sincronización con `auth.users`, RLS por guardería y un usuario `staff` de prueba para poder desarrollar sobre datos reales.

## Alcance

**In:**

- Enums `public.user_role` (`staff`, `parent`, `admin`) y `public.user_status` (`pending`, `active`).
- Tabla `public.users` según `../../../07-DB-Schema/opendaycare-database-schema.md`: `id` FK → `auth.users(id) ON DELETE CASCADE`, `daycare_id` FK → `daycares(id)` NOT NULL (muchos usuarios por guardería, un usuario por guardería), `role`, `status`, `full_name`, `avatar_url`, `notify_on_post`, `daily_summary_enabled`, `created_at`, `updated_at`.
- Trigger `AFTER INSERT` en `auth.users` (`SECURITY DEFINER`) que crea la fila en `public.users` leyendo `daycare_id`, `role` y `full_name` de `raw_user_meta_data`.
- Trigger `BEFORE UPDATE` para mantener `updated_at`.
- RLS habilitado en `public.users` con política de `SELECT` para `authenticated` restringida a los usuarios de su mismo `daycare_id`, mediante función auxiliar `SECURITY DEFINER` (evita recursión de RLS). Sin políticas de escritura directa.
- Usuario `staff` de prueba: `staff@salasoles.test` / `Password123!`, `full_name = 'Sofía Martínez'`, `role = 'staff'`, `status = 'active'`, vinculado a «Guardería Sala Soles», creado en `auth.users` + `auth.identities` desde migración (el trigger puebla `public.users`).
- Migraciones versionadas `supabase/migrations/002_create_users_table.sql` y `supabase/migrations/003_seed_staff_user.sql`, aplicadas con `apply_migration`.

**Fuera de alcance (para futuras specs):**

- Los otros cuatro enums del diccionario (`relationship_type`, `invitation_status`, `post_type`, `child_status`) y las tablas que los usan.
- Flujo de signup/activación en la UI ni lectura de `public.users` desde la app (`data/mock.ts` sigue intacto).
- Políticas de `UPDATE` del propio perfil o de gestión de roles/estados.
- `room_id` o vínculos `parent_children` (aún no existen `rooms` ni `children`).

## Modelo de datos

```sql
CREATE TYPE public.user_role AS ENUM ('staff', 'parent', 'admin');
CREATE TYPE public.user_status AS ENUM ('pending', 'active');

CREATE TABLE public.users (
  id                    uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  daycare_id            uuid NOT NULL REFERENCES public.daycares(id),
  role                  public.user_role NOT NULL DEFAULT 'parent',
  status                public.user_status NOT NULL DEFAULT 'active',
  full_name             text NOT NULL,
  avatar_url            text,
  notify_on_post        boolean NOT NULL DEFAULT true,
  daily_summary_enabled boolean NOT NULL DEFAULT true,
  created_at            timestamptz NOT NULL DEFAULT now(),
  updated_at            timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX users_daycare_id_idx ON public.users (daycare_id);
```

Convenciones:

- Persistencia en inglés (enums, columnas); etiquetas visibles en español en la UI.
- No se duplican `email` ni `password_hash`: viven en `auth.users`.
- `raw_user_meta_data` del signup: `{"daycare_id": "<uuid>", "role": "staff|parent|admin", "full_name": "<texto>"}`. Si falta `daycare_id`, el trigger no inserta (no rompe el registro en Auth). `role` por defecto `parent`, `full_name` por defecto la parte local del email, `status` por defecto `active`.
- `public.current_user_daycare_id()` es `STABLE SECURITY DEFINER` con `search_path = public` y devuelve el `daycare_id` de `auth.uid()`; la política `users_select_same_daycare` (`FOR SELECT TO authenticated`) compara `daycare_id = public.current_user_daycare_id()`.

## Plan de implementación

1. Crear `supabase/migrations/002_create_users_table.sql` con los dos enums, `public.users`, índice en `daycare_id`, `handle_new_user()` + `on_auth_user_created`, `set_updated_at()` + `users_set_updated_at`, `current_user_daycare_id()` y la política RLS. Aplicar con `apply_migration` y verificar con `list_tables(verbose:true)` y `pg_policies`. La base sigue funcional: `daycares` no se modifica.
2. Crear `supabase/migrations/003_seed_staff_user.sql` con inserción idempotente en `auth.users` (`extensions.crypt('Password123!', extensions.gen_salt('bf'))`, `email_confirmed_at = now()`, `raw_user_meta_data` con el id de «Guardería Sala Soles») y en `auth.identities` (`provider = 'email'`). Aplicar con `apply_migration`. El trigger crea automáticamente la fila en `public.users`.
3. Verificar con consultas de solo lectura: valores de ambos enums, columnas/FKs de `public.users`, `relrowsecurity`, política RLS, fila del staff en `auth.users` y `public.users`, y `list_migrations`.
4. Probar en una transacción con `ROLLBACK`: (a) insertar un segundo `auth.users` con `role = 'parent'` en el mismo daycare y comprobar que el trigger crea su perfil (relación N:1); (b) como `authenticated` con `request.jwt.claim.sub` del staff, comprobar `SELECT` solo ve usuarios de su daycare y que `INSERT`/`UPDATE`/`DELETE` no afectan filas.

## Criterios de aceptación

- [x] Existen `public.user_role` (`staff`, `parent`, `admin`) y `public.user_status` (`pending`, `active`).
- [x] `public.users` existe con las 10 columnas, defaults, `id` FK → `auth.users(id) ON DELETE CASCADE` y `daycare_id` FK → `public.daycares(id)` NOT NULL.
- [x] RLS está habilitado en `public.users`; existe `users_select_same_daycare` para `authenticated` y no existen políticas de `INSERT`, `UPDATE` ni `DELETE`.
- [x] Existen `handle_new_user()` (`SECURITY DEFINER`) y el trigger `on_auth_user_created` sobre `auth.users`, y al insertar en `auth.users` con `raw_user_meta_data` válido se crea la fila en `public.users`.
- [x] Existe el usuario `staff@salasoles.test` en `auth.users` (con identidad de email y contraseña verificable con `extensions.crypt`) y una única fila en `public.users` con `role = 'staff'`, `status = 'active'`, `full_name = 'Sofía Martínez'` y `daycare_id` de «Guardería Sala Soles».
- [x] Varios usuarios pueden compartir el mismo `daycare_id` y ningún usuario puede pertenecer a dos guarderías (una sola columna `daycare_id`).
- [x] Como `authenticated` con el JWT del usuario staff, `SELECT` devuelve solo los usuarios de «Guardería Sala Soles» y las escrituras directas quedan bloqueadas.
- [x] `002_create_users_table.sql` y `003_seed_staff_user.sql` están versionados en `supabase/migrations/` y coinciden con las migraciones aplicadas vía `apply_migration`.
- [x] No se duplican `email` ni `password_hash` en `public.users`, y no hay cambios en `daycares`, `data/mock.ts` ni en la UI.

## Informe de verificación

> **Fecha:** 2026-12-26
> **Resultado:** 9/9 criterios cumplidos
> **Arreglos necesarios:** `003_seed_staff_user.sql`: se eliminó la columna `email` del `INSERT` en `auth.identities` porque es una columna generada en este proyecto (`428C9 cannot insert a non-DEFAULT value into column "email"`); se volvió a aplicar la migración con el mismo nombre tras el rollback automático de la primera tentativa.

| # | Criterio | Resultado | Evidencia |
| - | -------- | --------- | --------- |
| 1 | Enums `user_role` y `user_status` | ✅ | `pg_type` + `pg_enum`: `user_role` (`staff`, `parent`, `admin`) y `user_status` (`pending`, `active`). |
| 2 | `public.users` con 10 columnas, defaults y FKs | ✅ | `information_schema.columns` devuelve exactamente 10 columnas (`id`, `daycare_id`, `role`, `status`, `full_name`, `avatar_url`, `notify_on_post`, `daily_summary_enabled`, `created_at`, `updated_at`) con defaults `'parent'::user_role`, `'active'::user_status`, `true`, `true`, `now()`, `now()`; `pg_constraint`: `users_id_fkey` → `auth.users(id) ON DELETE CASCADE`, `users_daycare_id_fkey` → `daycares(id)` (NOT NULL según `information_schema`), `users_pkey`; índice `users_daycare_id_idx`. |
| 3 | RLS y política `users_select_same_daycare` | ✅ | `pg_class.relrowsecurity = true`; `pg_policies`: única política `users_select_same_daycare`, `SELECT`, rol `authenticated`, `USING (daycare_id = ( SELECT current_user_daycare_id() AS current_user_daycare_id))`; sin políticas `INSERT`/`UPDATE`/`DELETE`. |
| 4 | Trigger `on_auth_user_created` + `handle_new_user()` | ✅ | `pg_proc`: `handle_new_user()` `SECURITY DEFINER` con `search_path=public`; `pg_trigger`: `on_auth_user_created` `AFTER INSERT ON auth.users`. Prueba en transacción con `ROLLBACK`: al insertar en `auth.users` con `raw_user_meta_data` válido se creó el perfil (incluyendo defaults `role=parent`, `full_name` = parte local del email, `status=active`); sin `daycare_id` no se insertó perfil y el registro en Auth no falló. También verificado `users_set_updated_at` (`updated_at > created_at` tras `UPDATE`). |
| 5 | Usuario staff semilla en Auth y `public.users` | ✅ | `auth.users`: `9c6e0f86-4b7a-4c2d-9f13-7b2fa5d8e411`, `staff@salasoles.test`, `email_confirmed_at` presente, `encrypted_password = extensions.crypt('Password123!', encrypted_password)` → `true`; `auth.identities`: `provider = email`, `provider_id` = id del usuario, `identity_data.email = staff@salasoles.test`; `public.users`: única fila con `role=staff`, `status=active`, `full_name='Sofía Martínez'`, `daycare_id=66e730e0-0a11-47d1-b366-4d78d20a41c0` («Guardería Sala Soles»). |
| 6 | N:1 usuario ↔ guardería | ✅ | En la transacción de prueba convivieron 2 perfiles con el mismo `daycare_id` de Sala Soles (`staff` + `parent`) y otro en Arcoíris; la tabla tiene una sola columna `daycare_id`, por lo que un usuario no puede pertenecer a dos guarderías. |
| 7 | Aislamiento RLS y bloqueo de escrituras | ✅ | Como `authenticated` con `request.jwt.claim.sub` del staff: `SELECT` devolvió solo los 2 usuarios de Sala Soles (excluyó el de Arcoíris); `INSERT` falló con `42501 new row violates row-level security policy for table "users"`; `UPDATE` y `DELETE` afectaron 0 filas (perfiles intactos). Todo dentro de `BEGIN ... ROLLBACK`. |
| 8 | Migraciones versionadas y aplicadas | ✅ | `list_migrations`: `20261226175031 002_create_users_table`, `20261226175121 003_seed_staff_user` aplicadas vía `apply_migration`; `md5(statements[1])` remoto coincide con los archivos locales `002_create_users_table.sql` (`f866ddfc6f26797bf21300080272865d`) y `003_seed_staff_user.sql` (`9d7860b2e32017d78c23ac81ce39ffeb`). |
| 9 | Sin duplicación de email/password ni cambios ajenos | ✅ | `public.users` no tiene columnas `email` ni `password_hash`; `git status --short` muestra solo `specs/database/08-users-table.md` y las dos migraciones nuevas (más `opencode.json`, modificado previamente). `public.daycares` sigue con 4 filas, `data/mock.ts` y la UI intactos. |

**Observaciones (fuera de los criterios, sin cambios):**

- `get_advisors(type: "security")` reporta un `WARN` por `public.current_user_daycare_id()` ejecutable por `authenticated` (`SECURITY DEFINER` en esquema expuesto), inherente al diseño exigido por la spec; la función está acotada por `auth.uid()` y solo devuelve el `daycare_id` del propio usuario. Requiere `EXECUTE` de `authenticated` para evaluar la política RLS, por lo que no se revocó. También aparecen los avisos preexistentes `public.rls_auto_enable()` y «Leaked Password Protection Disabled».
- La política usa `(SELECT public.current_user_daycare_id())` para que se evalúe una vez por sentencia (initPlan) en lugar de por fila, manteniendo la comparación exigida.
- `auth.identities.email` es una columna generada en este proyecto; el seed la obtiene de `identity_data.email` en lugar de insertarla explícitamente.
- El historial remoto conserva las dos migraciones de prueba previas a la 001 (`create_connection_test_table` y `drop_connection_test_table`), fuera del alcance de esta spec.

### Evidencia visual

No aplica — spec de base de datos.

## Decisiones tomadas y descartadas

- **Sí:** solo `user_role` y `user_status`. Son los dos enums que usa `users`; los demás se crearán con sus tablas.
- **Sí:** `users.id` FK directa a `auth.users(id) ON DELETE CASCADE` y trigger `SECURITY DEFINER`. Cumple el diccionario y hace que el signup real cree el perfil.
- **Sí:** `daycare_id NOT NULL`. «Un usuario tiene un DayCare» implica exactamente uno, y «un DayCare tiene muchos usuarios» se resuelve con la FK entrante + índice.
- **Sí:** helper `current_user_daycare_id()` `SECURITY DEFINER` para la política RLS. Consultar `public.users` dentro de su propia política provoca recursión infinita de RLS.
- **Sí:** seed del staff en migración SQL con `extensions.crypt` y `auth.identities`. El MCP de Supabase no expone herramientas de Auth, y así el usuario queda reproducible y utilizable para login.
- **No:** `email` ni `password_hash` en `public.users`. Ya los gestiona `auth.users` (convención del esquema).
- **No:** políticas de escritura para `authenticated`. El trigger (`SECURITY DEFINER`) y `service_role` escriben; el acceso directo se abre en una spec futura con reglas por rol.
- **No:** crear los otros enums, tablas relacionadas ni integrar la UI con Supabase ahora.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Recursión de RLS al leer `public.users` dentro de la política | Usar `current_user_daycare_id()` `SECURITY DEFINER` con `search_path = public`. |
| El trigger falle si `raw_user_meta_data.daycare_id` no es un UUID válido | Validar/guardar contra `NULL`; un UUID inválido falla de forma explícita para no vincular a una guardería equivocada. |
| `crypt()` no resuelve si `pgcrypto` no está en `search_path` | Llamar `extensions.crypt()` y `extensions.gen_salt('bf')` (extensión ya instalada en `extensions`). |
| Insertar en `auth.users` por SQL es un patrón de seed de desarrollo | Solo para el usuario de prueba; no usar en producción (ahí corresponde `auth.admin.createUser` o el flujo de invitación). |

## Lo que NO está en esta spec

- Los enums `relationship_type`, `invitation_status`, `post_type` y `child_status`.
- Tablas `rooms`, `children`, `parent_children`, `invitations`, `posts` y demás.
- Autenticación real en la app, UI de login/activación conectada a Supabase o migración de `data/mock.ts`.
- Políticas de edición de perfil, cambios de rol o invitaciones.

Cada una de esas cosas, si llega, va en su propia spec.
