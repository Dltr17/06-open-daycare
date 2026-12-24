# SPEC 06 — Crear publicación: modal en el feed

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 02
> **Fecha:** 2026-12-24
> **Objetivo:** Implementar el modal «Nueva publicación» sobre `/` fiel a `references/pantallas/crear-publicacion.dc.html`, con alta de publicaciones en memoria en el feed.

## Alcance

**In:**

- Los dos disparadores del feed abren un único modal `CreatePostModal`: el botón «Nueva publicación» de `SidebarContent` (sidebar desktop y drawer mobile) y el composer «Compartí un momento…» de `ComposerCard`.
- Modal fiel a `crear-publicacion.dc.html`: tarjeta de `max-w-[580px]`, fondo `#FBF4EC`, borde `1px #ECE0D0`, radio 24px, sombra `0 20px 50px -24px rgba(63,54,46,.35)`; cabecera `20px 26px` con borde inferior `#ECE0D0` y botones `Cancelar` (`#94887B`, 15px/700), título `Nueva publicación` (Fredoka 18px/600, `#3F362E`) y `Publicar` (`#D9583C`, 15px/800); cuerpo `24px 26px` con labels `PARA`, `TIPO`, `DESCRIPCIÓN` y `FOTOS` (12px/800, tracking `.7px`, `#94887B`).
- `PARA`: chips derivados del store `useChildren()` (los 8 niños mock de Sala Soles y, en la misma sesión, los creados por SPEC 04), con nombre de pila y avatar circular de 26px usando `childAvatarToneStyles`, más el chip «Toda la sala». Se pueden elegir varios niños; «Toda la sala» es excluyente con los niños individuales. Activo: `border-[1.5px] border-[#3F362E] bg-[#3F362E] text-white`; inactivo: `border-[1.5px] border-[#ECE0D0] bg-[#FFFDF9] text-[#6E6359]`.
- `TIPO`: selección única entre las 7 etiquetas del mockup con sus colores exactos (Comida `#9A7B1E`/`#fff`, Siesta `#E7DCF6`/`#7B5FC0`, Actividad `#2E89A6`/`#fff`, Logro `#CFEBD8`/`#3E9B6C`, Ánimo `#F9D2DE`/`#C56486`, Foto `#FBD8CC`/`#D9684A`, Anuncio `#CCD8F4`/`#4E72C8`), radio `999px`, `8px 16px`, 13.5px/800, gap `9px`; la opción activa se marca con `ring-2 ring-[#3F362E] ring-offset-2 ring-offset-[#FBF4EC]` sin modificar los colores del mockup.
- `DESCRIPCIÓN`: `<textarea>` controlada que arranca vacía con placeholder «Contá cómo le fue hoy…», `min-h-[120px]`, `resize: vertical`, padding `14px 16px`, radio 14px, borde `1.5px #EADFD0`, fondo blanco, 15px, `line-height: 1.5`, color `#3F362E`.
- `FOTOS`: tile de vista previa de 96×96 del mockup (`#F4ECE1`, borde `1px #ECE0D0`, `PhotoIcon` de 26px en `#CBB89F`) cuando no hay fotos; botón «Agregar» de 96×96 (borde dashed `1.5px #DBCDBA`, fondo `#F4ECE1`, `+` de 22px en `#C5503A`, texto «Agregar» de 12px en `#B0A290`) que abre un file picker `image/*` multiple con máximo 3 archivos. Cada imagen seleccionada se muestra como miniatura 96×96 con botón para quitarla, usando `URL.createObjectURL` revocado al quitarla o cerrar el modal. No hay subida ni almacenamiento de archivos.
- Overlay oscuro y diálogo accesible con el patrón de SPEC 04/05: `showModal()`, clase `app-dialog`, cierre con Cancelar, `Esc` y click en backdrop; foco inicial en el primer chip de `PARA`; focus trap; bloqueo del scroll de `body` y `main`; retorno de foco al disparador; `role="group"` + `aria-pressed` en las opciones y `aria-invalid`/`aria-describedby` en los grupos con error.
- Responsive a 390px: la tarjeta ocupa el ancho disponible con margen de 16px, los chips envuelven en varias filas, no hay overflow horizontal y el contenido alto scrollea dentro del diálogo.
- Validación al pulsar «Publicar»: al menos un destinatario, un `TIPO` y una descripción no vacía. Errores inline en español bajo cada grupo inválido, foco automático en el primer inválido y limpieza del error al corregir. «Publicar» permanece siempre habilitado.
- Alta en memoria: `PostsProvider` montado en `app/(app)/layout.tsx` junto a `ChildrenProvider`; `addPost` antepone la publicación nueva al inicio de «PUBLICADO HOY». La publicación persiste al navegar entre rutas cliente y se pierde al recargar (sin persistencia).
- Publicación creada: `author` = `currentUser.name` («Caro Giménez»), `initial` = `currentUser.initial` («C»), `time` = hora local actual en `HH:MM`, `audience` derivada de los destinatarios, `body` con trim, `likes: 0`, `comments: 0` y, si se adjuntaron fotos, `photoLabel` con el contador sobre el placeholder de 200px existente en `PostCard`.
- `PostKindBadge` se extiende a los 7 tipos con los colores de los chips del mockup; los 3 posts mock conservan sus badges actuales de `feed.dc.html`.
- Datos y tipos en `data/mock.ts`, providers y helpers en `components/home/`, disparador extraído en `components/home/` e íconos reutilizados de `components/ui/icons.tsx`. Identificadores en inglés y copy visible en español.

