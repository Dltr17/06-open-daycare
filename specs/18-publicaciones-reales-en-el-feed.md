# SPEC 18 — Publicaciones reales del feed con fotos en Supabase

> **Estado:** Implementado
> **Depende de:** SPEC 01, SPEC 06, SPEC 12, SPEC 16, SPEC 17
> **Fecha:** 2026-12-28
> **Objetivo:** Reemplazar el feed en memoria por publicaciones reales en Supabase, creadas por staff desde el modal con hasta 3 fotos optimizadas a WebP y visibles para las familias según sus vínculos y sala.

## Alcance

**In:**

- DAL `utils/supabase/posts.ts` con `getPostsData()`, `getPostById(id)` y `getPostPhoto(postId, photoId)`, usando `createClient(cookieStore)` y RLS de SPEC 17, con `await io()` antes de leer (patrón de `utils/supabase/kids.ts` bajo `cacheComponents: true`).
- Generación de URLs firmadas de 3600 s con `supabase.storage.from('post-photos').createSignedUrl(path, 3600)` para cada fila de `post_photos`.
- Server Action `createPost(formData)` en `app/(app)/actions.ts` con `requireAppUser()` + `isStaffRole()`, validación de destinatarios/tipo/descripción, subida de fotos a `post-photos`, inserción en `posts`/`post_children`/`post_photos`, `revalidatePath('/')` y respuesta `{ ok, id?, skippedPhotos?, error?, field? }`.
- Configuración `experimental.serverActions.bodySizeLimit = '8mb'` en `next.config.ts`: el límite por defecto de 1 MB no alcanza para 3 fotos en `FormData`.
- Optimización en el navegador en `components/home/photoUpload.ts`: máximo 3 archivos, solo `image/*`, rechazo de originales mayores a 5 MB, redimensionamiento a ancho máximo 1600 px y `canvas.toBlob('image/webp', 0.8)` con fallback a `'image/jpeg'` si el navegador no produce WebP.
- Carga parcial de fotos: si falla la subida de algunas, la publicación se crea con las que se subieron y el modal informa cuántas se omitieron; si se habían elegido fotos y ninguna pudo subirse, se muestra un mensaje inline y la publicación se crea sin imágenes. Si no se eligieron fotos, no aparece ningún aviso.
- `CreatePostModal` alimenta `PARA` con los niños reales de `getKidsData()` entregados desde `app/(app)/layout.tsx` a `PostComposerProvider`, conservando estructura visual, chips, validaciones, foco y accesibilidad de SPEC 06.
- `app/(app)/page.tsx` obtiene los posts reales y renderiza `FeedPosts` con tarjetas reales: badge del `TIPO`, autor (`users.full_name`), inicial, hora local de `published_at`, «publicado por vos» solo para staff, «Para: …» derivada, cuerpo y miniaturas reales de `post_photos` (hasta 3) en lugar del placeholder punteado. Contadores de likes y comentarios en `0` y enlaces a detalle/visor en `#` hasta SPEC 19.
- Retiro de `PostsProvider` y `mockPosts` del render del feed; eliminación de `addPost`, `buildPost`, `nextPostId` y `formatLocalTime` del store en memoria. Se conservan `validateNewPost`, `formatAudience` y `postErrorMessages` en `components/home/postFormat.ts`.
- Asset de ejemplo `public/seed/pintando-con-temperas.webp`, subido una sola vez con la sesión del staff semilla y registrado en `post_photos` para el post 2 sembrado por SPEC 17, de modo que ese post también tenga miniatura y visor reales.

**Fuera de alcance (para futuras specs):**

- Rutas `/posts/[id]` y `/posts/[id]/photos/[photoId]`: SPEC 19.
- Likes, comentarios funcionales, edición de publicaciones ni notificaciones.
- Aplicación de `childrens.photo_consent` a las fotos (se documenta como riesgo).
- Compresión o generación de miniaturas en servidor, ni `next/image`: las miniaturas usan `<img>` con `eslint-disable-next-line @next/next/no-img-element` igual que las vistas previas actuales.
- Cambios en `/kids`, `/kids/[id]`, `/login`, `/activate`, `proxy.ts`, `data/mock.ts` ni `references/`.

## Modelo de datos

No introduce tablas nuevas; consume `posts`, `post_children` y `post_photos` de SPEC 17 y `users`, `rooms`, `childrens` de specs previas.

