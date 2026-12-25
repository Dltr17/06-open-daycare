# SPEC 03 — Autenticación: inicio de sesión (/login) y activación de cuenta (/activate)

> **Estado:** Implementado. 
> **Depende de:** SPEC 01
> **Fecha:** 2026-12-23
> **Objetivo:** Replicar `login.dc.html` en `/login` y `activar-cuenta.dc.html` en `/activate` con datos ficticios, un único login sin selector Personal/Familia y sin autenticación real.

## Alcance

**In:**

- Route group `app/(auth)/` con layout propio (sin `Sidebar` ni `MobileTopBar`) y fondo `#FBF4EC`; `/login` y `/activate` viven adentro.
- `/login`: grilla de dos columnas con panel de marca a la izquierda (degradé naranja, círculos decorativos, logo blanco, titular "El día de cada niño, compartido con su familia." y pie "🌿 Guardería Sala Soles") y formulario a la derecha.
- El formulario de login es único: título "Iniciar sesión", subtítulo "Ingresá para ver el día de hoy.", campos EMAIL y CONTRASEÑA, "¿Olvidaste tu contraseña?" (inerte), botón "Iniciar sesión" y pie "¿Te invitó la guardería? Activá tu cuenta".
- Se elimina del mockup el label "INGRESO COMO" y los botones Personal/Familia.
- `/activate`: tarjeta centrada de 440px con icono de sol, "Bienvenida a OpenDayCare", subtítulo, tarjeta de invitación (avatar "M", "Te invitaron a seguir a", "Mateo · Sala Soles"), campos CÓDIGO DE INVITACIÓN, EMAIL y CREAR CONTRASEÑA, checkbox de autorización de fotos, botón "Activar mi cuenta" y pie "¿Ya tenés cuenta? Iniciar sesión".
- Navegación cruzada real entre `/login` y `/activate`; el botón de login navega a `/` y el de activación navega a `/` solo cuando el checkbox de autorización está marcado (el feed ya existe).
- Mobile: en `/login` se oculta el panel de marca y se muestra un header compacto con el logo arriba del formulario; `/activate` ya es una columna centrada.
- Datos ficticios tipados en `data/mock.ts` (datos de la invitación).
- Inputs controlados que arrancan vacíos con placeholder; el checkbox de consentimiento es funcional, arranca desmarcado y mantiene deshabilitado el botón "Activar mi cuenta" hasta que se marca.
- Componentes nuevos en `components/auth/` e íconos faltantes en `components/ui/icons.tsx` (por ejemplo `CheckIcon`).
- Colores, radios, bordes, sombras y tipografías exactos de los mockups.

**Fuera de alcance (para futuras specs):**

- Autenticación real: sesión, cookies, hash de contraseñas, validación de credenciales o de códigos.
- Recuperación de contraseña.
- Vista de familia (`familia-feed.dc.html`, `familia-cuenta.dc.html`) y redirección por rol.
- Protección de rutas del grupo `(app)` o redirección de `/login` con sesión activa.
- Envío de invitaciones por email o generación de códigos.
- Mostrar/ocultar contraseña, errores de formulario, estados de carga.
- Accesos a `/login` desde la sidebar o la home.

## Modelo de datos

Se extiende `data/mock.ts` (identificadores en inglés, copy en español):

```ts
export interface Invitation {
  childName: string;   // "Mateo"
  initial: string;     // "M"
  roomName: string;    // "Sala Soles"
}

export const invitation: Invitation = { /* datos del mockup */ };
```

Convenciones:

- Todos los inputs arrancan vacíos, con placeholder: `tu@email.com` para los emails, `••••••••` para las contraseñas y `7K4P9` para el código de invitación (muestra el formato).
- Ningún campo se precarga con datos mock: el usuario escribe sus propios datos.
- El checkbox arranca desmarcado y es funcional; mientras esté desmarcado, "Activar mi cuenta" permanece deshabilitado (`disabled`, opacidad reducida y sin sombra). Al marcarlo se habilita y navega a `/` sin validar los demás campos (no hay backend).
- El borde tinte del input de contraseña del mockup se aplica al foco, no como borde fijo.
- No hay persistencia: el estado de los formularios vive en memoria y se pierde al navegar.

