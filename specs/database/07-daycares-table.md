# SPEC 07 — Tabla `daycares` en Supabase

> **Estado:** Implementado
> **Depende de:** Ninguna
> **Fecha:** 2026-12-25
> **Objetivo:** Crear la primera tabla `public.daycares` en Supabase con el patrón `apply_migration`, RLS de lectura para usuarios autenticados y cuatro filas semilla, dejando el SQL versionado en el repositorio.

## Alcance

**In:**

- Crear tabla `daycares` con columnas: `id` (uuid PK), `name` (text), `address` (text nullable), `created_at` (timestamptz), `updated_at` (timestamptz).
- Habilitar Row Level Security (RLS) en la tabla.
- Crear políticas RLS básicas: lectura pública, escritura restringida (preparado para roles futuros).
- Insertar 4 daycares semilla incluyendo "Guardería Sala Soles".
- Aplicar como migración Supabase usando el patrón `apply_migration`.


**Fuera de alcance (para futuras specs):**

- Migrar los mocks existentes (`app/_data/mock.ts`, `app/_data/kids.ts`) a datos reales.
- Crear enums (`user_role`, `user_status`, etc.) — se harán en specs posteriores.
- Tablas relacionadas (`users`, `rooms`, `children`, etc.).
- UI para gestionar daycares (CRUD visual).

## Modelo de datos

```sql
CREATE TABLE daycares (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE daycares ENABLE ROW LEVEL SECURITY;

-- Política de lectura: cualquiera puede leer (preparado para auth futura)
CREATE POLICY "daycares_read" ON daycares
  FOR SELECT
  USING (true);

-- Política de escritura: restringida (se ajustará cuando existan roles)
CREATE POLICY "daycares_insert" ON daycares
  FOR INSERT
  WITH CHECK (false);

CREATE POLICY "daycares_update" ON daycares
  FOR UPDATE
  USING (false);

CREATE POLICY "daycares_delete" ON daycares
  FOR DELETE
  USING (false);
```

Seed data:

```sql
INSERT INTO daycares (name, address) VALUES
  ('Guardería Sala Soles', 'Av. Principal 123, Centro'),
  ('Guardería Arcoíris', 'Calle Luna 456, Zona Norte'),
  ('Guardería Semillitas', 'Blvd. del Sol 789, Col. Jardines'),
  ('Guardería Estrellitas', 'Paseo de los Niños 321, Residencial');
```
## Plan de implementación

1. Crear migración Supabase `001_create_daycares_table.sql` con:
   - Definición de tabla `daycares`.
   - Habilitar RLS.
   - Políticas de lectura/escritura.
   - Insertar 4 daycares semilla.
2. Aplicar la migración con `apply_migration`.
3. Verificar con `list_tables` que la tabla existe y `execute_sql` para confirmar los datos semilla.

## Criterios de aceptación

- [x] La tabla `daycares` existe en la base de datos con columnas `id`, `name`, `address`, `created_at`, `updated_at`.
- [x] RLS está habilitado en la tabla `daycares`.
- [x] Existen al menos 4 filas en `daycares`, incluyendo "Guardería Sala Soles".
- [x] La migración se aplicó sin errores vía `apply_migration`.
- [x] Las políticas RLS permiten SELECT y bloquean INSERT/UPDATE/DELETE.

## Informe de verificación

> **Fecha:** 2026-12-25
> **Resultado:** 5/5 criterios cumplidos
> **Arreglos necesarios:** Ninguno (sin cambios de código; solo el checklist y este informe en la spec)