```ts
export type PostKind =
  | "meal" | "nap" | "activity" | "achievement"
  | "encouragement" | "photo" | "announcement";

export interface FeedPhoto {
  id: string;
  url: string;        // URL firmada de 3600 s
  position: number;
  width: number | null;
  height: number | null;
}

export interface FeedPost {
  id: string;
  kind: PostKind;
  authorName: string;
  authorInitial: string;
  time: string;       // HH:MM en hora local desde published_at
  roomName: string | null;
  audience: string;   // "toda la sala" | "familia de …" calculada desde post_children
  body: string;
  photos: FeedPhoto[];
  authorIsCurrentUser: boolean;
}

export type CreatePostResult =
  | { ok: true; id: string; skippedPhotos: number }
  | { ok: false; error: string; field?: "audience" | "kind" | "body" | "form" };
```

Contrato del Server Action `createPost(formData: FormData): Promise<CreatePostResult>`:

- Campos: `audienceChildIds` (JSON de `string[]`), `wholeRoom` (`"true"`/`"false"`), `kind` (`PostKind`), `body` (`string`) y `photos` (0–3 `File`).
- Orden: validar sesión y rol → validar formulario → normalizar texto → `INSERT posts` → `INSERT post_children` → por cada foto: `storage.from('post-photos').upload('<daycare_id>/<post_id>/<uuid>.<ext>', bytes, { contentType })` y `INSERT post_photos` → `revalidatePath('/')` → devolver `{ ok: true, id, skippedPhotos }`.
- Ruta del objeto: `<daycare_id>/<post_id>/<uuid>.webp` (o `.jpg` en fallback); coincide con `(storage.foldername(name))[1] = daycare_id` de la política de SPEC 17.
- `post_photos.url` almacena esa misma ruta relativa; el DAL la convierte en URL firmada al leer.
- En respuesta de error `42501` o `/row-level security/i`, devolver `{ ok: false, error: "No tenés permisos para publicar.", field: "form" }`.

Convenciones:

- Identificadores, rutas y tipos en inglés; todo el copy visible en español.
- `formatAudience` mantiene las reglas de SPEC 06 sobre la lista real de niños, en el orden entregado por `getKidsData()`.
- Los mensajes de validación siguen siendo «Elegí al menos un destinatario.», «Elegí un tipo de publicación.» y «Escribí una descripción.».
- Mensajes inline de carga parcial: «No se pudieron subir N fotos; la publicación se creó con las demás.» y «No se pudo subir ninguna foto; la publicación se creó sin imágenes.»

## Plan de implementación

1. Crear `utils/supabase/posts.ts` con `getPostsData()` y `getPostById(id)` leyendo `posts` + `author` + `room` + `post_children` + `post_photos` bajo RLS, y generando URLs firmadas. Comprobar `npx tsc --noEmit`.
2. Crear `app/(app)/actions.ts` con `createPost` para texto solo (sin fotos) y `revalidatePath('/')`; reemplazar `FeedPosts` y `app/(app)/page.tsx` para leer `getPostsData()` y retirar `PostsProvider` del layout. Verificar que el feed muestra los 3 posts sembrados y que publicar texto persiste tras recargar.
3. Crear `components/home/photoUpload.ts` y ampliar `CreatePostModal` para adjuntar archivos, optimizarlos a WebP con fallback JPEG, enviarlos en `FormData` a `createPost` y mostrar el aviso de carga parcial. Configurar `experimental.serverActions.bodySizeLimit = '8mb'` en `next.config.ts`.
4. Ampliar `createPost` para subir cada foto a `post-photos` e insertar `post_photos`, tolerando fallos individuales y devolviendo `skippedPhotos`. Verificar con Playwright que publicar con 1–3 fotos crea miniaturas reales persistentes tras recargar.
5. Pasar los niños reales de `getKidsData()` desde `app/(app)/layout.tsx` a `PostComposerProvider` y `CreatePostModal`, y actualizar `PostCard` para mostrar las miniaturas reales. Subir una vez `public/seed/pintando-con-temperas.webp` con sesión de staff e insertar su `post_photos` para el post 2; verificar que el post sembrado muestra miniatura.
6. Validar con Playwright a 1440px y 390px: publicación sin fotos y con fotos, límite de 3, archivo >5 MB, fallback JPEG, carga parcial y fallo total, persistencia tras recarga, visibilidad de staff y de familiares de prueba (niño vinculado +general de su sala), ausencia de composer para `parent`, consola limpia y sin overflow horizontal. Guardar artefactos en `.playwright-mcp/spec-18-publicaciones-reales-en-el-feed/` y capturas en `specs/assets/18-publicaciones-reales-en-el-feed/`.
7. Ejecutar `npm run lint`, `npx tsc --noEmit`, `npm run build` y `/verify-spec 18-publicaciones-reales-en-el-feed`, dejando el reporte en el spec sin dejar datos de prueba en Supabase.

