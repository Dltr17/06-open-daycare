---
description: Revisa y arregla la accesibilidad WCAG 2.2 AA del archivo indicado (análisis estático, sin navegador)
agent: accessibility-checker
---

Revisa y arregla la accesibilidad de `$ARGUMENTS` siguiendo tu protocolo completo (consultar Context7 → auditar estáticamente → arreglar y validar → informar).

- Si `$ARGUMENTS` está vacío, pídeme la ruta del archivo a revisar antes de continuar.
- Consulta `/websites/w3_wai_wcag22` de Context7 antes de juzgar cualquier criterio y aplica solo WCAG 2.2 niveles A y AA.
- Lee el archivo indicado (y archivos de apoyo para contexto si hace falta), pero edita **únicamente** el archivo indicado; si un arreglo requiere tocar otro archivo, pregúntame antes.
- Haz análisis estático: no uses Playwright, no levantes servidor ni generes capturas. Los criterios que solo se puedan comprobar en navegador o con lector de pantalla repórtalos como «no verificable estáticamente».
- Tras arreglar, valida con `npm run lint` y `npx tsc --noEmit` si el archivo es TS/TSX.
- Devuelve la tabla `Archivo:línea | Criterio WCAG 2.2 (nivel) | Hallazgo | Corrección aplicada`, el resumen de corregidos / pendientes / no verificables y las observaciones fuera de alcance.
