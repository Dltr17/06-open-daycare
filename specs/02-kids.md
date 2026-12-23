# SPEC 02 — Niños: directorio (/kids) y perfil (/kids/[id])

> **Estado:** Implementado
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-23
> **Objetivo:** Replicar `references/pantallas/ninos.dc.html` en `/kids` y `perfil-nino.dc.html` en `/kids/[id]` con datos ficticios, reutilizando el shell de la app.

## Alcance

**In:**

- Layout de grupo `app/(app)/layout.tsx` con `Sidebar` y `MobileTopBar`; la home se mueve a `app/(app)/page.tsx` sin cambiar la URL `/`.
- Navegación con rutas reales: Feed → `/`, Niños → `/kids`; Avisos y Mi cuenta siguen inertes (`#`). El estado activo se calcula con `usePathname` en un componente cliente aislado.
- `/kids`: encabezado GESTIÓN/Niños y botón "Agregar niño" (inerte), buscador que filtra por nombre, encabezado de sala con contador derivado y grilla de tarjetas (2 columnas en desktop, 1 en mobile) con avatar de inicial, nombre, edad, padres vinculados y badge de alergia o VINCULAR.
- `/kids/[id]`: link "Volver a Niños", cabecera con avatar grande, nombre, "edad · sala" y botón Editar (inerte), aviso de alergias/notas, ficha (nacimiento, sala, ingreso), botón "Resumen del día" (inerte) y tarjeta de padres vinculados con estados ACTIVA/PENDIENTE y "Vincular otro padre" (inerte).
- Datos ficticios en `data/mock.ts`: los 8 niños del mockup con su detalle (fecha de nacimiento, ingreso, nota de alergia y padres vinculados).
- Estado 404 con `notFound()` para un id desconocido.
- Componentes nuevos en `components/kids/` e íconos nuevos en `components/ui/icons.tsx`.
- Responsive: desktop fiel al mockup; mobile apilado y con drawer.
- Colores, radios, bordes, sombras y tipografías exactos del mockup.

**Fuera de alcance (para futuras specs):**

- Agregar niño, editar niño, vincular padre y resumen del día como pantallas reales.
- Persistencia, CRUD, autenticación o base de datos.
- Filtros avanzados, orden y paginación.
- Vista de familias.

## Modelo de datos

Se extiende `data/mock.ts` (identificadores en inglés, copy en español):

```ts
export type AvatarTone = "sky" | "rose" | "mint" | "sun" | "lilac";
export type ParentStatus = "active" | "pending";

export interface LinkedParent {
  id: string;
  name: string;
  initial: string;
  relation: string;       // "Mamá" | "Papá"
  status: ParentStatus;
  avatarTone: AvatarTone;
}

export interface Child {
  id: string;             // "mateo-fernandez"
  name: string;
  initial: string;
  age: number;            // 3
  avatarTone: AvatarTone;
  allergies: string[];    // ["MANÍ"] | ["LACTOSA"] | []
  birthDateLabel: string; // "12 mar 2022"
  joinedLabel: string;    // "feb 2025"
  allergyNote?: string;
  parents: LinkedParent[];
}

export const children: Child[] = [ /* los 8 niños del mockup */ ];
```

Convenciones:

- `room` suma `shortName: "Soles"` y `children: children.length` (8), así el feed y la lista muestran el mismo número.
- Padres vinculados de una tarjeta = `child.parents.length` (el mockup cuenta también la invitación pendiente: Mateo = 2).
- El badge de la tarjeta es presentación: primera alergia; si no hay y `parents.length === 0` → VINCULAR; si no → chevron.
- La edad y las etiquetas de fecha son datos mock; no se calculan desde una fecha real.
- El mapeo de tonos de avatar y colores de badges vive en los componentes de `components/kids/`.
- Los 8 niños son: Mateo Fernández (MANÍ, 2 padres, uno pendiente), Sofía Méndez, Benjamín Ruiz, Valentina Soto (sin padres), Tomás Díaz (LACTOSA), Emma Castro, Lucas Romero y Olivia Vega.

No hay persistencia: los datos viven en memoria y se reconstruyen en cada render.

## Plan de implementación