## Criterios de aceptación

- [ ] `app/(app)/page.tsx` lee `getPostsData()` bajo RLS y ya no renderiza `mockPosts` ni `PostsProvider`; recargar la página conserva las publicaciones.
- [ ] El modal «Nueva publicación» obtiene los chips de `PARA` de los niños reales de Supabase y mantiene la exclusividad entre «Toda la sala» y los niños individuales, las 7 etiquetas de `TIPO`, la validación inline y la accesibilidad de SPEC 06.
- [ ] Un `staff`/`admin` puede publicar sin fotos; la entrada nueva aparece primero en «PUBLICADO HOY» con autor real, hora local de `published_at`, «publicado por vos», «Para: …» derivada y el badge del tipo elegido, y persiste tras recargar.
- [ ] `createPost` rechaza a `role = 'parent'` en servidor con «No tenés permisos para publicar.» sin escribir en la base.
- [ ] Un `staff`/`admin` puede publicar con 1, 2 o 3 fotos; cada imagen se optimiza en el navegador a WebP (`canvas.toBlob('image/webp', 0.8)`, ancho máx. 1600 px), se sube a `post-photos` y se registra en `post_photos` con `position` correlativo.
- [ ] El selector acepta máximo 3 archivos y rechaza originales mayores a 5 MB con mensaje inline en español, sin bloquear la publicación sin fotos.
- [ ] Si `canvas.toBlob('image/webp', 0.8)` devuelve `null`, se usa JPEG como fallback y la publicación se guarda igual.
- [ ] Si falla la subida de una o dos fotos, la publicación se crea con las fotos que sí se subieron y aparece el aviso «No se pudieron subir N fotos; la publicación se creó con las demás.».
- [ ] Si se eligieron fotos y ninguna pudo subirse, aparece «No se pudo subir ninguna foto; la publicación se creó sin imágenes.» y la publicación se crea sin fotos.
- [ ] `PostCard` muestra hasta 3 miniaturas reales con URLs firmadas en lugar del placeholder punteado, y los botones/links de likes, comentarios, «Editar», detalle y visor siguen inertes (`#`) hasta SPEC 19.
- [ ] El post 2 sembrado muestra su miniatura real tras subir `public/seed/pintando-con-temperas.webp` con sesión de staff y registrar su fila en `post_photos`.
- [ ] Con un familiar de prueba vinculado a Mateo Fernández y Benjamín Ruiz, el feed muestra los 2 posts de Mateo y el anuncio general de Sala Soles; con un familiar vinculado solo a Benjamín, muestra únicamente el anuncio general de Sala Soles; ningún familiar ve posts de otra guardería ni el composer.
- [ ] `next.config.ts` declara `experimental.serverActions.bodySizeLimit = '8mb'` y `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan.
- [ ] A 1440px y 390px no hay errores de consola ni overflow horizontal; al terminar no quedan usuarios, vínculos ni publicaciones de prueba en Supabase.

## Informe de verificación

> **Fecha:** 2026-12-28
> **Resultado: 14/14 criterios cumplidos**
> **Arreglos necesarios:** 3 correcciones aplicadas durante la verificación (detalladas abajo); sin pendientes.

| # | Criterio | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | `app/(app)/page.tsx` lee `getPostsData()` bajo RLS, sin `mockPosts` ni `PostsProvider`; recargar conserva publicaciones | ✅ | Playwright con `staff@salasoles.test`: 3 posts sembrados y la publicación nueva persiste tras recargar `/`; `grep` sin referencias a `PostsProvider`, `usePosts`, `buildPost` ni `mockPosts` en `app/` y `components/` (solo la definición intacta en `data/mock.ts`, fuera de alcance). |
| 2 | Modal con chips de `PARA` reales, exclusividad, 7 etiquetas de `TIPO`, validación inline y accesibilidad de SPEC 06 | ✅ | 9 chips de `childrens` reales en el modal; «Toda la sala» desmarca niños y elegir un niño desmarca «Toda la sala»; 7 `POST_KIND_OPTIONS`; mensajes «Elegí al menos un destinatario.», «Elegí un tipo de publicación.» y «Escribí una descripción.»; se conservan `role="group"`, `aria-invalid`, `aria-describedby` y foco al primer error. |
| 3 | Publicación sin fotos con autor real, hora local, «publicado por vos», «Para: …» derivada, badge y persistencia | ✅ | «SPEC18-PASO2 publicación de texto persistida» apareció primero con `Martha Martínez`, `17:50 · publicado por vos`, `FOTO`, `Para: familia de Mateo`, 0 likes/comentarios, y persistió tras recargar. |
| 4 | `createPost` rechaza `role = 'parent'` en servidor sin escribir en la base | ✅ | Replay autenticado del Server Action con Familia A devolvió `200` y `{"ok":false,"error":"No tenés permisos para publicar.","field":"form"}`; `SELECT` sobre `public.posts` sin la fila intentada. |
| 5 | 1–3 fotos optimizadas a WebP (ancho ≤1600 px, q=0.8), subidas a `post-photos` y registradas con `position` correlativo | ✅ | «SPEC18-PASO4 con 3 fotos»: 3 objetos `image/webp` en `<daycare_id>/<post_id>/<uuid>.webp` y 3 filas en `post_photos` con `position` 0, 1, 2 y dimensiones 40×30, 60×40, 80×50; `canvas.toBlob('image/webp', 0.8)` y `MAX_OPTIMIZED_WIDTH = 1600` en `components/home/photoUpload.ts`. |
| 6 | Selector máximo 3 archivos y rechazo de originales >5 MB inline sin bloquear la publicación sin fotos | ✅ | Seleccionar 4 imágenes dejó 3 vistas previas y «Podés adjuntar hasta 3 fotos.»; PNG de 9,7 MB mostró «Cada foto debe pesar menos de 5 MB.», 0 vistas previas, y permitió publicar «SPEC18-LIMITE-5MB sin fotos». |
| 7 | Fallback a JPEG si `canvas.toBlob('image/webp', 0.8)` devuelve `null` | ✅ | Con `toBlob('image/webp')` forzado a `null` mediante `addInitScript`, «SPEC18-FALLBACK-JPEG» creó objeto `.jpg` con `image/jpeg` y su fila en `post_photos`. |
| 8 | Carga parcial: publicación con las fotos subidas y aviso «No se pudieron subir N fotos; la publicación se creó con las demás.» | ✅ | Alterando el MIME de 1 de 3 fotos en la petición del Server Action: aviso «No se pudieron subir 1 fotos; la publicación se creó con las demás.» y «SPEC18-PARCIAL-2» quedó con 2 filas en `post_photos` (`position` 0 y 2). |
| 9 | Fallo total: aviso «No se pudo subir ninguna foto; la publicación se creó sin imágenes.» y publicación sin fotos | ✅ | Con los 2 MIME alterados: aviso literal y «SPEC18-FALLO-TOTAL» con `photo_count = 0`. |
| 10 | `PostCard` muestra hasta 3 miniaturas reales con URLs firmadas; likes, comentarios, «Editar», detalle y visor inertes (`#`) | ✅ | 3 miniaturas cargadas con `naturalWidth` 40/60/80 desde `/storage/v1/object/sign/post-photos/...`; contadores en `0` y `href="#"` en comentarios, Editar y miniaturas. |
| 11 | Post 2 sembrado muestra miniatura real tras subir `public/seed/pintando-con-temperas.webp` con sesión de staff | ✅ | Asset WebP 1200×675 subido con `staff@salasoles.test`, registrado por `028_seed_spec18_post2_photo.sql` (`post_photos` = 1 fila para el post 2); miniatura en el feed con `naturalWidth = 1200`. |
| 12 | Visibilidad por vínculos/sala; sin posts de otra guardería ni composer para `parent` | ✅ | Familia A (Mateo + Benjamín): 2 posts de Mateo + anuncio general de Sala Soles (más los posts temporales dirigidos a Mateo durante la prueba); Familia B (solo Benjamín): únicamente el anuncio general; 0 botones «Nueva publicación» en ambos; la BD no contiene posts de otra guardería. |
| 13 | `experimental.serverActions.bodySizeLimit = '8mb'` y lint/tsc/build | ✅ | `next.config.ts` declara `8mb`; `npm run lint` → 0 errores (4 warnings preexistentes en `.github/modernize`), `npx tsc --noEmit` → OK, `npm run build` → OK (`Experiments: agentFeedback, serverActions`). |
| 14 | Sin errores de consola ni overflow horizontal a 1440/390 px; sin datos de prueba al terminar | ✅ | `scrollWidth == clientWidth` a 1440 y 390 en feed y modal; 0 errores de consola; `030_cleanup_spec18_verification.sql` dejó 3 posts, 2 `post_children`, 1 `post_photos`, 1 objeto en `post-photos` y eliminó los 2 pads y 2 invitaciones de prueba. |

