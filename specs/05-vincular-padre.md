# SPEC 05 — Vincular padre: modal de invitación en el perfil del niño

> **Estado:** Implementado
> **Depende de:** SPEC 02, SPEC 03, SPEC 04
> **Fecha:** 2026-12-24
> **Objetivo:** Implementar el modal «Vincular padre» en `/kids/[id]` para registrar invitaciones pendientes en memoria, dejando la verificación del código y el acceso del padre para cuando exista backend.

## Alcance

**In:**

- El botón «Vincular otro padre» de `LinkedParentsCard` en `/kids/[id]` deja de ser inerte y abre un modal `LinkParentModal`.
- Modal fiel a `references/pantallas/vincular-padre.dc.html`: tarjeta de 480px, cabecera «Vincular padre» / «a \<nombre del niño\>» / botón `×`, aviso informativo azul, campos `NOMBRE DEL PADRE/MADRE` (placeholder «Ej. Diego Fernández»), `EMAIL` (placeholder «correo@ejemplo.com»), `PARENTESCO` (Mamá / Papá / Tutor/a), bloque `CÓDIGO DE INVITACIÓN` con `7K4P9` y «Vence en 7 días», y botón «Enviar invitación» con ícono de enviar.
- Overlay oscuro y diálogo accesible con el mismo patrón que `AddChildModal` (SPEC 04): `showModal()`, cierre con `×`, `Esc` y click en backdrop; foco inicial en el primer campo; focus trap; retorno de foco al botón que abrió; bloqueo del scroll de fondo.
- Mobile: la tarjeta ocupa el ancho disponible con margen; el contenido alto scrollea dentro del modal; sin overflow horizontal a 390px; el parentesco se apila si no cabe en fila.
- Campos controlados que arrancan vacíos con los placeholders del mockup; parentesco con selección única entre Mamá, Papá y Tutor/a y «Mamá» preseleccionada como en el mockup; código de invitación fijo `7K4P9`.
- Validación de formulario inline al pulsar «Enviar invitación»: nombre obligatorio, email obligatorio con formato válido, máximo 4 padres por niño (contando activos y pendientes) y email único dentro de ese niño (sin distinguir mayúsculas ni espacios). Errores en español, borde rojo, foco automático en el primer inválido y limpieza al corregir.
- Al enviar con datos válidos, el modal se cierra, el formulario se resetea y se agrega al niño un padre `PENDIENTE` con nombre, inicial, parentesco, email e `invitationCode: "7K4P9"` en el store en memoria de `ChildrenProvider`.
- `LinkedParentsCard` muestra la nueva fila con avatar, nombre, «\<parentesco\> · invitación enviada» y badge `PENDIENTE`. `/kids` deriva el contador de padres y el badge `VINCULAR` del estado del store.
- Sin persistencia: las invitaciones creadas viven en memoria y se pierden al recargar (igual que SPEC 04). El store sigue montado en `app/(app)/layout.tsx`.
- Datos y tipos nuevos en `data/mock.ts`, helpers en `components/kids/`, componente nuevo en `components/kids/`, íconos faltantes en `components/ui/icons.tsx` y estilo del backdrop en `app/globals.css`.
- Colores, radios, bordes, sombras y tipografías exactos de `vincular-padre.dc.html`; identificadores en inglés y copy visible en español.

**Fuera de alcance (para futuras specs):**

- Envío real de correos, generación o reemisión de códigos y control real del vencimiento de 7 días.
- Verificación del código `7K4P9`, del email invitado o del parentesco; pasar un padre de `PENDIENTE` a `ACTIVA`; cuentas de padre; activación de cuenta o inicio de sesión del padre. Requiere backend y base de datos.
- Cambios en `/activate` y `/login`: siguen como en SPEC 03 (`/activate` exige el checkbox y navega a `/`, `/login` navega a `/` sin verificar credenciales).
- Persistencia (localStorage, IndexedDB, backend), sesión, cookies o hash de contraseñas.
- Vista de familia (`familia-feed.dc.html`, `familia-cuenta.dc.html`), redirección por rol y recuperación de contraseña.
- Editar o eliminar padres vinculados, reenviar o revocar invitaciones, toasts o pantalla de confirmación tras enviar.
- Cambios en el feed, el buscador de `/kids`, `ChildInfoCard`, `AllergyNotice`, `ChildCard` (salvo el contador derivado de `parents.length`) o los 8 niños mock.

