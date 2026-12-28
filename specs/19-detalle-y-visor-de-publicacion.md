# SPEC 19 — Detalle de publicación y visor de fotos

> **Estado:** Implementado
> **Depende de:** SPEC 06, SPEC 16, SPEC 17, SPEC 18
> **Fecha:** 2026-12-28
> **Objetivo:** Agregar las rutas `/posts/[id]` y `/posts/[id]/photos/[photoId]` para ver una publicación completa y sus fotos a pantalla completa, bajo la misma RLS del feed y en modo solo lectura.

## Alcance

**In:**

- Ruta `app/(app)/posts/[id]/page.tsx` fiel a `references/pantallas/detalle-publicacion.dc.html`: enlace «Volver al feed» hacia `/`, tarjeta `#FFFDF9` con borde `#ECE0D0`, radio 22px y padding `24px 26px`, encabezado con avatar de 48px, nombre del autor, hora y sala, `PostKindBadge`, cuerpo, galería de fotos reales de `post_photos`, fila «A 0 personas les gusta» con círculos superpuestos, botones inertes «Me encanta» y «Comentar», encabezado `COMENTARIOS · 0` y campo de comentario deshabilitado.
- Ruta `app/(app)/posts/[id]/photos/[photoId]/page.tsx` fiel a `references/pantallas/foto.dc.html`: fondo `#1A1714`, botón X de 42×42 que vuelve a `/posts/[id]`, encabezado con autor y hora/sala, escenario de imagen real con `aspect-ratio: 4/3`, `max-width: 760px` y `object-contain`, y caption con el cuerpo de la publicación. Sin botón de descarga.
- Protección por RLS en ambas rutas: `getPostById(id)` y `getPostPhoto(postId, photoId)` devuelven `null` cuando el post no es visible para el usuario → `notFound()` (404). Un `parent` accede solo a posts de sus hijos vinculados y a posts generales de la sala de sus hijos, según SPEC 17.
- URLs firmadas de 3600 s generadas por solicitud con `storage.from('post-photos').createSignedUrl(path, 3600)` en el DAL de SPEC 18; si falla la firma, se renderiza el recuadro punteado de fallback sin romper la página.
- `PostCard` (SPEC 18) enlaza el contador de comentarios y el cuerpo a `/posts/[id]`, y cada miniatura a `/posts/[id]/photos/[photoId]`; «Editar» y «Me encanta» permanecen inertes (`#`).
- Reutilización del shell autenticado `app/(app)/layout.tsx`, de `PostKindBadge` y de `components/ui/icons.tsx`; `NavLinks` marca «Feed» como activo en estas rutas.
- Responsive a 390px sin overflow horizontal, con el caption y la imagen contenidos en el viewport.

**Fuera de alcance (para futuras specs):**

- Tablas `reactions` y `comments`, Server Actions de «Me encanta» ni envío de comentarios.
- Edición o borrado de publicaciones ni descarga de fotos.
- Visor a pantalla completa como diálogo sobre el feed: se accede desde el detalle, igual que `familia-feed.dc.html`.
- Vista «Familia» con filtros por niño (`familia-feed.dc.html`), «Resumen del día» ni «Mi cuenta».
- Notificaciones, toasts ni cambio de permisos.

## Modelo de datos

No introduce tablas ni columnas nuevas. Reutiliza `posts`, `post_children`, `post_photos` y `storage.objects` de SPEC 17, y `getPostsData()`, `getPostById()` y `getPostPhoto()` de `utils/supabase/posts.ts` (SPEC 18).

```ts
export interface PostDetailData extends FeedPost {
  roomName: string | null;
  authorName: string;
  publishedAt: string; // ISO para derivar la hora local HH:MM
}

export interface PostPhotoData {
  id: string;
  postId: string;
  url: string;         // URL firmada de 3600 s
  position: number;
  width: number | null;
  height: number | null;
  label: string;       // "Foto · <posición> de <total>" para alt y texto accesible
}
```

Convenciones:

- `app/(app)/posts/[id]/page.tsx` y `app/(app)/posts/[id]/photos/[photoId]/page.tsx` declaran `export const instant = false` y llaman `await io()` antes de consultar, igual que `app/(app)/page.tsx` bajo `cacheComponents: true`.
- El encabezado muestra la línea `{HH:MM} · {authorName} · {roomName ?? daycare.name}` en lugar del texto fijo «09:40 · Maestra Caro · Sala Soles» del mockup, porque `posts.author_id` referencia al staff que publica y la sala surge de `room_id` o de la guardería del usuario.
- Los textos de estado «A 0 personas les gusta» y `COMENTARIOS · 0` son literales de solo lectura; no se consultan tablas inexistentes.
- Identificadores en inglés; copy visible en español.

## Plan de implementación