**Arreglos necesarios (aplicados):**

- `app/(app)/actions.ts`: se corrigió el mensaje de rechazo de rol a «No tenés permisos para publicar.» (voseo) tras comprobar la respuesta del Server Action.
- `supabase/migrations/029_seed_spec18_verification_fixtures.sql`: se añadieron invitaciones `pending` con códigos `PAR18`/`PRB18`, exigidas por el trigger `handle_new_user()` para crear los perfiles `parent` de prueba.
- `supabase/migrations/030_cleanup_spec18_verification.sql`: se añadió `SET LOCAL storage.allow_delete_query = 'true';` antes del `DELETE` de `storage.objects`, requerido por `storage.protect_delete()`.

**Observaciones (fuera de los criterios, sin cambios):** en la base persiste el usuario preexistente `Diego` (`dltr17.dev@gmail.com`, `role = 'parent'`, 1 vínculo, invitación `CLHE6` aceptada), ajeno a los fixtures de esta spec; también son preexistentes el prefijo `018` duplicado en migraciones locales y las dos migraciones de prueba de conexión sin archivo local. `childrens.photo_consent` sigue documentado como riesgo para una spec futura.

### Evidencia visual

- [Feed en escritorio (1440 px)](assets/18-publicaciones-reales-en-el-feed/feed-desktop-1440.png) — 3 posts reales, miniatura del post 2, autor, hora local y badge.
- [Feed en móvil (390 px)](assets/18-publicaciones-reales-en-el-feed/feed-mobile-390.png) — mismo feed sin overflow horizontal.