| # | Criterio | Resultado | Evidencia |
| - | -------- | --------- | --------- |
| 1 | La tabla `daycares` existe con columnas `id`, `name`, `address`, `created_at`, `updated_at` | ✅ | `list_tables(schemas:["public"], verbose:true)` devuelve `public.daycares` con `id` uuid PK (`gen_random_uuid()`), `name` text NOT NULL, `address` text nullable, `created_at`/`updated_at` timestamptz NOT NULL (`now()`); confirmado con `information_schema.columns` (5 columnas, orden y nulabilidad esperados) |
| 2 | RLS habilitado en `daycares` | ✅ | `pg_class`: `relrowsecurity = true` (relforcerowsecurity = false); `list_tables` reporta `rls_enabled: true` |
| 3 | Al menos 4 filas, incluyendo "Guardería Sala Soles" | ✅ | `select count(*) ...`: `total = 4`, `sala_soles = 1`; `SELECT` devuelve `Guardería Sala Soles` (Av. Principal 123, Centro), `Guardería Arcoíris`, `Guardería Semillitas` y `Guardería Estrellitas` |
| 4 | La migración se aplicó sin errores vía `apply_migration` | ✅ | `list_migrations`: versión `20261225192349`, nombre `001_create_daycares_table`; `supabase_migrations.schema_migrations.statements` coincide carácter a carácter con `supabase/migrations/001_create_daycares_table.sql`, versionado en el repo |
| 5 | Las políticas RLS permiten SELECT y bloquean INSERT/UPDATE/DELETE | ✅ | `pg_policies` (4 políticas, rol `public`): `daycares_read` SELECT `USING (true)`, `daycares_insert` INSERT `WITH CHECK (false)`, `daycares_update` UPDATE `USING (false)`, `daycares_delete` DELETE `USING (false)`. Prueba de comportamiento en transacción con `ROLLBACK` como `anon` y `authenticated`: SELECT → 4 filas; INSERT → rechazado con `42501 new row violates row-level security policy`; UPDATE → 0 filas; DELETE → 0 filas |

**Observaciones (fuera de los criterios, sin cambios):**

- La spec sigue con `**Estado:** Aprobado` (no `Implementado`); por instrucción del usuario no se modifica el estado.
- El directorio `supabase/` con la migración está aún sin commitear en la rama `spec-07-daycares-table`, y `opencode.json` está modificado; fuera del alcance de esta verificación (no se commitea ni se revierte).
- El historial remoto de Supabase contiene dos migraciones previas de prueba (`20261225185208 create_connection_test_table` y `20261225185406 drop_connection_test_table`) que no están versionadas en el repo; quedan fuera del alcance de la spec 07.
- La migración `001_create_daycares_table` no es idempotente (riesgo ya documentado en la spec): re-ejecutarla fallaría en `CREATE TABLE`. No es un criterio de aceptación.
- Las políticas de UPDATE/DELETE usan `USING (false)`: la sentencia no lanza error, simplemente afecta a 0 filas. Cumple «bloquean» a efectos de RLS.

### Evidencia visual

No aplica: la spec 07 es una migración de base de datos sin UI. Evidencia visual omitida por instrucción del usuario; la evidencia de soporte es la salida de las consultas MCP de Supabase recogida en la tabla del informe.

## Decisiones tomadas y descartadas

- **Yes:** Incluir campo `address` (text nullable) desde el inicio. Útil para pantallas futuras de directorio de guarderías.
- **Yes:** Políticas RLS restrictivas para escritura (false). Se ajustarán cuando existan los enums de roles y la tabla `users`.
- **No:** Migrar mocks ahora. Los datos ficticios siguen funcionando para el desarrollo de UI.
- **No:** Crear enums en esta migración. Se harán cuando se creen las tablas que los necesitan (`users`, `invitations`, etc.).


## Riesgos

| Risk                                                     | Mitigation                                                                                                                                   |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Políticas RLS demasiado restrictivas bloquean desarrollo | Se pueden desactivar temporalmente con `ALTER TABLE daycares DISABLE ROW LEVEL SECURITY` para pruebas locales, o crear políticas temporales. |
| Seed data en migración no es idempotente                 | Usar `INSERT ... ON CONFLICT DO NOTHING` o verificar antes de insertar si se re-ejecuta.                                                     |

## Lo que NO está en esta spec

- Migrar los mocks a datos reales de Supabase.
- Crear enums ni tablas relacionadas.
- UI para crear/editar/borrar daycares.
- Integración con las pantallas existentes.

Cada uno de esos, si llega, va en su propia spec.