1. Ampliar `utils/supabase/posts.ts` con `getPostById(id)` y `getPostPhoto(postId, photoId)` validando UUID, devolviendo `null` si RLS oculta el post o la foto no pertenece a él, y firmando las URLs de `post_photos`. Comprobar `npx tsc --noEmit`.
2. Crear `components/posts/PostDetailCard.tsx` con la estructura y estilos de `detalle-publicacion.dc.html` en modo solo lectura, usando `PostKindBadge` y enlaces a `/posts/[id]/photos/[photoId]`. Montarlo en `app/(app)/posts/[id]/page.tsx` con `notFound()` cuando `getPostById` devuelva `null`.
3. Crear `app/(app)/posts/[id]/photos/[photoId]/page.tsx` con la estructura y estilos de `foto.dc.html`, sin icono de descarga, con X hacia `/posts/[id]` y `notFound()` cuando la foto no exista o no sea visible.
4. Actualizar `components/home/PostCard.tsx` para enlazar el contador de comentarios a `/posts/[id]` y las miniaturas a `/posts/[id]/photos/[photoId]`, manteniendo «Editar» en `#`. Verificar `NavLinks` activo y el shell en ambas rutas.
5. Verificar con Playwright a 1440px y 390px: comparación visual y computada contra `detalle-publicacion.dc.html` y `foto.dc.html`, navegación idempotente feed → detalle → visor → detalle → feed, 404 para un familiar con un post no vinculado y visibilidad de posts generales de su sala, ausencia de errores de consola y de overflow horizontal. Guardar artefactos en `.playwright-mcp/spec-19-detalle-y-visor-de-publicacion/` y capturas en `specs/assets/19-detalle-y-visor-de-publicacion/`.
6. Ejecutar `npm run lint`, `npx tsc --noEmit`, `npm run build` y `/verify-spec 19-detalle-y-visor-de-publicacion`, completando el informe de verificación y sin dejar datos de prueba en Supabase.

## Criterios de aceptación