## Modelo de datos

Se extiende `data/mock.ts` (identificadores en inglés, copy en español):

```ts
export type ParentRelation = "Mamá" | "Papá" | "Tutor/a";

export const INVITATION_CODE = "7K4P9";
export const MAX_PARENTS_PER_CHILD = 4;

export interface LinkedParent {
  id: string;
  name: string;
  initial: string;
  relation: string;        // "Mamá" | "Papá" | "Tutor/a"
  status: ParentStatus;
  avatarTone: AvatarTone;
  email?: string;          // solo invitaciones creadas en la sesión
  invitationCode?: string; // "7K4P9", solo visual
}
```

Contrato del store en `components/kids/ChildrenProvider.tsx`:

```ts
export interface NewParentInvitation {
  childId: string;
  name: string;
  email: string;
  relation: ParentRelation;
}

interface ChildrenStore {
  children: Child[];
  addChild: (input: NewChildInput) => Child;
  getChild: (id: string) => Child | undefined;
  inviteParent: (input: NewParentInvitation) => LinkedParent;
}
```

Convenciones:

- La validación vive en un helper puro de `components/kids/parentFormat.ts` que comparten el modal y `inviteParent`; `inviteParent` nunca agrega un padre inválido.
- Validación al enviar: `name` con trim y espacios colapsados no vacío; `email` con trim en minúsculas y formato válido (`/^\S+@\S+\.\S+$/`); `child.parents.length < MAX_PARENTS_PER_CHILD` (activos y pendientes cuentan); ningún padre del mismo niño con el mismo email normalizado.
- Mensajes de error en español: «Ingresá el nombre del padre/madre.», «Ingresá el email.», «Ingresá un email válido.», «Este niño ya tiene 4 padres vinculados.» y «Ese email ya está invitado para este niño.».
- `inviteParent` deriva el `LinkedParent`: `id` slug único del nombre contra los ids de padres existentes (sufijo `-2`, `-3` si colisiona), `initial` primera letra en mayúscula, `avatarTone` rotando `avatarToneOrder` según la cantidad de padres del niño, `status: "pending"`, `relation`, `email` normalizado e `invitationCode: INVITATION_CODE`.
- `INVITATION_CODE` («7K4P9») y «Vence en 7 días» son solo visuales: no se envía ningún correo, no se verifica el código y no hay vencimiento real.
- Los padres mock existentes no tienen `email`: no participan del control de duplicados, pero sí cuentan para el límite de 4 por niño.
- Un mismo email puede invitarse a niños distintos; los correos solo deben ser únicos dentro de cada niño.
- Sin persistencia: `ChildrenProvider` sigue en `app/(app)/layout.tsx`; las invitaciones se pierden al recargar.

## Plan de implementación