## Decisiones tomadas y descartadas

- **Sí:** Server Action `createPost` con `revalidatePath('/')`. Centraliza el guard `isStaffRole` en servidor y sigue el patrón de `createChild` y `createParentInvitation`, pero con revalidación inmediata del feed.
- **Sí:** `experimental.serverActions.bodySizeLimit = '8mb'`. El valor por defecto de 1 MB se agota con 3 imágenes en `multipart/form-data`; el límite de 5 MB por archivo y el bucket de Storage siguen aplicando.
- **Sí:** optimización a WebP en el navegador. Evita declarar `sharp` (hoy solo dependencia transitiva de Next.js) y reduce el cuerpo del Server Action antes de subir.
- **Sí:** carga parcial con aviso. Cumple que una publicación con imágenes no se pierda por un archivo problemático, y que un fallo total aún permita publicar el texto.
- **Sí:** asset en `public/` + subida única autenticada como staff para `post-2`. `storage.objects` no admite bytes desde SQL; usar la sesión del staff evita introducir `service_role`.
- **Sí:** URLs firmadas de 3600 s en cada lectura. El bucket es privado y `createSignedUrl` exige la política `SELECT` de SPEC 17.
- **No:** `next/image` ni `sharp` en servidor. `next.config.ts` no tiene `images` configurado y las miniaturas ya usan `<img>` en el modal.
- **No:** `childrens.photo_consent`, likes, comentarios ni edición. Quedan para specs futuras.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El cuerpo de `FormData` supera el límite de 1 MB de Server Actions | `experimental.serverActions.bodySizeLimit = '8mb'` en `next.config.ts`, más ancho máx. 1600 px y WebP q=0.8. |
| Un navegador no soporta `toBlob('image/webp')` | Fallback a `image/jpeg`, permitido en `allowed_mime_types` del bucket. |
| `cacheComponents: true` devuelve datos congelados | `await io()` en el DAL y `revalidatePath('/')` en la Server Action, igual que los helpers de `utils/supabase/kids.ts`. |
| Un padre sin vínculos no ve ningún post ni puede publicar | Comportamiento esperado por RLS y guard `isStaffRole`; se comprueba en la verificación con fixtures y limpieza posterior. |
| Fotos de menores sin control de consentimiento | `childrens.photo_consent` se documenta como fuera de alcance y riesgo para una spec futura. |

## Lo que NO está en esta spec

- Detalle de publicación ni visor a pantalla completa como rutas (SPEC 19).
- `reactions` y `comments`.
- Edición, borrado, reenvío ni descarga de publicaciones o fotos.
- Aplicación de `photo_consent`, notificaciones ni toasts.
- Cambios en `/kids`, `/kids/[id]`, `/login`, `/activate`, `proxy.ts`, `data/mock.ts` ni `references/`.

Cada una de esas cosas, si llega, va en su propia spec.
