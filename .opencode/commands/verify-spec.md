---
description: Verifica los criterios de aceptación de una spec y marca el checklist
agent: spec-verifier
---

Verifica la spec `$ARGUMENTS` siguiendo tu protocolo completo (verificar → arreglar → marcar → evidencia visual → informe).

- Si `$ARGUMENTS` está vacío, lista `specs/` y pregúntame cuál verificar antes de continuar.
- Acepta el nombre completo (`01-feed-home`), solo el número (`01`) o solo el slug (`feed-home`).
- Antes de verificar, ejecuta la Fase 0 del agente: comprueba que exista la rama `spec-NN-slug` y que el estado de la spec no siga en `Aprobado`/`Approved`; si falta algo, avísame y pide confirmación antes de continuar. Si el código de la spec no existe, no lo implementes: marca los criterios afectados como `[ ]` con el motivo y reporta que falta `/spec-impl NN-slug`.
- Lee la spec completa y verifica cada criterio con evidencia real: lint, tipos, build, Playwright MCP a 1440/390, consola y Context7 antes de juzgar cualquier cosa de Next.js.
- Arregla lo que impida cumplir los criterios (lint, tipos, mismatch visual, comportamiento roto) y vuelve a verificar tras cada fix.
- Marca el checklist: `[x]` solo con evidencia; `[ ]` con motivo si sigue fallando. Criterio ambiguo o inverificable: no lo reescribas ni lo rebajes, déjalo `[ ]` y consúltame con una recomendación.
- Al terminar, adjunta 1–2 capturas de soporte en `specs/assets/NN-slug/` dentro de la spec y dame el informe ✅/❌/⚠️ por criterio.