1. **Datos y validación.** Extender `data/mock.ts` con `ParentRelation`, `INVITATION_CODE`, `MAX_PARENTS_PER_CHILD`, `email?` e `invitationCode?` en `LinkedParent`. Crear `components/kids/parentFormat.ts` con la validación pura, los mensajes en español y la derivación del padre invitado. `npx tsc --noEmit` pasa.
2. **Store.** Extender `components/kids/ChildrenProvider.tsx` con `inviteParent` y exportar `NewParentInvitation`. `addChild` y `getChild` no cambian y las pantallas existentes siguen funcionando igual.
3. **Íconos y backdrop.** Añadir `SendIcon` e `InfoIcon` a `components/ui/icons.tsx` con los trazos del mockup y generalizar la clase del backdrop del diálogo en `app/globals.css` para reutilizarla en ambos modales.
4. **Modal.** Crear `components/kids/LinkParentModal.tsx` (cliente) con el patrón accesible de `AddChildModal`, estilos exactos de `vincular-padre.dc.html`, campos controlados, parentesco con estado activo/inactivo, código fijo, errores inline y reset del formulario. Responsive a 390px.
5. **Disparador.** Convertir `LinkedParentsCard` en cliente (o pasarle un callback desde `ChildProfileView` y el hijo del perfil) para que «Vincular otro padre» abra el modal con el nombre del niño y el envío de la invitación.
6. **Alta de invitación.** Conectar `inviteParent` al envío: con datos válidos, agrega el padre `PENDIENTE`, cierra y resetea el modal; el perfil muestra la fila nueva y `/kids` refleja el contador y el badge.
7. **Verificación visual y funcional.** Ejecutar `npm run lint`, `npx tsc --noEmit` y `npm run build`; probar con Playwright MCP a 1440px y 390px: apertura/cierre, foco, validaciones, límite y duplicado, alta y reseteo, contadores en `/kids`, recarga sin persistencia y que `/activate` y `/login` no cambiaron. Guardar artefactos en `.playwright-mcp/spec-05-vincular-padre/` y capturas de soporte en `specs/assets/05-vincular-padre/`.

## Criterios de aceptación