**Fuera de alcance (para futuras specs):**

- Backend, base de datos, persistencia (localStorage, IndexedDB, cookies) y autenticación.
- Subida, almacenamiento o visualización real de imágenes en el feed: solo miniaturas en memoria en el modal y el placeholder punteado de `PostCard`.
- Editar publicaciones (los enlaces «Editar» de `PostCard` siguen inertes), likes y comentarios funcionales, detalle de publicación, notificaciones o toasts.
- Cambios en `/kids`, `/kids/[id]`, `/login`, `/activate`, los 8 niños mock ni las 3 publicaciones mock.
- Campañas, programación de publicaciones, auditoría o permisos reales por familia.

## Modelo de datos

Se extiende `data/mock.ts` (identificadores en inglés, copy en español):

```ts
export type PostKind =
  | "meal"
  | "nap"
  | "activity"
  | "achievement"
  | "encouragement"
  | "photo"
  | "announcement";

export interface Post {
  id: string;
  kind: PostKind;
  author: string;
  initial: string;
  time: string;
  audience: string;
  body: string;
  likes: number;
  comments: number;
  photoLabel?: string;
  photoCount?: number; // solo publicaciones creadas en la sesión
}

export const POST_KIND_OPTIONS: Array<{
  kind: PostKind;
  label: string;
  chipClassName: string;
}> = [
  { kind: "meal", label: "Comida", chipClassName: "bg-[#9A7B1E] text-white" },
  { kind: "nap", label: "Siesta", chipClassName: "bg-[#E7DCF6] text-[#7B5FC0]" },
  { kind: "activity", label: "Actividad", chipClassName: "bg-[#2E89A6] text-white" },
  { kind: "achievement", label: "Logro", chipClassName: "bg-[#CFEBD8] text-[#3E9B6C]" },
  { kind: "encouragement", label: "Ánimo", chipClassName: "bg-[#F9D2DE] text-[#C56486]" },
  { kind: "photo", label: "Foto", chipClassName: "bg-[#FBD8CC] text-[#D9684A]" },
  { kind: "announcement", label: "Anuncio", chipClassName: "bg-[#CCD8F4] text-[#4E72C8]" },
];
```

`mockPosts` conserva sus 3 entradas y sus valores actuales.

Contrato del store en `components/home/PostsProvider.tsx`:

```ts
export interface NewPostInput {
  audienceChildIds: string[];
  wholeRoom: boolean;
  kind: PostKind;
  body: string;
  photoCount: number;
}

interface PostsStore {
  posts: Post[];
  addPost: (input: NewPostInput) => Post;
}
```

Contrato del disparador en `components/home/PostComposerProvider.tsx`:

```ts
interface PostComposerContext {
  openCreatePost: () => void;
}
```

Convenciones:

- `PostKindBadge` mantiene los estilos actuales para `achievement`, `activity` y `announcement` (fieles a `feed.dc.html`) y agrega `meal`, `nap`, `encouragement` y `photo` con los colores de sus chips en `crear-publicacion.dc.html`.
- Validación pura en `components/home/postFormat.ts`, compartida por el modal y `addPost`; `addPost` nunca agrega una publicación inválida.
- Mensajes de error en español: «Elegí al menos un destinatario.», «Elegí un tipo de publicación.» y «Escribí una descripción.».
- `formatAudience`: «toda la sala» si `wholeRoom`; si no, «familia de \<nombre\>» para un niño o «familia de \<nombre1\>, \<nombre2\> y \<nombre3\>» para varios, usando nombres de pila en el orden de `children` del store.
- `buildPost` deriva `id` (`post-N` único contra `posts` existentes), `author`/`initial` de `currentUser`, `time` con la hora local (`HH:MM`), `body` con trim y espacios colapsados, `likes: 0`, `comments: 0` y `photoLabel` (`"Foto · 1 imagen adjunta"` o `"Foto · N imágenes adjuntas"`) junto con `photoCount` cuando hay fotos.
- `PostComposerProvider` monta un único `CreatePostModal` y expone `openCreatePost()`; se monta en `app/(app)/layout.tsx` dentro de `ChildrenProvider`, por lo que el botón de la sidebar también funciona en `/kids` y el post creado queda visible al volver a `/`.
- Sin persistencia: `PostsProvider` vive en memoria, al igual que `ChildrenProvider`, y se reinicia al recargar.

## Plan de implementación

1. **Tipos y badges.** Extender `PostKind` y `Post` en `data/mock.ts` con los 7 tipos, `photoCount?` y `POST_KIND_OPTIONS`; extender `components/home/PostKindBadge.tsx` sin cambiar los 3 badges existentes. `npx tsc --noEmit` pasa y el feed se ve idéntico.
2. **Store de publicaciones.** Crear `components/home/PostsProvider.tsx` (`posts`, `addPost`) y `components/home/FeedPosts.tsx` (cliente, consume `usePosts()` y renderiza las tarjetas); montar el provider en `app/(app)/layout.tsx` y reemplazar el listado directo de `mockPosts` en `app/(app)/page.tsx` por `FeedPosts`. `npx tsc --noEmit` pasa.
3. **Helpers puros.** Crear `components/home/postFormat.ts` con `validateNewPost`, `buildPost`, `formatAudience` y los mensajes de error; `addPost` valida antes de actualizar el estado.
4. **Modal.** Crear `components/home/CreatePostModal.tsx` (cliente) con el patrón de `LinkParentModal.tsx`: diálogo `app-dialog`, cabecera, chips de `PARA` desde `useChildren()` y `childAvatarToneStyles`, chips de `TIPO` desde `POST_KIND_OPTIONS`, textarea, tile de foto y file picker con miniaturas removibles (máx. 3), validación inline, foco inicial, focus trap, bloqueo de scroll, retorno de foco y reset al publicar o cerrar. Responsive a 390px.
5. **Disparadores.** Crear `components/home/PostComposerProvider.tsx` y `components/home/NewPostButton.tsx` (cliente); montar el provider en `app/(app)/layout.tsx`; reemplazar el `<a>` inerte de `SidebarContent` por `NewPostButton` (cerrando el drawer mobile al abrir el modal) y convertir `ComposerCard` en cliente con el mismo disparador.
6. **Verificación visual y funcional.** Ejecutar `npm run lint`, `npx tsc --noEmit` y `npm run build`; probar con Playwright MCP a 1440px y 390px: apertura/cierre desde ambos disparadores, foco y a11y, validaciones, exclusividad de «Toda la sala», selección única de tipo, file picker y eliminación de fotos, publicación y orden en el feed, reset del modal y pérdida al recargar, y regresión de `/kids`, `/login`, `/activate` y los 3 posts mock. Guardar artefactos en `.playwright-mcp/spec-06-crear-publicacion/` y capturas de soporte en `specs/assets/06-crear-publicacion/`; ejecutar `/verify-spec 06-crear-publicacion`.

## Criterios de aceptación