## Plan de implementación

1. **Route group `(auth)`.** Crear `app/(auth)/layout.tsx` (contenedor `min-h-dvh bg-cream`, sin shell) y `app/(auth)/login/page.tsx` + `app/(auth)/activate/page.tsx` con esqueletos. `/login` y `/activate` responden y no muestran la sidebar.
2. **Datos.** Extender `data/mock.ts` con `Invitation` e `invitation` (nombre, inicial y sala del niño). `npx tsc --noEmit` pasa.
3. **Íconos.** Agregar `CheckIcon` (y los que falten) a `components/ui/icons.tsx` con los trazos del mockup; `SunIcon` ya existe.
4. **Panel de marca.** Crear `components/auth/AuthBrandPanel.tsx` con el degradé `155deg #F6A98E → #F2937A → #EC7E62`, círculos decorativos, logo blanco, titular y pie. Visible solo desde `lg`.
5. **Formulario de login.** Crear `components/auth/AuthField.tsx` (label + input) y `components/auth/LoginForm.tsx` (cliente, inputs controlados, link inerte de recuperación, botón que navega a `/`, enlace a `/activate`). Componer `/login` con la grilla `1.05fr 1fr`.
6. **Activación.** Crear `components/auth/InviteCard.tsx` y `components/auth/ActivateForm.tsx` (cliente, código/email/contraseña, checkbox de consentimiento con `<input type="checkbox">` accesible, botón deshabilitado mientras el checkbox esté desmarcado y que navega a `/` al habilitarse, enlace a `/login`). Componer `/activate` centrado a 440px.
7. **Responsive.** En `/login` debajo de `lg`, ocultar el panel y mostrar un header compacto con `Brand`; verificar que `/activate` se vea bien a 390px.
8. **Verificación visual.** Levantar `npm run dev`, capturar con Playwright MCP a 1440px y 390px, comparar con los mockups y guardar artefactos en `.playwright-mcp/spec-03-auth/` (`screens/`, `mockup/`, `compare/`, `snapshots/`, `console/`).

## Criterios de aceptación

- [x] `/login` y `/activate` renderizan sin errores en consola.
- [x] El login es único: no existe el selector Personal/Familia ni el label "INGRESO COMO".
- [x] En desktop, `/login` muestra la grilla de dos columnas (panel de marca + formulario); en mobile el panel se oculta y se ve el logo compacto arriba.
- [x] "Iniciar sesión" y "Activar mi cuenta" navegan a `/`; "¿Olvidaste tu contraseña?" queda inerte.
- [x] Los enlaces cruzados funcionan: `/login` → `/activate` y `/activate` → `/login`.
- [x] El checkbox de autorización es funcional y arranca desmarcado.
- [x] El botón "Activar mi cuenta" está deshabilitado mientras el checkbox de autorización esté desmarcado; se habilita al marcarlo, vuelve a deshabilitarse al desmarcarlo y arranca deshabilitado al volver a `/activate`.
- [x] Los inputs son controlados y arrancan vacíos con placeholder (`tu@email.com`, `••••••••`, `7K4P9`); ningún campo se precarga con datos mock.
- [x] Textos, colores, radios, bordes y sombras coinciden con `login.dc.html` y `activar-cuenta.dc.html` (comparación visual y computada).
- [x] Los datos de invitación salen de `data/mock.ts`; la presentación no hardcodea textos de datos.
- [x] Nombres de archivos, componentes, tipos y variables en inglés; el copy visible en español.
- [x] `npm run lint` y `npx tsc --noEmit` pasan.
- [x] Nada de `references/` se importa desde `app/` ni se modifica.

## Informe de verificación

**Resultado:** 13/13 criterios cumplidos. Verificado con `npm run lint`, `npx tsc --noEmit`, `npm run build`, Playwright MCP a 1440/390 y comparación computada contra los mockups. Fecha: 2026-12-23.