- [x] `/posts/[id]` coincide con `detalle-publicacion.dc.html` en textos, estructura, colores, radios, sombras y tipografías, salvo las diferencias documentadas de autor real, fotos reales, contadores en 0 y controles inertes (comparación visual y computada a 1440px).
- [x] `/posts/[id]/photos/[photoId]` coincide con `foto.dc.html` en fondo `#1A1714`, cabecera, X de cierre, escenario 4:3, caption y ausencia de descarga (comparación visual y computada a 1440px).
- [x] El enlace «Volver al feed» vuelve a `/` y el X del visor vuelve a `/posts/[id]`, sin errores de consola ni pérdida de sesión.
- [x] `PostCard` abre `/posts/[id]` desde el contador de comentarios y `/posts/[id]/photos/[photoId]` desde cada miniatura; «Editar» sigue inerte.
- [x] Un `staff`/`admin` abre el detalle y el visor de los 3 posts sembrados, incluido el post 2 con su foto real.
- [x] Un familiar de prueba ve el detalle y el visor de los posts de sus hijos vinculados y del anuncio general de su sala, y recibe 404 al abrir por URL un post de otro niño o de otra guardería.
- [x] Las imágenes del detalle y del visor se cargan mediante URLs firmadas de `post-photos`; si la firma falla, se muestra el recuadro punteado de fallback sin error de consola.
- [x] «Me encanta», «Comentar», el campo «Escribí un comentario…» y el encabezado `COMENTARIOS · 0` son de solo lectura y no escriben en la base.
- [x] A 390px ambas rutas caben sin overflow horizontal y la imagen del visor se mantiene dentro del viewport.
- [x] `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan y no quedan usuarios, vínculos ni publicaciones de prueba en Supabase.

## Informe de verificación

> **Fecha:** 2026-12-28
> **Resultado:** 10/10 criterios cumplidos
> **Arreglos necesarios:** 2 ajustes visuales puntuales sobre código ya implementado (tamaño del icono `PhotoIcon` y borde punteado/sólido del recuadro de foto en el detalle); sin cambios de alcance ni de esquema.

| # | Criterio | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | `/posts/[id]` vs `detalle-publicacion.dc.html` a 1440px | ✅ | Comparación visual (`compare/app-detalle-1440.png` vs `compare/mockup-detalle-1440.png`) y computada: tarjeta `rgb(255, 253, 249)`, borde `rgb(236, 224, 208)`, radio `22px`, padding `24px 26px`, sombra `0 6px 22px -14px rgba(120,90,60,0.5)`; «Volver al feed», `PostKindBadge`, «A 0 personas les gusta», «Me encanta», «Comentar», `COMENTARIOS · 0` y campo deshabilitado. Diferencias esperadas: autor real `Martha Martínez`, hora real, foto real y contadores en 0. Arreglado: `components/posts/PostDetailCard.tsx` (icono `PhotoIcon width={34} height={34} strokeWidth={1.6}` y `border-solid` con URL / `border-dashed` sin URL). |
| 2 | `/posts/[id]/photos/[photoId]` vs `foto.dc.html` a 1440px | ✅ | Comparación visual (`compare/app-visor-1440.png` vs `compare/mockup-visor-1440.png`) y computada: fondo `rgb(26, 23, 20)`, X de `42×42` (`bg-white/14`) hacia el detalle, cabecera con autor/hora/sala, escenario `aspect-ratio: 4 / 3`, `max-width: 760px`, `object-fit: contain`, caption con el cuerpo y 0 controles de descarga. Arreglado: `app/(app)/posts/[id]/photos/[photoId]/page.tsx` (`PhotoIcon width={48} height={48} strokeWidth={1.4}` en el fallback). |
| 3 | «Volver al feed» → `/`, X → `/posts/[id]`, sin errores ni pérdida de sesión | ✅ | Playwright: `feed → /posts/c55fe0a2… → /posts/c55fe0a2…/photos/44a1bc03… → detalle → /`; `backToDetail: true`, `backToFeed: true`, `href` de «Volver al feed» = `/` y del X = `/posts/c55fe0a2…`; `browser_console_messages(level:error)` = 0 errores, `console/staff-console.log` = `Total messages: 0`. |
| 4 | `PostCard` enlaza cuerpo/comentarios y miniaturas; «Editar» inerte | ✅ | Playwright en `/`: 4 `a[aria-label="Ver publicación y comentarios"]` con `href=/posts/<uuid>`, 2 `a[aria-label^="Ver foto"]` con `href=/posts/<uuid>/photos/<photoId>`, 4 enlaces «Editar» con `href="#"`. `components/home/PostCard.tsx:47,66,99,107`. |
| 5 | Staff abre detalle y visor de los 3 posts sembrados (post 2 con foto real) | ✅ | Playwright con `staff@salasoles.test`: los 3 posts sembrados (`62b8c9a9…`, `8776527c…`, `72b847ff…`) devuelven 200 y muestran `COMENTARIOS · 0`; el detalle y visor del post 2 (`62b8c9a9…`) cargan `/posts/62b8c9a9…/photos/0beff4f5…` con `img.complete && naturalWidth > 0` (`pintando-con-temperas.webp`). |
| 6 | Familiar ve posts de sus hijos y anuncio general; 404 para otro niño/otra guardería | ✅ | Verificación con familiar de prueba `spec19-parent@salasoles.test` (Mateo + Benjamín, fixtures `031`/`032` ya limpiadas): detalle y visor de los posts de sus hijos y del anuncio general de Sala Soles; al abrir por URL el post `c55fe0a2…` de otro niño y su foto `44a1bc03…`, página 404 por defecto de Next con `h1=404` y meta `noindex` (`snapshots/parent-404.yml`, `screens/padre-404-visor-desktop-1440.png`, `console/parent-console.log` sin errores). `getPostById`/`getPostPhoto` aplican la misma RLS (`utils/supabase/posts.ts:158-201`). |
| 7 | URLs firmadas de `post-photos` y fallback punteado sin error | ✅ | `SIGNED_URL_TTL_SECONDS = 3600` y `createSignedUrl(photo.url, 3600)` en `utils/supabase/posts.ts:63,88-90`; el token JWT del `<img>` del visor confirma `exp - iat = 3600` y ruta `/storage/v1/object/sign/post-photos/…`. Fallback con foto no firmable (`033_seed_spec19_fallback_recheck.sql`, limpiada en `034`): `screens/fallback-detalle-desktop-1440-recheck.png`, `fallback-detalle-mobile-390-recheck.png`, `fallback-visor-desktop-1440-recheck.png`, `fallback-visor-mobile-390-recheck.png`, sin `<img>` roto ni errores de consola. Arreglado: tamaño de `PhotoIcon` en `PostDetailCard.tsx` y `photos/[photoId]/page.tsx`, y `border-dashed` cuando no hay URL. |
| 8 | Controles de solo lectura, sin escrituras en BD | ✅ | `components/posts/PostDetailCard.tsx:120-152`: `<button type="button" disabled>` («Me encanta»), `<div>` sin handler («Comentar»), `<input disabled placeholder="Escribí un comentario…">`, literal `COMENTARIOS · 0`. Playwright: `likeDisabled: true`, `inputDisabled: true`; conteos de BD inmutables tras la navegación (4 posts, 3 `post_children`, 2 `post_photos`, 2 `users`, 1 `invitations`, 1 `parent_children`, 2 objetos en `post-photos`). |
| 9 | 390px sin overflow horizontal; imagen del visor contenida | ✅ | Playwright a `390×844`: `scrollWidth - clientWidth = 0` en detalle y visor; imagen del visor `left=26.8`, `right=354.0` dentro de `innerWidth=390` (`object-contain`); capturas `specs/assets/19-detalle-y-visor-de-publicacion/detalle-mobile-390.png` y `visor-mobile-390.png`. |
| 10 | `lint`, `tsc`, `build` y BD sin datos de prueba | ✅ | `npm run lint`: 0 errores (4 warnings preexistentes en `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`); `npx tsc --noEmit`: sin errores; `npm run build`: OK (`◐ /posts/[id]`, `◐ /posts/[id]/photos/[photoId]`). Consulta `execute_sql` post-limpieza: 4 posts (3 sembrados + el preexistente «Excelente, trabajo.», conservado), 3 `post_children`, 2 `post_photos`, 2 `users`, 1 `invitación`, 1 `parent_children`, 2 objetos en `post-photos`; migraciones `031`–`034` aplicadas en remoto, sin filas de prueba. |

**Arreglos aplicados:**

- `components/posts/PostDetailCard.tsx`: `PhotoIcon width={34} height={34} strokeWidth={1.6}` en el recuadro de fallback y `border-solid` cuando existe URL / `border-dashed` cuando la firma falla, acercando el icono y el trazo al mockup.
- `app/(app)/posts/[id]/photos/[photoId]/page.tsx`: `PhotoIcon width={48} height={48} strokeWidth={1.4}` en el escenario 4:3 de fallback, acorde a `foto.dc.html`.

**Observaciones (fuera de los criterios, sin cambios):**

- Next.js 16.5.3 con `cacheComponents: true` produce soft 404 (`HTTP 200` con UI 404 de Next y meta `noindex`) al ejecutar `notFound()` tras streaming; comportamiento ya documentado y aceptado en `specs/13-perfil-de-nino-por-uuid.md`, no se modifica `proxy.ts`.
- El 4º post («Excelente, trabajo.») es dato preexistente del usuario, no fixture de esta spec, y se conserva.
- A 390px la miniatura única del detalle usa `object-cover` en `h-[280px]` y recorta levemente la obra; el criterio de mobile exige solo ausencia de overflow y contención de la imagen del visor, ambos verificados.
- `NavLinks` marca «Feed» como activo (`aria-current`) en ambas rutas, reutilizando el shell autenticado.

### Evidencia visual

![Detalle de publicación desktop 1440](assets/19-detalle-y-visor-de-publicacion/detalle-desktop-1440.png)
![Visor de foto desktop 1440](assets/19-detalle-y-visor-de-publicacion/visor-desktop-1440.png)

## Decisiones tomadas y descartadas

- **Sí:** dos rutas anidadas en lugar de un diálogo sobre el feed. El mockup `foto.dc.html` es una pantalla completa independiente y `feed.dc.html` / `familia-feed.dc.html` enlazan a detalle y visor como destinos.
- **Sí:** detalle de solo lectura. `posts` ya es real, pero `reactions` y `comments` no existen en la BD; implementarlas mezclaría un sistema de interacción con esta entrega.
- **Sí:** mostrar el autor real (`users.full_name`) y la sala real en lugar de «Mateo» y «Maestra Caro». En el modelo implementado `author_id` es el staff que publica, no el niño del texto.
- **Sí:** X para volver al detalle y sin descarga. El icono de descarga de `foto.dc.html` queda fuera de alcance por tratarse de fotos privadas de menores.
- **Sí:** `notFound()` bajo la misma RLS del feed. Evita filtrar existencia de publicaciones de otros padres o guarderías mediante URL directa.
- **No:** diálogo de visor, rutas de familia con filtros, ni `next/image`. El visor usa `<img>` con URL firmada y `object-contain`.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| URL directa a un post no visible | `getPostById` y `getPostPhoto` aplican RLS y devuelven `null` → `notFound()`. |
| La URL firmada expira mientras el usuario está en la página | `expiresIn = 3600` s se calcula por solicitud; al recargar se genera una nueva. |
| `cacheComponents`/PPR congela el detalle | `export const instant = false` y `await io()` en ambas páginas, más lectura con `createClient(cookieStore)`. |
| Diferencia visual frente al mockup por autor y contadores | Documentada en el modelo de datos y verificada como diferencia esperada en el informe. |

## Lo que NO está en esta spec

- `reactions`, `comments`, «Me encanta» ni envío de comentarios.
- Edición o borrado de publicaciones ni descarga de fotos.
- Vista de familia con filtros por niño.
- Notificaciones ni toasts.
- Cambios en `proxy.ts`, `/login`, `/activate`, `data/mock.ts` ni `references/`.

Cada una de esas cosas, si llega, va en su propia spec.