- [x] «Nueva publicación» en la sidebar (desktop y drawer mobile) y «Compartí un momento…» en el composer abren el modal sin errores en consola.
- [x] Cancelar, `Esc` y click en backdrop cierran el modal y devuelven el foco al disparador.
- [x] El modal abre con foco en el primer chip de `PARA`, atrapa el foco y bloquea el scroll de `body` y `main`, restaurándolo al cerrar.
- [x] El modal coincide con `crear-publicacion.dc.html` en textos, estructura, colores, radios, bordes, sombras y tipografías (comparación visual y computada a 1440px).
- [x] A 390px el modal cabe sin overflow horizontal, los chips envuelven y el contenido alto scrollea dentro del diálogo.
- [x] El formulario arranca vacío: sin destinatario seleccionado, sin `TIPO` seleccionado, textarea vacía con placeholder «Contá cómo le fue hoy…» y tile de vista previa de foto del mockup.
- [x] `PARA` permite seleccionar varios niños a la vez; elegir «Toda la sala» desmarca los niños y elegir un niño desmarca «Toda la sala».
- [x] `TIPO` permite una sola opción activa entre las 7 etiquetas con los colores exactos y un estado activo visible.
- [x] Publicar sin destinatario, sin `TIPO` y sin descripción muestra los tres errores inline en español, enfoca el primero y no agrega ninguna publicación.
- [x] Los errores desaparecen al corregir el grupo correspondiente y Publicar vuelve a validar todo.
- [x] «Agregar» abre el selector de imágenes, muestra hasta 3 miniaturas de 96×96 con botón para quitarlas y no dispara requests de subida ni usa almacenamiento persistente.
- [x] Con datos válidos, el modal se cierra, el formulario se resetea (destinatarios, tipo, descripción y fotos) y la publicación aparece primero bajo «PUBLICADO HOY».
- [x] La publicación nueva muestra badge del `TIPO` elegido, «Caro Giménez», hora local, «publicado por vos», «Para: …» derivada, el texto ingresado, 0 likes, 0 comentarios y el placeholder de foto con contador cuando se adjuntaron imágenes.
- [x] La publicación nueva persiste al navegar entre `/` y `/kids` en la misma sesión y desaparece al recargar la página (sin persistencia).
- [x] Abrir el modal desde el drawer mobile cierra el drawer y, al cerrar el modal, el foco vuelve al botón «Nueva publicación» de la sidebar.
- [x] Los 3 posts mock, el contador «8 niños» del feed, `/kids`, `/kids/desconocido` (404), `/login` y `/activate` no cambian.
- [x] Nombres de archivos, componentes, tipos, variables y funciones en inglés; el copy visible en español.
- [x] `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan.
- [x] Nada de `references/` se importa desde `app/` ni se modifica.

## Informe de verificación

> **Fecha:** 2026-12-24 · **Resultado:** 19/19 criterios cumplidos · **Arreglos necesarios:** ninguno

Verificado con `npm run lint`, `npx tsc --noEmit`, `npm run build`, Playwright MCP a 1440px y 390px y comparación computada contra `references/pantallas/crear-publicacion.dc.html` servido localmente. Artefactos en `.playwright-mcp/spec-06-crear-publicacion/`.

| # | Criterio | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | «Nueva publicación» en la sidebar (desktop y drawer mobile) y «Compartí un momento…» en el composer abren el modal sin errores en consola | ✅ | `compare/desktop-flow-1440.json`: `composerOpen` (`open: true`, foco en el diálogo) y el disparador de sidebar «Nueva publicación» (`afterPublish`, `afterCancel` con foco en ese botón); `compare/mobile-390.json`: `openedFromDrawer` (`drawerPresent: false`, `dialogOpen: true`); `compare/final-check-mobile-390.json` (re-verificación en vivo); `console/console-clean.json` y `console/final-console-{errors,warnings}-390.log`: 0 errores y 0 warnings |
| 2 | Cancelar, `Esc` y click en backdrop cierran el modal y devuelven el foco al disparador | ✅ | `compare/desktop-flow-1440.json`: `afterCancel` y `afterBackdrop` con `open: false` y foco en «Nueva publicación»; `composerAfterEscape` con foco en «Compartí un momento…»; `compare/mobile-390.json`: `afterEscapeFromDrawer` con foco en «Nueva publicación» dentro del drawer |
| 3 | El modal abre con foco en el primer chip de `PARA`, atrapa el foco y bloquea el scroll de `body` y `main`, restaurándolo al cerrar | ✅ | `compare/desktop-flow-1440.json` `initialModal`: `activeText: "MMateo"`, `activeInsideDialog: true`, `bodyOverflow`/`mainOverflow: "hidden"`; `focusTrap.allInside: true` con 20 controles únicos y ciclo de Tab dentro del diálogo; tras cerrar (`afterCancel`, `afterBackdrop`, `afterPublish`) `overflow` vacío en `body` y `main`; en mobile `mainOverflow` se restaura al cerrar y `body` queda bloqueado por el drawer reabierto (ver observaciones) |
| 4 | El modal coincide con `crear-publicacion.dc.html` en textos, estructura, colores, radios, bordes, sombras y tipografías (comparación visual y computada a 1440px) | ✅ | `mockup/crear-publicacion-desktop-1440.png` vs `screens/modal-open-desktop-1440.png`; `compare/mockup-computed-1440.json` vs `compare/modal-computed-1440.json`: tarjeta 580px `#FBF4EC`, borde `#ECE0D0`, radio 24px, sombra `0 20px 50px -24px rgba(63,54,46,.35)`, cabecera `20px 26px` con borde inferior (Cancelar `15px/700 #94887B`, título Fredoka `18px/600 #3F362E`, Publicar `15px/800 #D9583C`), cuerpo `24px 26px`, labels `12px/800` con tracking `0.7px #94887B`, textarea `min-h 120px` `14px 16px` radio 14 `#FFF` borde `#EADFD0` `15px/1.5 #3F362E` placeholder `#B6A99B`, tile 96×96 `#F4ECE1` borde `#ECE0D0` con `PhotoIcon` 26px `#CBB89F`, botón «Agregar» 96×96 dashed `#DBCDBA` con `+` 22px `#C5503A` y texto `12px #B0A290`, chips `TIPO` con los 7 colores exactos y anillo activo `ring-2` `#3F362E` offset `#FBF4EC`; diferencias equivalentes en observaciones |
| 5 | A 390px el modal cabe sin overflow horizontal, los chips envuelven y el contenido alto scrollea dentro del diálogo | ✅ | `compare/mobile-390.json`: `dialogRect` de `left 16` a `right 374.4` (358.4px) en 390; `bodyScrollWidth = docScrollWidth = 390`; `overflowX: hidden`, `overflowY: auto`, `maxHeight: 812px`; chips en 4 filas `PARA` y 3 filas `TIPO` (`flexWrap: wrap`); `shortViewport` 390×600: `scrollHeight 850 > clientHeight 566`, `scrollTop` 0 → 284 y botón «Agregar» visible tras el scroll; capturas `screens/modal-open-mobile-390.png` y `screens/modal-open-mobile-390-short-scrolled.png` |
| 6 | El formulario arranca vacío: sin destinatario seleccionado, sin `TIPO` seleccionado, textarea vacía con placeholder «Contá cómo le fue hoy…» y tile de vista previa de foto del mockup | ✅ | `compare/desktop-flow-1440.json` `initialModal`: `audiencePressed: []`, `kindPressed: []`, `textareaValue: ""`, `placeholder: "Contá cómo le fue hoy…"`, `previewTile: true`, `addButton: true`, `errors: 0`; `compare/photos-state-1440.json` `empty`: `previewTileCount: 1` |
| 7 | `PARA` permite seleccionar varios niños a la vez; elegir «Toda la sala» desmarca los niños y elegir un niño desmarca «Toda la sala» | ✅ | `compare/desktop-flow-1440.json`: `audienceTwo: ["Mateo","Sofía"]`, `audienceWhole: ["Toda la sala"]`, `audienceChildAfterWhole: ["Mateo"]`, `audienceThree: ["Mateo","Sofía","Benjamín"]`; `activeAudienceStyles` con fondo/texto activos `#3F362E`/blanco; `compare/modal-state-styles-1440.json`: activo `#3F362E`/blanco y borde `#3F362E`, inactivo `#FFFDF9`/`#6E6359` y borde `#ECE0D0`, radio 999px |
| 8 | `TIPO` permite una sola opción activa entre las 7 etiquetas con los colores exactos y un estado activo visible | ✅ | `compare/desktop-flow-1440.json` `kindCycle`: una sola `aria-pressed=true` por estado entre Comida, Siesta, Actividad, Logro, Ánimo, Foto y Anuncio, con fondos/textos exactos `rgb(154,123,30)/#fff`, `rgb(231,220,246)/rgb(123,95,192)`, `rgb(46,137,166)/#fff`, `rgb(207,235,216)/rgb(62,155,108)`, `rgb(249,210,222)/rgb(197,100,134)`, `rgb(251,216,204)/rgb(217,104,74)`, `rgb(204,216,244)/rgb(78,114,200)`, radio 999px, `13.5px/800`, padding `8px 16px` y anillo visible `rgb(251,244,236) 2px` + `rgb(63,54,46) 4px` |
| 9 | Publicar sin destinatario, sin `TIPO` y sin descripción muestra los tres errores inline en español, enfoca el primero y no agrega ninguna publicación | ✅ | `compare/desktop-flow-1440.json` `errors`: «Elegí al menos un destinatario.», «Elegí un tipo de publicación.» y «Escribí una descripción.» con `aria-invalid="true"`, `aria-describedby` a cada error y estilo `rgb(217,88,60)`; foco en el primer chip «Mateo» dentro del diálogo; `articleCount: 3`; captura `screens/modal-errors-desktop-1440.png` |
| 10 | Los errores desaparecen al corregir el grupo correspondiente y Publicar vuelve a validar todo | ✅ | `compare/desktop-flow-1440.json`: `afterAudienceFix` queda con `kind` y `body`, `afterKindFix` solo con `body`, `afterBodyFix: []`; el reenvío vacío vuelve a mostrar los tres errores (`errors`) |
| 11 | «Agregar» abre el selector de imágenes, muestra hasta 3 miniaturas de 96×96 con botón para quitarlas y no dispara requests de subida ni usa almacenamiento persistente | ✅ | `compare/desktop-flow-1440.json` `photos` y `afterRemove`, `compare/photos-state-1440.json`: 3 miniaturas de 96×96 con `alt` del archivo y botones «Quitar foto-N.png» (20×20), botón «Agregar» oculto al llegar a 3 y visible al quitar una; `inputAccept: "image/*"`, `inputMultiple: true`; `requestsDuringPhotos` solo `GET blob:` de las miniaturas; `storageBefore`/`storageAfter` sin `localStorage`, `sessionStorage` ni cookies; `revoked: true` (el `fetch` al blob revocado falla); `screens/modal-photos-desktop-1440.png` y `screens/modal-photos-3-desktop-1440.png` |
| 12 | Con datos válidos, el modal se cierra, el formulario se resetea (destinatarios, tipo, descripción y fotos) y la publicación aparece primero bajo «PUBLICADO HOY» | ✅ | `compare/desktop-flow-1440.json` `afterPublish`: `dialogOpen: false`, `articleCount: 4` y nueva publicación en el índice 0 (divisor «PUBLICADO HOY» en `app/(app)/page.tsx`); `reopenAfterPublish`: `activePressed: []`, `kindPressed: []`, `textareaValue: ""`, `thumbnails: 0`, `previewTile: true`, `addButton: true`, `errors: 0`; captura `screens/feed-after-publish-desktop-1440.png` |
| 13 | La publicación nueva muestra badge del `TIPO` elegido, «Caro Giménez», hora local, «publicado por vos», «Para: …» derivada, el texto ingresado, 0 likes, 0 comentarios y el placeholder de foto con contador cuando se adjuntaron imágenes | ✅ | `compare/desktop-flow-1440.json` `afterPublish.firstPost`: badge `LOGRO` (`rgb(62,155,108)` sobre `rgb(207,235,216)`), «Caro Giménez», `11:28` igual al `localTime`, «publicado por vos», «Para: familia de Mateo, Sofía y Benjamín», «Hicieron una torre enorme.», `photoLabel: "Foto · 2 imágenes adjuntas"` con `photoBox` 634.4×200px, `footer: ["0","0","","Editar"]` |
| 14 | La publicación nueva persiste al navegar entre `/` y `/kids` en la misma sesión y desaparece al recargar la página (sin persistencia) | ✅ | `compare/routes-and-persistence-1440.json`: tras `/kids` y volver por cliente a `/` siguen `articleCount: 4` con la publicación creada primero; tras recargar `articleCount: 3` con los 3 posts mock originales; capturas `screens/feed-after-client-nav-desktop-1440.png` y `screens/feed-after-reload-desktop-1440.png` |
| 15 | Abrir el modal desde el drawer mobile cierra el drawer y, al cerrar el modal, el foco vuelve al botón «Nueva publicación» de la sidebar | ✅ | `compare/mobile-390.json`: `openedFromDrawer` (`drawerPresent: false`, `openDialogs: 1`) y `afterCloseFromDrawer` (`dialogOpen: false`, `drawerPresent: true`, `activeText: "Nueva publicación"`, `isNewPostButtonInDrawer: true`); re-verificado en vivo en `compare/final-check-mobile-390.json` con cierre por `Esc`; capturas `screens/drawer-open-mobile-390.png` y `screens/modal-closed-drawer-focus-mobile-390.png` |
| 16 | Los 3 posts mock, el contador «8 niños» del feed, `/kids`, `/kids/desconocido` (404), `/login` y `/activate` no cambian | ✅ | `compare/desktop-flow-1440.json` `initialFeed`: 3 artículos con sus textos originales, `hasEightChildren: true` y «Sala Soles»; `compare/routes-and-persistence-1440.json` `routes`: `/kids` 200 («Niños», 8 enlaces), `/kids/desconocido` 404 («This page could not be found.»), `/login` 200 («Iniciar sesión», navega a `/`), `/activate` 200 («Bienvenida a OpenDayCare», submit deshabilitado sin checkbox y habilitado al marcarlo, navega a `/`); `git status` sin cambios en `components/kids`, `app/(auth)` ni `app/(app)/kids` |
| 17 | Nombres de archivos, componentes, tipos, variables y funciones en inglés; el copy visible en español | ✅ | Revisión estática de `components/home/CreatePostModal.tsx`, `PostComposerProvider.tsx`, `PostsProvider.tsx`, `postFormat.ts`, `NewPostButton.tsx`, `FeedPosts.tsx`, `PostKindBadge.tsx`, `components/ui/MobileDrawer.tsx`, `MobileTopBar.tsx`, `Sidebar.tsx` y `data/mock.ts`: identificadores `CreatePostModal`, `PostComposerProvider`, `usePostComposer`, `validateNewPost`, `buildPost`, `formatAudience`, `NewPostInput`, `MAX_PHOTOS`, `selectedChildIds`, `wholeRoom`, `photosRef`, `shouldReopenDrawerRef`; copy visible en español («Nueva publicación», «Cancelar», «Publicar», labels, placeholders, errores y badges) |
| 18 | `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan | ✅ | Re-ejecutados en esta verificación: `npm run lint` exit 0 (solo 4 warnings preexistentes en `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`), `npx tsc --noEmit` exit 0 y `npm run build` exit 0 (Next.js 16.5.3: `/`, `/_not-found`, `/activate`, `/kids`, `/kids/[id]`, `/login`); consola sin errores ni warnings (`console/console-clean.json`, `console/final-console-{errors,warnings}-390.log`) |
| 19 | Nada de `references/` se importa desde `app/` ni se modifica | ✅ | Búsqueda de `references/` en `app`, `components` y `data` sin coincidencias (solo aparece en `eslint.config.mjs` como ignore); `git status --short` sin cambios en `references/` |

**Arreglos aplicados:** ninguno. Los 4 archivos modificados al iniciar la verificación (`components/home/PostComposerProvider.tsx`, `components/ui/MobileDrawer.tsx`, `components/ui/MobileTopBar.tsx` y `components/ui/Sidebar.tsx`) ya implementaban el cierre del drawer y el retorno de foco del criterio 15; se re-verificaron en vivo con Playwright. Se re-ejecutaron lint, tsc, build y la comparación visual sin necesitar cambios.

**Observaciones (fuera de los criterios, sin cambios):**

- Cierre en mobile (criterios 3 y 15): al cerrar el modal abierto desde el drawer, el drawer se reabre para devolver el foco a «Nueva publicación» y su propio efecto mantiene `body.style.overflow = "hidden"` mientras el drawer está abierto (no por el modal); `main` se restaura al instante y al cerrar el drawer se restaura `body`. En desktop ambos se restauran al cerrar el modal.
- Diferencias equivalentes frente a `crear-publicacion.dc.html`: el mockup usa `<a>` para «Cancelar»/«Publicar» y `<span>` para el título; la app usa `<button>`/`<div>` y `<dialog>` nativo por accesibilidad; el mockup está precargado (Mateo, Comida y descripción) y la app arranca vacía por decisión de la spec; `border: 0` se computa como `0px solid` y las sombras de Tailwind incluyen cuatro capas en cero antes de la sombra real; `fotoWrap` usa `flex-wrap` para el responsive a 390px (a 1440px el resultado visual es idéntico).
- `components/home/PostComposerProvider.tsx` exporta `useCreatePostOpen` sin uso en la app; no afecta a los criterios.
- Lint: 4 warnings preexistentes en `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs` (ajeno a la app); `app`, `components` y `data` sin errores ni warnings.
- Artefactos en `.playwright-mcp/spec-06-crear-publicacion/` (`screens/`, `mockup/`, `compare/`, `console/`, `snapshots/`, `fixtures/`); capturas de soporte en `specs/assets/06-crear-publicacion/`. Nada se borró.

## Decisiones tomadas y descartadas

- **Sí:** modal único gobernado por `PostComposerProvider` en `app/(app)/layout.tsx`. Evita duplicar instancias del diálogo y permite compartir el disparador entre la sidebar y el composer, siguiendo el patrón de `ChildrenProvider` (SPEC 04).
- **Sí:** los dos disparadores de `feed.dc.html` («Nueva publicación» y «Compartí un momento…»). Ambos apuntan a `crear-publicacion.dc.html` en el mockup.
- **Sí:** `PARA` derivado de `useChildren()` (8 niños mock y altas de la sesión) con selección múltiple excluyente con «Toda la sala». Reutiliza el store existente sin introducir otra lista de niños.
- **Sí:** `TIPO` de selección única con anillo de activo. El mockup no muestra un tipo preseleccionado ni marca visual de selección; el anillo hace detectable la elección sin alterar los colores exactos de cada chip.
- **Sí:** formulario vacío con validación de `PARA`, `TIPO` y `DESCRIPCIÓN`. Coherente con SPEC 04/05, que vacían los campos precargados de los mockups y validan obligatorios al enviar.
- **Sí:** autor «Caro Giménez» (la maestra que publica) con inicial «C», en lugar del nombre del niño que usan los 3 posts mock. «publicado por vos» ya indica quién publica y `PostCard` no necesita cambios.
- **Sí:** badges nuevos con los colores de los chips del mockup, manteniendo intactos los 3 badges de `feed.dc.html`. El feed reconoce visualmente el tipo elegido sin romper la pantalla existente.
- **Sí:** máximo 3 fotos con previsualización por `URL.createObjectURL` y solo `photoCount` + `photoLabel` en el post publicado. No hay backend ni almacenamiento de imágenes, y el feed ya usa un placeholder punteado para las fotos.
- **Sí:** store de publicaciones en memoria sin persistencia. Igual que SPEC 04 y SPEC 05: la publicación sobrevive a la navegación cliente y se pierde al recargar.
- **No:** editar publicaciones, likes/comentarios, detalle de publicación ni toasts. Quedan para futuras specs y sus enlaces siguen inertes.
- **No:** subir archivos, guardar blobs en `localStorage`/IndexedDB ni envíos a servidor. Fuera de alcance por la ausencia de base de datos.
- **No:** cambiar los 3 posts mock, los 8 niños mock, `/kids`, `/login` ni `/activate`.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El store de `(app)/layout.tsx` se reinicia al recargar | Es el comportamiento acordado (sin persistencia); documentado en Alcance y verificado en los criterios. |
| Dos modales nativos abiertos a la vez (drawer mobile + `showModal()`) | `NewPostButton` llama `onClose()` del drawer antes de `openCreatePost()`; verificar en mobile que no queden dos diálogos activos. |
| Fugas de `URL.createObjectURL` al quitar fotos o cerrar | Revocar cada URL en el handler de eliminación y en el cleanup del efecto de cierre. |
| Los estilos `ring-*` de Tailwind alteren el radio/centro del chip | Usar `rounded-[999px]` y anillo con `ring-offset-[#FBF4EC]`; comparar valores computados contra el mockup a 1440px. |
| Selector de imágenes con archivos no válidos o más de 3 | Filtrar por `accept="image/*"`, validar `file.type.startsWith("image/")` y descartar excedentes con mensaje o ignorándolos; nunca bloquear la publicación por las fotos. |
| `cacheComponents`/PPR con providers cliente en `(app)/layout.tsx` | Mismo patrón que `ChildrenProvider` (SPEC 04/05), ya verificado en este proyecto; comprobar `npm run build` y las rutas `/`, `/kids`, `/kids/[id]`. |

## Lo que NO está en esta spec

- Persistencia, backend, base de datos, sesión ni autenticación.
- Subida o almacenamiento real de fotos y visualización de imágenes en las publicaciones del feed.
- Edición de publicaciones, likes, comentarios funcionales, detalle de publicación, toasts ni notificaciones.
- Cambios en los 3 posts mock, los 8 niños mock, `/kids`, `/login` o `/activate`.

Cada una de esas cosas, si llega, va en su propia spec.

### Evidencia visual

![Modal Nueva publicación desktop 1440](assets/06-crear-publicacion/modal-open-desktop-1440.png)
![Modal Nueva publicación mobile 390](assets/06-crear-publicacion/modal-open-mobile-390.png)
