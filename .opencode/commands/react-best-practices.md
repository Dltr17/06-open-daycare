---
description: Verifica las mejores prácticas de React en los archivos indicados contra la documentación de Context7 (solo lectura)
agent: react-best-practices
---

Verifica las mejores prácticas de React en los archivos `$ARGUMENTS` usando la documentación vigente obtenida con Context7.

- Si `$ARGUMENTS` está vacío, pídeme los archivos o rutas a revisar antes de continuar.
- Detecta la versión de React del proyecto (p. ej. desde `package.json`), consulta `resolve-library-id` y `query-docs` de Context7 antes de juzgar cualquier patrón o API, y contrasta solo los archivos indicados.
- No modifiques, crees ni borres archivos: devuelve un informe en tabla `Archivo:línea | Hallazgo | Severidad | Recomendación (fuente Context7)`, o «Sin desviaciones» si todo cumple.
- Marca como «no verificable» cualquier punto sin documentación disponible. No leas archivos `.env` ni de entorno bajo ningún concepto.
- Si hay hallazgos, pregunta al final si deseas aplicar los cambios, explicando antes las implicaciones (archivos afectados, impacto, validación posterior y salvedades de versión); tú no los aplicas: reporta la decisión y el plan para que los aplique el agente principal.