- [x] «Vincular otro padre» en `/kids/[id]` abre el modal y `×`, `Esc` y click en backdrop lo cierran.
- [x] El modal abre con foco en el primer campo, atrapa el foco, bloquea el scroll de fondo y devuelve el foco al botón al cerrar.
- [x] El modal coincide con `vincular-padre.dc.html` en textos, estructura, colores, radios, bordes, sombras y tipografías (comparación visual y computada a 1440px).
- [x] A 390px el modal cabe sin overflow horizontal y su contenido alto scrollea dentro del diálogo.
- [x] La cabecera muestra «Vincular padre» y «a \<nombre del niño\>»; el aviso menciona al niño; se ven el código `7K4P9`, «Vence en 7 días» y los placeholders «Ej. Diego Fernández» y «correo@ejemplo.com».
- [x] El formulario arranca vacío, con «Mamá» preseleccionada y el parentesco como selección única entre Mamá, Papá y Tutor/a con los estilos activo/inactivo del mockup.
- [x] Enviar con nombre o email vacíos muestra errores inline en español, borde rojo, enfoca el primer inválido y no agrega ningún padre.
- [x] Un email con formato inválido se rechaza con mensaje y no agrega ningún padre.
- [x] Si el niño ya tiene 4 padres (activos o pendientes), Enviar muestra «Este niño ya tiene 4 padres vinculados.» y no agrega ningún padre.
- [x] Si el email ya está invitado para ese niño (aunque cambien mayúsculas o espacios), Enviar muestra «Ese email ya está invitado para este niño.» y no agrega ningún padre.
- [x] Los errores desaparecen al corregir el campo correspondiente y Enviar vuelve a validar todo.
- [x] Con datos válidos, el modal se cierra, el formulario se resetea (incluida «Mamá») y el perfil muestra una fila `PENDIENTE` con «\<parentesco\> · invitación enviada» en «Padres vinculados».
- [x] Se pueden enviar invitaciones con hasta 4 correos distintos para el mismo niño y a varios niños; el mismo email puede usarse en niños distintos.
- [x] En `/kids`, el contador de padres y el badge `VINCULAR` del niño reflejan la invitación creada en la misma sesión, y las invitaciones se pierden al recargar (sin persistencia).
- [x] `/activate` y `/login` siguen igual que en SPEC 03: `/activate` solo requiere el checkbox y navega a `/`; `/login` navega a `/` sin verificar código, email ni contraseña.
- [x] El código `7K4P9` es solo visual: no se envía ningún correo, no se verifica el código ni hay vencimiento real, y el padre queda en `PENDIENTE`.
- [x] Los 8 perfiles mock, `/kids/desconocido` (404) y el feed («8 niños» · Sala Soles) no cambian.
- [x] Nombres de archivos, componentes, tipos y variables en inglés; el copy visible en español.
- [x] `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan; no hay errores en consola.
- [x] Nada de `references/` se importa desde `app/` ni se modifica.

## Informe de verificación

> **Fecha:** 2026-12-24 · **Resultado:** 20/20 criterios cumplidos · **Arreglos necesarios:** implementación completa de la spec (no existía en el árbol de trabajo) + 2 ajustes de fidelidad en `components/kids/LinkParentModal.tsx`

Verificado con `npm run lint`, `npx tsc --noEmit`, `npm run build`, Playwright MCP a 1440px y 390px (390×844 y 390×600) y comparación computada contra `references/pantallas/vincular-padre.dc.html` servido localmente. Artefactos en `.playwright-mcp/spec-05-vincular-padre/`.

| # | Criterio | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | «Vincular otro padre» en `/kids/[id]` abre el modal y `×`, `Esc` y click en backdrop lo cierran | ✅ | `compare/modal-a11y-and-invite-desktop-1440.json`: el botón abre `dialog.app-dialog` (`open: true`); `closeX`, `closeEsc` y `closeBackdrop` dejan `open: false`; captura `screens/modal-open-desktop-1440.png` |
| 2 | El modal abre con foco en el primer campo, atrapa el foco, bloquea el scroll de fondo y devuelve el foco al botón al cerrar | ✅ | `compare/modal-a11y-and-invite-desktop-1440.json`: foco inicial en `INPUT#parent-name` dentro del diálogo; 9 `Tab` consecutivos ciclan dentro (`parent-email → Mamá → Papá → Tutor/a → Enviar invitación → Cerrar → parent-name…`), `Shift+Tab` en `Cerrar` va a `Enviar invitación` y `Tab` en el envío vuelve a `Cerrar`; `body` y `main` con `overflow: hidden` al abrir y `""` al cerrar; el foco vuelve a «Vincular otro padre» al cerrar con `×`, `Esc` o backdrop |
| 3 | El modal coincide con `vincular-padre.dc.html` en textos, estructura, colores, radios, bordes, sombras y tipografías (comparación visual y computada a 1440px) | ✅ | `compare/mockup-computed-1440.json` vs `compare/modal-computed-1440.json` y `compare/modal-final-computed-1440.json`; `mockup/vincular-padre-desktop-1440.png` vs `screens/modal-open-desktop-1440.png`: 480px, fondo `#FBF4EC`, radio 24px, borde `#ECE0D0`, sombra `0 20px 50px -24px rgba(63,54,46,.35)`, cabecera `20px 26px`, cuerpo `22px 26px`, aviso `#E3ECFB`/`#3F5694` 13.5px/1.45, inputs `13px 16px` radio 14 borde 1.5px `#EADFD0` 15px `#3F362E` con placeholder `#B6A99B`, pastillas radio `999px` (`#CCD8F4`/`#4E72C8` activa, `#FFFDF9`/`#6E6359` inactiva), bloque de código `#FBF1D6` borde dashed `#E6D08A` radio 16, código Fredoka 34px/600/7px `#8A7234`, botón con gradiente `#F4977E→#EE8164` y sombra `rgba(238,129,100,.7)`, íconos 18/20/19px con trazos 2.2/2/2. Diferencias equivalentes (ver observaciones) |
| 4 | A 390px el modal cabe sin overflow horizontal y su contenido alto scrollea dentro del diálogo | ✅ | `compare/mobile-390.json`: a 390×844 el diálogo va de `left 16` a `right 374.4` (ancho 358.4), `docScrollWidth = bodyScrollWidth = 390`, botones de parentesco dentro del diálogo y contenedor con `flex-wrap: wrap`; a 390×600 `maxHeight 568px`, `overflow-y: auto`, `scrollHeight 694 > clientHeight 566`, `scrollTop` 0 → 127.2 y el botón de envío queda visible tras el scroll; capturas `screens/modal-open-mobile-390.png` y `screens/modal-open-mobile-390-short-scrolled.png` |
| 5 | La cabecera muestra «Vincular padre» y «a \<nombre del niño\>»; el aviso menciona al niño; se ven el código `7K4P9`, «Vence en 7 días» y los placeholders «Ej. Diego Fernández» y «correo@ejemplo.com» | ✅ | `compare/desktop-flow-1440.json`: cabecera "Vincular padre" / "a Mateo Fernández", aviso "Le enviaremos un correo con un código para que active su cuenta. Solo verá el feed de Mateo.", código "7K4P9", "Vence en 7 días", placeholders "Ej. Diego Fernández" y "correo@ejemplo.com" (`type=email`); con Valentina: "a Valentina Soto" y "…Solo verá el feed de Valentina." (`compare/desktop-kids-flow-1440.json`) |
| 6 | El formulario arranca vacío, con «Mamá» preseleccionada y el parentesco como selección única entre Mamá, Papá y Tutor/a con los estilos activo/inactivo del mockup | ✅ | `compare/desktop-flow-1440.json`: `name=""`, `email=""`; Mamá `aria-checked=true` con fondo `rgb(204,216,244)`, texto `rgb(78,114,200)` y borde `rgb(159,184,236)`; Papá y Tutor/a `false` con `rgb(255,253,249)`, `rgb(110,99,89)` y `rgb(236,224,208)`; radio `999px`; al clickear Papá, Tutor/a y Mamá queda una sola opción `true` cada vez |
| 7 | Enviar con nombre o email vacíos muestra errores inline en español, borde rojo, enfoca el primer inválido y no agrega ningún padre | ✅ | `compare/desktop-flow-1440.json`: errores "Ingresá el nombre del padre/madre." (`#parent-name-error`) y "Ingresá el email." (`#parent-email-error`), ambos bordes `rgb(217,88,60)` con `aria-invalid=true`, foco en `parent-name` y filas en 2; con solo el email vacío enfoca `parent-email`; captura `screens/modal-errors-desktop-1440.png` |
| 8 | Un email con formato inválido se rechaza con mensaje y no agrega ningún padre | ✅ | `compare/desktop-flow-1440.json`: `correo-invalido` → "Ingresá un email válido.", borde `rgb(217,88,60)`, foco en `parent-email`, filas en 2 |
| 9 | Si el niño ya tiene 4 padres (activos o pendientes), Enviar muestra «Este niño ya tiene 4 padres vinculados.» y no agrega ningún padre | ✅ | `compare/desktop-flow-1440.json`: quinto padre rechazado con alerta "Este niño ya tiene 4 padres vinculados." y filas en 4; `compare/desktop-kids-flow-1440.json`: Valentina (0 mock + 4 pendientes) también rechaza el quinto con el mismo mensaje y filas en 4; captura `screens/modal-limit-desktop-1440.png` |
| 10 | Si el email ya está invitado para ese niño (aunque cambien mayúsculas o espacios), Enviar muestra «Ese email ya está invitado para este niño.» y no agrega ningún padre | ✅ | `compare/desktop-flow-1440.json`: `  ANA@EJEMPLO.COM  ` → "Ese email ya está invitado para este niño." (`role=alert`), filas en 3; `compare/desktop-kids-flow-1440.json`: el mismo email se acepta para Valentina (otro niño) |
| 11 | Los errores desaparecen al corregir el campo correspondiente y Enviar vuelve a validar todo | ✅ | `compare/desktop-flow-1440.json`: al escribir el nombre desaparece su error y queda el de email; al corregir email, duplicado o límite el error correspondiente se limpia (`afterFixEmail`, `afterDuplicateEmailFix`, `afterLimitEmailChange` → `[]`); reenviar con 4 padres vuelve a mostrar "Este niño ya tiene 4 padres vinculados." (`afterLimitResubmit`) |
| 12 | Con datos válidos, el modal se cierra, el formulario se resetea (incluida «Mamá») y el perfil muestra una fila `PENDIENTE` con «\<parentesco\> · invitación enviada» en «Padres vinculados» | ✅ | `compare/desktop-flow-1440.json`: submit válido → `open: false` y foco en «Vincular otro padre»; al reabrir `name=""`, `email=""`, Mamá `true` y sin errores; fila "Ana Gómez / Papá · invitación enviada / PENDIENTE"; `screens/profile-with-parent-desktop-1440.png`; `compare/modal-a11y-and-invite-desktop-1440.json`: "Elena Prueba / Mamá · invitación enviada / PENDIENTE" |
| 13 | Se pueden enviar invitaciones con hasta 4 correos distintos para el mismo niño y a varios niños; el mismo email puede usarse en niños distintos | ✅ | `compare/desktop-kids-flow-1440.json`: Valentina recibe 4 invitaciones con correos distintos (`ana@ejemplo.com`, `bruno@ejemplo.com`, `carla@ejemplo.com`, `damian@ejemplo.com`), filas 1→4; Mateo y Valentina comparten `ana@ejemplo.com` sin conflicto; Mateo llega a 4 y Valentina a 4 |
| 14 | En `/kids`, el contador de padres y el badge `VINCULAR` del niño reflejan la invitación creada en la misma sesión, y las invitaciones se pierden al recargar (sin persistencia) | ✅ | `compare/desktop-kids-flow-1440.json`: `/kids` tras invitar muestra "Mateo Fernández … 4 padres vinculados" y "Valentina Soto … 4 padres vinculados" (sin badge `VINCULAR`); tras recargar: Mateo "2 padres vinculados" y Valentina "sin padres vinculados · VINCULAR"; el perfil de Valentina vuelve a "Sin padres vinculados."; `screens/kids-after-invites-desktop-1440.png` y `screens/kids-after-reload-desktop-1440.png` |
| 15 | `/activate` y `/login` siguen igual que en SPEC 03: `/activate` solo requiere el checkbox y navega a `/`; `/login` navega a `/` sin verificar código, email ni contraseña | ✅ | `compare/routes-and-static-desktop-1440.json`: en `/activate` el botón está deshabilitado sin checkbox y habilitado al marcarlo; el click navega a `/`; `/login` con campos vacíos y con credenciales arbitrarias navega a `/`; `git status` sin cambios en `components/auth` ni `app/(auth)` |
| 16 | El código `7K4P9` es solo visual: no se envía ningún correo, no se verifica el código ni hay vencimiento real, y el padre queda en `PENDIENTE` | ✅ | `compare/modal-a11y-and-invite-desktop-1440.json`: la invitación no dispara requests (`inviteRequests: []`), sin `localStorage`, `sessionStorage` ni cookies; la fila queda `PENDIENTE`; en código `inviteParent` solo agrega en memoria con `status: "pending"` e `invitationCode: INVITATION_CODE`, sin fetch ni envío de correo |
| 17 | Los 8 perfiles mock, `/kids/desconocido` (404) y el feed («8 niños» · Sala Soles) no cambian | ✅ | `compare/routes-and-static-desktop-1440.json`: los 8 perfiles (`mateo-fernandez`, `sofia-mendez`, `benjamin-ruiz`, `valentina-soto`, `tomas-diaz`, `emma-castro`, `lucas-romero`, `olivia-vega`) responden 200 con su `h1` y el botón; `/kids/desconocido` → HTTP 404 ("404 This page could not be found."); feed `/` con "8 niños" y "Sala Soles" (`screens/feed-desktop-1440.png`); `git diff data/mock.ts` solo agrega tipos, constantes y campos opcionales sin tocar los 8 niños |
| 18 | Nombres de archivos, componentes, tipos y variables en inglés; el copy visible en español | ✅ | Revisión de `LinkParentModal.tsx`, `parentFormat.ts`, `ChildrenProvider.tsx`, `LinkedParentsCard.tsx`, `data/mock.ts` e `icons.tsx`: identificadores `ParentRelation`, `INVITATION_CODE`, `MAX_PARENTS_PER_CHILD`, `NewParentInvitation`, `validateParentInvitation`, `buildInvitedParent`, `normalizeParentEmail`, `inviteParent`, `isModalOpen`, etc.; copy visible en español ("Vincular padre", "Enviar invitación", mensajes de error) |
| 19 | `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan; no hay errores en consola | ✅ | `npm run lint` exit 0 (4 warnings preexistentes en `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`, ajenos a la app), `npx tsc --noEmit` exit 0 y `npm run build` exit 0 (rutas `/`, `/_not-found`, `/activate`, `/kids`, `/kids/[id]`, `/login`); consola: 92 mensajes, 0 warnings y único error el 404 esperado de `/kids/desconocido` (`console/console-errors.log`) |
| 20 | Nada de `references/` se importa desde `app/` ni se modifica | ✅ | Búsqueda de `references/` en `app`, `components` y `data` sin coincidencias; `git status --short references/` vacío; el mockup se sirvió con `python -m http.server` local sin importarlo |

**Arreglos aplicados (re-verificados):**

- **Implementación completa de la spec (no existía en el árbol de trabajo):** se crearon `components/kids/LinkParentModal.tsx` y `components/kids/parentFormat.ts`; se modificaron `data/mock.ts`, `components/kids/ChildrenProvider.tsx`, `components/kids/LinkedParentsCard.tsx`, `components/kids/ChildProfileView.tsx`, `components/ui/icons.tsx`, `app/globals.css` y `components/kids/AddChildModal.tsx` (`add-child-dialog` → `app-dialog`). Re-verificado con `npm run lint`, `npx tsc --noEmit`, `npm run build` y Playwright a 1440px y 390px.
- `components/kids/LinkParentModal.tsx`: los botones de parentesco pasaron de `rounded-full` a `rounded-[999px]` para coincidir con el `999px` del mockup (`rounded-full` calculaba `calc(infinity * 1px)`). Re-verificado: radio computado `999px` en los tres botones (`compare/modal-final-computed-1440.json`).
- `components/kids/LinkParentModal.tsx`: el ícono de cierre usa `strokeWidth={2.2}` como el `stroke-width="2.2"` del mockup; antes heredaba `2` del `CloseIcon` compartido. Re-verificado: `stroke-width="2.2"` y capturas desktop/mobile.

**Observaciones (fuera de los criterios, sin cambios):**

- La implementación de la spec no estaba en el árbol de trabajo al iniciar la verificación; se completó como parte del arreglo.
- Diferencias equivalentes respecto del mockup: el diálogo nativo queda centrado (`margin: auto`) frente a la tarjeta estática con `padding-top: 40px`; `overflow-y: auto` es intencional para habilitar el scroll interno a 390px; las sombras de Tailwind incluyen cuatro `ring` en cero antes de la sombra real; los márgenes de campos se aplican en el wrapper y no en el input; `border: 0` se computa como `0px solid` vs `0px none`. En mobile la tarjeta usa 16px de margen (`w-[calc(100%-32px)]`, igual que `AddChildModal`) frente a 24px del contenedor del mockup.
- `/kids/desconocido` genera el único error de consola (`Failed to load resource: 404`), esperado por ser la navegación intencional para verificar el 404 HTTP real (`console/console-errors.log`).
- Lint: 4 warnings preexistentes en `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs` (ajeno a la app); `app`, `components` y `data` sin errores ni warnings.
- Prueba de scroll interno: a 390×844 el contenido (694px) cabe en el alto disponible; se verificó a 390×600 (`max-h = 568px`, `scrollHeight 694 > clientHeight 566`, `scrollTop` 0 → 127.2).
- Artefactos en `.playwright-mcp/spec-05-vincular-padre/` (`screens/`, `mockup/`, `compare/`, `snapshots/`, `console/`); mockup servido con `python -m http.server` local sin importar `references/`.
- Fuera de alcance (sin cambios): verificación de código, activación/login de padres, backend, persistencia, edición o eliminación de padres, feed, buscador y niños mock. `.opencode/agents/spec-verifier.md` ya tenía un cambio sin commitear al iniciar; no se tocó.

## Decisiones tomadas y descartadas

- **Sí:** modal sobre `/kids/[id]` en lugar de una ruta dedicada. El mockup es una tarjeta de formulario y el patrón ya existe con `AddChildModal`.
- **Sí:** código fijo `7K4P9` y copy «Vence en 7 días». El mockup lo muestra así y no hay backend que emita o controle códigos reales.
- **Sí:** validación de formulario inline y alta `PENDIENTE` en el store en memoria. Es lo único que se puede implementar ahora sin backend ni base de datos, igual que SPEC 04; la verificación de la invitación y el acceso del padre se documentan como futuros.
- **Sí:** hasta 4 padres por niño con correos distintos dentro de ese niño, y un mismo email puede invitarse a varios niños. Decisión del usuario: un padre con un único correo puede estar en el registro de varios hijos.
- **Sí:** los padres mock existentes cuentan para el límite de 4 pero no para duplicados de email. No se modifican los datos mock existentes.
- **Sí:** store en `app/(app)/layout.tsx` sin persistencia. `/activate` y `/login` siguen intactos, por lo que no hace falta compartir estado con el route group `(auth)`.
- **Sí:** mantener «Enviar invitación» siempre habilitado y mostrar el error inline al superar el límite. Sigue el patrón de `AddChildModal` y es más informativo que deshabilitar el botón.
- **No:** verificación de código, email o contraseña; pasar el padre a `ACTIVA`; cuentas de padre; validar credenciales en `/login`. No hay backend ni base de datos; queda explícitamente documentado para una spec futura.
- **No:** envío real de correos, códigos únicos, expiración real, persistencia, sesión o vista de familia.
- **No:** editar o eliminar padres, reenviar invitaciones, toasts o pantalla de confirmación.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| Se espera que el padre ya pueda activar su cuenta e iniciar sesión | Se repite en Alcance, criterios y «Lo que NO está en esta spec» que el flujo termina en la invitación `PENDIENTE`; activación y login esperan backend/DB y su propia spec. |
| El mismo email invitado a dos niños se marque como duplicado por error | Controlar duplicados solo dentro de `child.parents` del niño correspondiente; probar el mismo email en dos niños. |
| El límite de 4 no cuenta a los padres mock o a los pendientes | Calcularlo siempre como `child.parents.length` (mock y creados, activos y pendientes); probar con un niño que ya tiene 2 y con uno sin padres. |
| Las invitaciones creadas se pierden al recargar | Es el comportamiento acordado (sin persistencia, igual que SPEC 04); documentarlo y verificarlo en el criterio correspondiente. |
| `LinkedParentsCard` es server component y el disparador necesita cliente | Encapsular el modal en un componente cliente y pasar el callback desde `ChildProfileView` sin convertir la página en cliente. |
| Modal alto a 390px con el parentesco en fila | `max-h` con scroll interno como `AddChildModal`, sin overflow horizontal; verificar con captura. |

## Lo que NO está en esta spec

- Verificación del código de invitación, activación de la cuenta del padre e inicio de sesión con credenciales (requiere backend y base de datos).
- Envío real de correos, códigos únicos o vencimiento real.
- Persistencia, sesión, cookies y vista de familia.
- Editar o eliminar padres vinculados, reenviar invitaciones.
- Cambios en `/activate`, `/login`, el feed o los niños mock.

Cada una de esas cosas, si llega, va en su propia spec.

## Evidencia visual

![Modal Vincular padre desktop 1440](assets/05-vincular-padre/modal-open-desktop-1440.png)
![Modal Vincular padre mobile 390](assets/05-vincular-padre/modal-open-mobile-390.png)
