# SPEC 01 — Feed como home (/)

> **Estado:** Aprobado
> **Depende de:** Ninguna (primera spec del repo)
> **Fecha:** 2026-12-23
> **Objetivo:** Replicar visualmente la plantilla `references/pantallas/feed.dc.html` como home (`/`) de OpenDayCare con datos ficticios, sin autenticación ni base de datos.

## Alcance

**In:**

- Home `/` que reproduce `references/pantallas/feed.dc.html`: sidebar de 248px con logo (OpenDayCare / Sala Soles), botón "Nueva publicación", navegación (Feed activo, Niños, Avisos, Mi cuenta) y tarjeta de usuario (Caro Giménez · Maestra · Soles).
- Contenido principal: encabezado ("GUARDERÍA · SALA SOLES", "Buenas, Caro", "12 niños · martes 17 jun"), composer, separador "PUBLICADO HOY" y tres tarjetas de publicación (logro, actividad con placeholder de foto, anuncio).
- Datos ficticios tipados en `data/mock.ts`.
- Componentes en `components/ui/` (shell compartido: sidebar, top bar mobile, drawer, íconos) y `components/home/` (propios del feed).
- Fuentes Fredoka y Nunito mediante `next/font/google`.
- Estilos con Tailwind usando valores exactos (colores, tamaños, radios y sombras del mockup).
- Responsive básico: desktop idéntico al mockup; en mobile la sidebar se oculta y se reemplaza por una top bar con botón hamburguesa que abre un drawer.
- Enlaces del mockup inertes (`href="#"`).

**Fuera de alcance (para futuras specs):**

- Rutas reales de crear publicación, niños, avisos, mi cuenta, detalle de publicación y login.
- Autenticación, base de datos, persistencia, likes y comentarios funcionales.
- Imágenes reales de las fotos: solo el placeholder punteado del mockup.
- Diseño mobile completo estilo app (bottom nav, gestos) y vista de familias.

## Modelo de datos

`data/mock.ts` (identificadores en inglés; el copy visible queda en español):

```ts
export type PostKind = "achievement" | "activity" | "announcement";

export interface Post {
  id: string;
  kind: PostKind;
  author: string;        // "Mateo" | "Anuncio general"
  initial: string;       // "M"
  time: string;          // "14:20"
  audience: string;      // "familia de Mateo" | "toda la sala"
  body: string;
  likes: number;
  comments: number;
  photoLabel?: string;   // "Foto · pintando con témperas"
}

export interface NavItem {
  label: string;         // "Feed" | "Niños" | ...
  active: boolean;
}

export interface CurrentUser {
  name: string;
  role: string;
  initial: string;
}

export interface Room {
  name: string;
  children: number;
  dateLabel: string;
}

export const room: Room = { name: "Sala Soles", children: 12, dateLabel: "martes 17 jun" };
export const currentUser: CurrentUser = { name: "Caro Giménez", role: "Maestra · Soles", initial: "C" };
export const navItems: NavItem[] = [ /* Feed (active), Niños, Avisos, Mi cuenta */ ];
export const mockPosts: Post[] = [ /* los 3 posts del mockup */ ];
```

El mapeo de colores por tipo (LOGRO verde, ACTIVIDAD celeste, ANUNCIO azul) es presentación y vive en `components/home/PostKindBadge.tsx`.

No hay persistencia: los datos viven en memoria y se reconstruyen en cada render.

## Plan de implementación