1. **Shell de grupo.** Crear `app/(app)/layout.tsx` con la composición actual del shell (Sidebar, MobileTopBar, `main` con scroll) y mover el contenido de `app/page.tsx` a `app/(app)/page.tsx` quitando el shell. La URL `/` sigue igual y el feed se ve idéntico.
2. **Navegación con rutas.** Agregar `href` a `NavItem` (`/`, `/kids`, `#`, `#`) y extraer `NavLinks` como cliente con `usePathname` (activo por coincidencia exacta o prefijo), usado por `SidebarContent`. Feed queda activo en `/` y Niños en `/kids` y `/kids/[id]`.
3. **Datos de niños.** Extender `data/mock.ts` con los tipos, los 8 niños y la derivación del contador de sala. `npx tsc --noEmit` pasa.
4. **Íconos.** Agregar `SearchIcon`, `ChevronRightIcon`, `ArrowLeftIcon`, `AlertIcon` y `LinkIcon` a `components/ui/icons.tsx` con los trazos del mockup.
5. **Lista /kids.** Crear `app/(app)/kids/page.tsx` y `components/kids/` (`KidsHeader`, `KidsSearch` cliente con estado vacío, `ChildCard`, `ChildTagBadge`). Grilla 2/1 columnas en contenedor de 880px. Copy del estado vacío: "No encontramos niños con ese nombre."
6. **Perfil /kids/[id].** Crear `app/(app)/kids/[id]/page.tsx` (`params` como Promise y `notFound()` si el id no existe) y `ChildProfileHeader`, `AllergyNotice`, `ChildInfoCard`, `LinkedParentsCard`. Dos columnas en desktop que se apilan en mobile.
7. **Verificación visual.** Levantar `npm run dev`, capturar con Playwright MCP a 1440px y 390px, comparar con los mockups y `references/screenshots/ninos2.png`, y guardar artefactos en `.playwright-mcp/spec-02-kids/` (`screens/`, `mockup/`, `compare/`, `snapshots/`, `console/`).

## Criterios de aceptación

- [x] `/kids` renderiza la lista de 8 niños sin errores en consola.
- [x] Cada tarjeta enlaza a `/kids/<id>` y el perfil muestra los datos de ese niño.
- [x] `/kids/desconocido` responde 404 mediante `notFound()`.
- [x] El sidebar marca Niños activo en `/kids` y `/kids/[id]`, y Feed activo en `/`.
- [x] El buscador filtra por nombre sin distinguir mayúsculas y muestra un estado vacío cuando no hay coincidencias.
- [x] En desktop, la lista usa 880px y el perfil 820px con padding `34px 40px 80px`; en mobile no hay sidebar y el drawer abre y cierra.
- [x] La grilla pasa de 2 a 1 columna en mobile y el perfil de 2 columnas a apilado.
- [x] Textos, colores, radios, bordes y sombras coinciden con los mockups (comparación visual y computada).
- [x] Los badges MANÍ/LACTOSA/VINCULAR y ACTIVA/PENDIENTE usan los colores del mockup y salen de los datos, sin textos hardcodeados en presentación.
- [x] `room.children` es igual a `children.length` (8) y se ve "8 niños" en feed y lista.
- [x] Los accesos sin pantalla son inertes (`#`): Agregar niño, Editar, Vincular otro padre, Resumen del día, Avisos, Mi cuenta.
- [x] Nombres de archivos, componentes, tipos y variables en inglés; el copy visible en español.
- [x] `npm run lint` y `npx tsc --noEmit` pasan.
- [x] Nada de `references/` se importa desde `app/` ni se modifica.

## Decisiones tomadas y descartadas

- **Sí:** layout de grupo `(app)` para el shell. Evita duplicar Sidebar/TopBar y no cambia URLs.
- **Sí:** `/kids/[id]` con los 8 perfiles desde mock. Un solo componente de perfil reutilizado.
- **Sí:** buscador en cliente. Comportamiento real sin tocar datos ni persistencia.
- **Sí:** contador derivado del array (8). Una sola fuente de verdad; se acepta que el feed pase de 12 a 8.
- **Sí:** alergias como `string[]` y VINCULAR derivado de `parents.length === 0`. El badge es presentación.
- **Sí:** `parents.length` cuenta vinculados y pendientes, como el mockup.
- **Sí:** `NavLinks` cliente aislado con `usePathname`; el resto del sidebar sigue server.
- **No:** `generateStaticParams`. Ocho páginas mock se renderizan on demand sin configurar nada especial.
- **No:** formularios de alta, edición o vinculación. Van en sus propias specs.
- **No:** metadata por página. El mockup no la pide.
- **No:** favoritos, orden o paginación. Fuera de alcance.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El refactor al layout de grupo rompe el feed | Verificar `/` visualmente y con lint/tsc antes de seguir con nuevas pantallas |
| `params` es una Promise en Next 16 | `const { id } = await params` en un page async; confirmar en `node_modules/next/dist/docs/` |
| `cacheComponents`/PPR cambia el comportamiento de rutas dinámicas | Leer la doc antes de tocar `dynamic` o config de segmento; no se usa config especial |
| `usePathname` fuerza cliente en toda la navegación | Aislar solo `NavLinks`; el resto queda server |
| Diferencias de colores de avatares y badges | Tabla de tonos centralizada en los componentes de `components/kids/` |

## Lo que NO está en esta spec

- Agregar niño, editar niño, vincular padre y resumen del día.
- Persistencia, CRUD, autenticación.
- Filtros avanzados, orden y paginación.
- Vista de familias.

Cada una de esas cosas, si llega, va en su propia spec.

## Evidencia visual

![Lista de niños desktop 1440](assets/02-kids/kids-desktop-1440.png)
![Lista de niños mobile 390](assets/02-kids/kids-mobile-390.png)