| Criterio | Estado | Evidencia | Arreglo |
| --- | --- | --- | --- |
| `/login` y `/activate` renderizan sin errores en consola | ✅ | Cargas frescas en Playwright: 0 errores y 0 warnings en ambas rutas; logs en `.playwright-mcp/spec-03-auth/console/` | — |
| Login único sin Personal/Familia ni "INGRESO COMO" | ✅ | Verificación del DOM visible en `/login` y grep en `components/auth` sin coincidencias | — |
| Desktop 2 columnas; mobile panel oculto y logo compacto arriba | ✅ | Computado a 1440: `737.55px 702.45px` (`1.05fr 1fr`) y panel `display:flex`; a 390: panel `display:none`, logo visible sobre el `h2`, `overflowX: 0` | — |
| "Iniciar sesión" y "Activar mi cuenta" navegan a `/`; "¿Olvidaste…?" inerte | ✅ | Click en submit de login deja `location.pathname === "/"`; click en recuperación mantiene `/login`; "Activar mi cuenta" navega a `/` solo con el checkbox marcado (ver criterio siguiente) | — |
| Enlaces cruzados `/login` ↔ `/activate` | ✅ | Click en "Activá tu cuenta" → `/activate`; click en "Iniciar sesión" → `/login` | — |
| Checkbox funcional y desmarcado por defecto | ✅ | `checked: false` al cargar; alterna con click en el label y con teclado (Tab + Space); foco visible; `<input type="checkbox">` real con label asociado | — |
| Botón "Activar mi cuenta" deshabilitado sin checkbox marcado | ✅ | En `/activate` fresco: `disabled: true`, `opacity: 0.5`, `cursor: not-allowed`, `box-shadow: none`; click no navega (sigue en `/activate`). Al marcar el label: `checked: true`, `disabled: false`, `opacity: 1`, `cursor: pointer`, sombra original; click navega a `/`. Al retroceder a `/activate`: `disabled: true` y `checked: false`. Capturas en `.playwright-mcp/spec-03-auth/screens/activate-disabled-desktop-1440.png` y `activate-enabled-desktop-1440.png` | `components/auth/ActivateForm.tsx`: `disabled={!photoConsent}` y variantes `disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none` |
| Inputs controlados, vacíos con placeholders (`tu@email.com`, `••••••••`, `7K4P9`) | ✅ | Valores iniciales `""` en los 5 campos con placeholders exactos; al escribir se actualiza el valor; al navegar y volver quedan vacíos | `components/auth/LoginForm.tsx`, `components/auth/ActivateForm.tsx`: reset de estado en el cleanup de `useLayoutEffect` (Next 16 con `cacheComponents` preservaba los borradores vía `<Activity>`) |
| Textos, colores, radios, bordes y sombras coinciden con los mockups | ✅ | Comparación visual y computada de desktop y mobile (gradiente `155deg`, radios, bordes, sombras, tipografías Fredoka/Nunito, tamaños y colores). Diferencias intencionales de spec: campos vacíos, checkbox desmarcado, borde de contraseña solo al foco, sin selector de rol | `app/(auth)/activate/page.tsx`: `p-6 sm:p-10` → `p-10` (mockup con 40px a todo ancho); `components/auth/AuthBrandPanel.tsx`: pie con `room.name` |
| Datos de invitación desde `data/mock.ts`; sin datos hardcodeados | ✅ | `Invitation` e `invitation` en `data/mock.ts`; `InviteCard` consume `invitation`; `Brand` y el panel de marca usan `room.name` | `components/auth/AuthBrandPanel.tsx` |
| Nombres en inglés; copy visible en español | ✅ | Archivos, componentes, tipos y variables en inglés; copy visible en español | — |
| `npm run lint` y `npx tsc --noEmit` pasan | ✅ | Ambos con exit 0; `npm run build` exit 0 (`/login` y `/activate` prerenderizadas) | — |
| Nada de `references/` se importa desde `app/` ni se modifica | ✅ | Grep sin coincidencias en `app/` y `components/`; `git status` sin cambios en `references/` | — |