1. **Base tipográfica y visual.** `app/layout.tsx`: cargar Fredoka (600) y Nunito (400, 600, 700, 800) con `next/font/google`, `lang="es"` y metadata "OpenDayCare". `app/globals.css`: fondo `#F6ECDF`, texto `#3F362E`, tokens de color en `@theme`, `box-sizing`, color de links y scrollbar del mockup. La app compila y muestra tipografía y fondo correctos.
2. **Datos ficticios.** Crear `data/mock.ts` con los tipos y datos de arriba (sala, usuario, navegación y tres posts). `npx tsc --noEmit` pasa.
3. **Sidebar desktop.** Crear `components/ui/Sidebar.tsx` con logo, botón, navegación y tarjeta de usuario; 248px, sticky, altura completa. Se ve en la home.
4. **Shell mobile.** Crear `components/ui/MobileTopBar.tsx` y `components/ui/MobileDrawer.tsx` (client components con estado abierto/cerrado) reutilizando el contenido de la sidebar. En desktop no se muestran; en mobile abren y cierran el drawer.
5. **Cabecera y composer.** Crear `components/home/PageHeader.tsx`, `components/home/ComposerCard.tsx` y `components/home/SectionDivider.tsx` con los estilos exactos del mockup.
6. **Tarjeta de publicación.** Crear `components/home/PostKindBadge.tsx` y `components/home/PostCard.tsx` (avatar, autor, hora, audiencia, cuerpo, placeholder de foto opcional, footer con likes, comentarios y Editar). Renderizar los tres posts del mock.
7. **Composición de la home.** Reemplazar el starter de `app/page.tsx` por el layout de dos columnas (sidebar + main con scroll propio, contenido `max-w-[760px]`, padding `34px 40px 80px`). Eliminar el contenido de create-next-app.
8. **Verificación visual.** Levantar `npm run dev`, capturar con Playwright MCP a 1440px y 390px (capturas en `.playwright-mcp/`) y comparar contra `references/screenshots/feed.png` y el mockup. Ajustar espaciados, colores y sombras hasta que coincida.

## Criterios de aceptación

- [ ] `/` renderiza el feed sin errores en consola.
- [ ] En desktop, la sidebar mide 248px, queda fija y el contenido principal está centrado con ancho máximo de 760px sobre fondo `#F6ECDF`.
- [ ] Fredoka se aplica a títulos, logo y avatares; Nunito al resto.
- [ ] Se muestran las tres publicaciones (logro, actividad con placeholder de foto, anuncio) con badge y colores correctos.
- [ ] Textos, colores, radios, bordes y sombras coinciden con `feed.dc.html` (verificado contra `references/screenshots/feed.png`).
- [ ] En mobile (<1024px) la sidebar no se muestra; la top bar con hamburguesa abre y cierra el drawer con la misma navegación.
- [ ] El contenido del feed sale de `data/mock.ts`; los componentes de presentación no tienen textos de datos hardcodeados.
- [ ] Todos los enlaces del mockup son inertes (`#`) y no navegan a rutas inexistentes.
- [ ] Nombres de archivos, componentes, tipos, funciones y variables en inglés; el copy visible en español.
- [ ] `npm run lint` y `npx tsc --noEmit` pasan.
- [ ] Nada de `references/` se importa desde `app/` ni se modifica.

## Decisiones tomadas y descartadas

- **Sí:** Tailwind con valores arbitrarios exactos en lugar de copiar los estilos inline. Mantenible y consistente con el stack; la fidelidad se verifica con capturas.
- **Sí:** `next/font/google` para Fredoka y Nunito. Sin requests externos en runtime ni flash de fuente.
- **Sí:** `data/mock.ts` tipado. Permite pasar a DB después sin tocar los componentes.
- **Sí:** `components/` organizado por contenido: `ui/` para lo compartido entre pantallas y `home/` para lo propio de la home. Un componente se promueve a `ui/` cuando lo usa más de una pantalla.
- **Sí:** enlaces inertes. No inventamos rutas que todavía no existen.
- **Sí:** drawer en mobile. Mantiene la navegación usable sin rediseñar la pantalla.
- **Sí:** el shell se compone en `app/page.tsx`, no en `app/layout.tsx`. Pantallas futuras (familias, login) no comparten la sidebar; cuando existan, se moverá a un layout de grupo de rutas.
- **No:** bottom nav / diseño mobile completo. Va en otra spec si se necesita.
- **No:** autenticación, base de datos, persistencia o interacciones reales. Fuera del alcance pedido.
- **No:** imágenes reales en la publicación de actividad. Se conserva el placeholder punteado del mockup.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Diferencias sutiles entre Tailwind y los estilos inline del mockup | Usar valores arbitrarios exactos y validar con capturas al mismo viewport. |
| La estructura `100vh` + scroll interno se rompe en mobile | Usar `h-dvh`/prefijos `lg:` y verificar a 390px. |
| Pesos de fuente que no matchean | Cargar solo los pesos usados y comparar visualmente. |

## Lo que NO está en esta spec

- Rutas de crear publicación, niños, avisos, mi cuenta, detalle y login.
- Autenticación, base de datos, persistencia, likes y comentarios funcionales.
- Fotos reales de publicaciones.
- Rediseño mobile completo (bottom nav, gestos).
- Vista de familias.

Cada una de esas cosas, si llega, va en su propia spec.
