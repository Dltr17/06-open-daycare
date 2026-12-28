---
description: Comprueba que existan las migraciones versionadas y aplica al proyecto Supabase remoto las que estén pendientes, en orden
agent: db-migrator
---

Ejecuta tu protocolo completo sobre `supabase/migrations/` y el proyecto Supabase configurado (Fase 0 a Fase 6), cargando antes las skills `supabase` y `supabase-postgres-best-practices`.

- Sin `$ARGUMENTS`: haz el inventario local y remoto y aplica todas las migraciones pendientes en orden ascendente de prefijo.
- Con `$ARGUMENTS` (prefijo `026`, nombre `026_foo` o ruta `supabase/migrations/026_foo.sql`): valida y aplica esa migración junto con las pendientes anteriores, en orden. Si el argumento no coincide con ningún archivo local, repórtalo y detente.
- Compara siempre por nombre completo del archivo sin `.sql` contra el campo `name` de `list_migrations()`, nunca por prefijo numérico ni por `version`.
- Si no hay pendientes, dime «Sin migraciones pendientes» junto con el estado del inventario y las anomalías detectadas (huecos, prefijos duplicados, drift remoto sin archivo local).
- Pide confirmación antes de aplicar si hay sentencias destructivas, duplicados de numeración o drift que afecte al orden; si no la obtienes, no apliques nada.
- Al terminar, dame el informe `| Migración | Estado | Evidencia |` con el resumen de aplicadas/pendientes y las observaciones fuera de alcance.