### Observaciones

- **Lint:** 4 warnings preexistentes en `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs` (archivo ajeno a la app, ignorado por git). `npx eslint app components` pasa sin salida.
- **Next.js 16:** `cacheComponents: true` preserva el estado de las rutas con `<Activity>`; se contrastó con `node_modules/next/dist/docs/app/guides/preserving-ui-state.md` antes de aplicar el reset. Los route groups `(auth)` y `(app)` con layouts propios están soportados.
- **Artefactos:** `.playwright-mcp/spec-03-auth/` (`screens/`, `mockup/`, `snapshots/`, `console/`; `compare/` creada vacía). Los mockups se renderizaron con un servidor estático temporal ya detenido. Los screenshots en dev muestran el badge "N" de Next Dev Tools, ausente en producción.
- **Fuera de alcance:** sin auth real, validaciones, estados de carga ni accesos a `/login` desde el feed o la sidebar.
- **Observación de accesibilidad (no bloqueante):** "¿Olvidaste tu contraseña?" es un `<span>` con `cursor-pointer`, inerte según spec; no es enfocable por teclado.
- **Actualización 2026-12-23:** a pedido del usuario, el checkbox de autorización ahora habilita/deshabilita el botón "Activar mi cuenta" (ver criterio adicional y fila de verificación). Re-verificado con Playwright en `/activate`: estado inicial deshabilitado, habilitación al marcar y navegación a `/` solo habilitado.


## Decisiones tomadas y descartadas

- **Sí:** login único sin selector de rol. Pedido explícito del usuario; el mockup separa Personal/Familia y esta app no tiene dos tipos de usuario.
- **Sí:** `/login` y `/activate` en el route group `(auth)` con layout propio. Comparten fondo y no llevan sidebar, igual que `(app)` en la SPEC 02.
- **Sí:** los botones navegan a `/`. El feed ya existe y el mockup también enlaza al feed; sin auth real es la simulación más simple.
- **Sí:** panel de marca oculto en mobile con logo compacto. A 390px el panel ocupa demasiado y el formulario es lo importante.
- **Sí:** inputs controlados que arrancan vacíos con placeholder. Un formulario de ingreso no debe precargar credenciales ni datos de otra persona; los placeholders muestran el formato sin simular contenido.
- **No:** precargar valores mock en los inputs. Aunque el mockup lo haga, confunde y no representa un formulario real.
- **Sí:** checkbox desmarcado por defecto. Es un consentimiento; arrancar marcado no es correcto aunque el mockup lo muestre así.
- **Sí:** botón "Activar mi cuenta" supeditado al checkbox de autorización. Pedido explícito del usuario: sin el consentimiento marcado no se puede activar la cuenta.
- **No:** validación, errores o estados de carga. No hay backend que los justifique.
- **No:** auth real, sesión o cookies. Va en su propia spec.
- **No:** recuperación de contraseña. Link inerte.
- **No:** vista de familia o redirección por rol. No existe todavía.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El panel de marca y el formulario no coinciden en altura al ser grilla de 100vh | Usar `min-h-dvh` y flex/grid; verificar a 1440 y 390. |
| Los estilos inline del mockup no mapean 1:1 a Tailwind | Valores arbitrarios exactos y comparación con capturas. |
| El checkbox custom (span verde) no es accesible | Usar un `<input type="checkbox">` real, estilizado, con label asociado. |
| Los route groups `(auth)` y `(app)` conviven mal | No comparten layout; verificar que `/login` no muestre la sidebar. |

## Lo que NO está en esta spec

- Autenticación real, sesiones, cookies o permisos.
- Recuperación de contraseña.
- Vista de familia y redirección por rol.
- Validaciones, errores de formulario y estados de carga.
- Enlaces de ingreso desde la sidebar o la home.

Cada una de esas cosas, si llega, va en su propia spec.

## Evidencia visual

![Login desktop 1440](assets/03-auth/login-desktop-1440.png)
![Activación mobile 390](assets/03-auth/activate-mobile-390.png)

