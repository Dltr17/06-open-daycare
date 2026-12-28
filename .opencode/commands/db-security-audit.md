---
description: Audita en solo lectura las buenas prácticas de Supabase/Postgres (alertas, errores, consistencia, coherencia y RLS) y entrega un informe priorizado con evidencia
agent: db-security-auditor
---

Ejecuta tu protocolo completo de auditoría (Fase 0 a Fase 6), cargando antes las skills `supabase` y `supabase-postgres-best-practices`.

- Sin `$ARGUMENTS`: audita todas las áreas —alertas (`get_issues`), errores (`query_logs` + catálogo de errores), consistencia (migraciones, esquema, integridad), coherencia (código de acceso) y RLS— sobre el proyecto Supabase configurado.
- Con `$ARGUMENTS` (`security`, `rls`, `alerts`, `errors`, `consistency`, `coherence` o el nombre de una tabla): acota la auditoría a esa área u objeto sin perder la evidencia necesaria.
- Regla de oro: **solo lectura**. Usa `execute_sql` exclusivamente con `SELECT`, no apliques migraciones, no edites archivos y no leas `.env*`.
- No des por bueno un check `unavailable`/`unsupported` de `get_issues`: repórtalo como no verificable con su motivo.
- Al terminar, dame el resumen `✅/⚠️/❌` por área, la tabla `| # | Área | Hallazgo | Severidad | Evidencia | Recomendación |` ordenada por severidad, los no verificables y las observaciones fuera de alcance. Si hay hallazgos que requieren cambio, recomienda la migración versionada y `/db-migrate`, sin aplicarla.
