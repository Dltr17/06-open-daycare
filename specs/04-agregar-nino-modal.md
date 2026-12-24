# SPEC 04 — Agregar niño: modal en /kids

> **Estado:** Implementado
> **Depende de:** SPEC 02
> **Fecha:** 2026-12-23
> **Objetivo:** Implementar el alta de niños desde un modal accesible en `/kids` fiel a `references/pantallas/agregar-nino.dc.html`, con tres salas mock, validación de obligatorios y alta en memoria compartida entre lista y perfil.

## Alcance

**In:**

- El botón "Agregar niño" de `/kids` deja de ser inerte y abre un modal.
- Modal fiel a `agregar-nino.dc.html`: tarjeta de 520px, cabecera `Cancelar` / `Agregar niño` / `Guardar`, campos NOMBRE COMPLETO, FECHA DE NACIMIENTO + SALA en fila, ALERGIAS (ETIQUETAS) y NOTAS MÉDICAS.
- Overlay oscuro sobre `/kids`, diálogo accesible: cierre con Cancelar, `Esc` y click en backdrop; foco inicial en el primer campo; focus trap; retorno de foco al botón que abrió; bloqueo del scroll de fondo.
- Mobile: la tarjeta ocupa el ancho disponible con margen; FECHA DE NACIMIENTO y SALA se apilan en una columna; el contenido alto scrollea dentro del modal.
- Campos controlados que arrancan vacíos: nombre, fecha, sala (placeholder "Elegí una sala"), alergias sin etiquetas y notas médicas.
- Fecha con `<input type="date">` y `max` igual a hoy; sala con `<select>` desde las salas mock mostrando `shortName` ("Soles", "Lunas", "Estrellas").
- Alergias como chips: se agregan separadas por coma o `Enter`, se muestran como etiquetas removibles; opcional.
- Validación al pulsar Guardar: nombre completo, fecha de nacimiento válida y no futura, y sala son obligatorios; alergias y notas médicas son opcionales.
- Errores inline en español bajo cada campo inválido, con borde rojo; se limpian al corregir; foco automático en el primer campo inválido.
- Tres salas mock: Soles (los 8 niños actuales), Lunas y Estrellas (vacías). `/kids` agrupa la lista por sala en ese orden, con encabezado y contador derivado por sala.
- Store cliente en memoria compartido por `/kids` y `/kids/[id]`: el niño nuevo aparece en la lista y su perfil funciona durante la sesión; se pierde al recargar.
- Perfil del niño nuevo: sala correcta en cabecera y ficha, fecha de nacimiento, ingreso del mes actual, aviso con alergias y notas médicas, y "Sin padres vinculados."
- Búsqueda por nombre en todas las salas; al guardar un niño se limpia la búsqueda para que el alta quede visible.
- Datos y tipos nuevos en `data/mock.ts`, componentes en `components/kids/` y estilos exactos del mockup.
- Colores, radios, bordes, sombras y tipografías exactos de `agregar-nino.dc.html`.

**Fuera de alcance (para futuras specs):**

- Persistencia (localStorage, IndexedDB, backend), autenticación o base de datos.
- Editar niño, vincular padre, resumen del día y cualquier otro acceso inerte.
- Ruta dedicada `/kids/nuevo` o `/kids/new`.
- Niños mock adicionales en Lunas o Estrellas.
- Actualización en vivo del contador del feed: el feed sigue mostrando "8 niños" de Sala Soles.
- Filtros por sala, orden, paginación o validación de nombres duplicados.
- Validaciones adicionales (edad mínima/máxima, documento, teléfono) y notificaciones/toasts.

## Modelo de datos

Se extiende `data/mock.ts` (identificadores en inglés, copy en español):

```ts
export type RoomId = "soles" | "lunas" | "estrellas";

export interface Room {
  id: RoomId;
  name: string;        // "Sala Soles"
  shortName: string;   // "Soles"
  children: number;    // conteo inicial mock: Soles 8, Lunas 0, Estrellas 0
  dateLabel?: string;  // "martes 17 jun" solo en Soles
}

export interface Child {
  id: string;
  roomId: RoomId;      // nuevo campo; los 8 niños mock son "soles"
  name: string;
  initial: string;
  age: number;
  avatarTone: AvatarTone;
  allergies: string[];
  birthDateLabel: string;
  joinedLabel: string;
  allergyNote?: string;
  medicalNotes?: string; // nuevo campo para las notas médicas del modal
  parents: LinkedParent[];
}

export const rooms: Room[] = [
  { id: "soles", name: "Sala Soles", shortName: "Soles", children: 8, dateLabel: "martes 17 jun" },
  { id: "lunas", name: "Sala Lunas", shortName: "Lunas", children: 0 },
  { id: "estrellas", name: "Sala Estrellas", shortName: "Estrellas", children: 0 },
];

export const room: Room = rooms[0]; // compatibilidad con feed, Brand e invitación
```

Contrato del store en `components/kids/ChildrenProvider.tsx`:

```ts
export interface NewChildInput {
  name: string;
  birthDate: string;    // "YYYY-MM-DD" del input date
  roomId: RoomId;
  allergies: string[];  // etiquetas ya normalizadas
  medicalNotes: string;
}

interface ChildrenStore {
  children: Child[];
  addChild: (input: NewChildInput) => Child;
  getChild: (id: string) => Child | undefined;
}
```

Convenciones:

- `rooms` tiene orden fijo Soles, Lunas, Estrellas. Solo Soles conserva `dateLabel`; el export `room` sigue siendo Sala Soles para feed, `Brand`, `AuthBrandPanel` e `invitation`.
- En `/kids`, los contadores por sala se derivan del estado del store; `rooms[].children` es solo el conteo inicial mock.
- `addChild` deriva el `Child` completo: `id` slug único del nombre (sin acentos, con sufijo `-2`, `-3` si colisiona), `initial` primera letra en mayúscula, `age` años cumplidos contra la fecha local de hoy, `birthDateLabel` con formato `d mmm yyyy` ("12 mar 2022"), `joinedLabel` con mes actual abreviado y año ("dic 2026"), `allergies` en mayúsculas, `medicalNotes` con trim o `undefined`, `parents: []`, `allergyNote: undefined` y `avatarTone` rotando la lista de tonos.
- Meses abreviados en español: `ene, feb, mar, abr, may, jun, jul, ago, sep, oct, nov, dic`.
- Las fechas se interpretan como fecha local (no UTC) para edad y etiquetas.
- Alergias: separadas por coma o `Enter`, con trim, sin vacías ni duplicados sin distinguir mayúsculas; se muestran en mayúsculas y se pueden quitar con su botón.
- Fecha de nacimiento: fecha real, obligatoria y no posterior a hoy.
- Sin persistencia: el store vive en memoria, sobrevive a la navegación cliente entre `/kids` y `/kids/[id]` y se reinicia al recargar. El feed sigue leyendo los datos mock.

## Plan de implementación

1. **Datos y salas mock.** Extender `data/mock.ts` con `RoomId`, `medicalNotes?`, `roomId` en los 8 niños, `rooms` (Soles/Lunas/Estrellas) y mantener `room` como Soles. El feed sigue mostrando "8 niños". `npx tsc --noEmit` pasa.
2. **Helpers de derivación.** Crear `components/kids/childFormat.ts` con funciones puras: slug único, cálculo de edad, formato de fecha de nacimiento e ingreso, normalización de etiquetas de alergia y rotación de `avatarTone`.
3. **Store compartido.** Crear `components/kids/ChildrenProvider.tsx` (cliente) con estado inicializado desde `children`, `addChild` y `getChild`, y montarlo en `app/(app)/layout.tsx` envolviendo `{children}`. Las pantallas existentes siguen funcionando igual.
4. **Lista agrupada por sala.** Convertir `/kids` en una composición cliente (`KidsDirectory`) que consume el store: buscador, una sección por sala en orden Soles/Lunas/Estrellas con encabezado y contador derivado, grilla 2/1 columnas, mensaje "No hay niños en esta sala." en salas vacías, ocultar salas sin coincidencias al buscar y mantener "No encontramos niños con ese nombre." como vacío global.
5. **Perfil desde el store.** `/kids/[id]` pasa a un wrapper server que entrega el `id` a una vista cliente que resuelve con `getChild`; llama `notFound()` en el server si el id no pertenece a los 8 mock y la URL no trae `?created=1`. `ChildCard` agrega `?created=1` solo a las tarjetas de niños creados en la sesión, para que el perfil nuevo abra sin romper el 404 HTTP real de `/kids/desconocido`. Si al recargar esa URL el store ya no tiene al niño, la vista cliente muestra "No encontramos este niño.". `ChildProfileHeader` y `ChildInfoCard` usan la sala del niño (`rooms.find`). `AllergyNotice` muestra `allergies` y `medicalNotes` del niño nuevo y conserva `allergyNote` de los mock.
6. **Modal `AddChildModal`.** Crear `components/kids/AddChildModal.tsx` con overlay y diálogo accesible, estilos del mockup, campos controlados, select de salas con placeholder, fecha `type="date"` con `max` hoy, chips de alergias y textarea. Conectar "Agregar niño" en `KidsHeader` con el estado de apertura de `KidsDirectory`; cerrar con Cancelar, `Esc` y backdrop, con focus trap, foco inicial, retorno de foco y scroll bloqueado. Responsive a 390px.
7. **Validación y alta.** Al pulsar Guardar, validar nombre, fecha (formato real y no futura) y sala; mostrar errores inline en español, enfocar el primer campo inválido y limpiar el error al corregir. Con datos válidos, `addChild`, cerrar el modal, resetear el formulario y limpiar la búsqueda; la tarjeta aparece en su sala con el contador actualizado y su perfil abre en la misma sesión.
8. **Verificación visual y funcional.** Ejecutar `npm run lint`, `npx tsc --noEmit` y `npm run build`; probar con Playwright MCP a 1440px y 390px: apertura/cierre, validaciones, chips, alta en sala vacía y en Soles, agrupación y contadores, perfil del niño nuevo, perfiles existentes y 404. Guardar artefactos en `.playwright-mcp/spec-04-agregar-nino-modal/`.

## Criterios de aceptación

- [x] `/kids` renderiza la lista agrupada en Soles, Lunas y Estrellas sin errores en consola, con Soles en 8 niños y las otras dos en 0.
- [x] El botón "Agregar niño" abre el modal y Cancelar, `Esc` y click en backdrop lo cierran.
- [x] El modal abre con foco en el primer campo, atrapa el foco, bloquea el scroll de fondo y devuelve el foco al botón al cerrar.
- [x] El modal coincide con `agregar-nino.dc.html` en textos, estructura, colores, radios, bordes, sombras y tipografías (comparación visual y computada a 1440px).
- [x] A 390px el modal cabe sin overflow horizontal y FECHA DE NACIMIENTO y SALA se apilan en una columna.
- [x] El formulario arranca vacío, con la sala en placeholder "Elegí una sala", sin chips y con los placeholders del mockup.
- [x] Guardar con los obligatorios vacíos muestra errores inline bajo NOMBRE COMPLETO, FECHA DE NACIMIENTO y SALA, enfoca el primer error y no agrega ningún niño.
- [x] Una fecha de nacimiento futura se rechaza con mensaje; una fecha válida pasada se acepta.
- [x] Alergias y notas médicas pueden quedar vacías y el alta se guarda igual.
- [x] Las alergias se agregan con coma o `Enter`, se muestran como chips removibles, ignoran vacías y duplicadas, y al guardar quedan en mayúsculas.
- [x] Los errores desaparecen al corregir el campo correspondiente y Guardar vuelve a validar todo.
- [x] Con datos válidos, el modal se cierra, el formulario se resetea, la búsqueda se limpia y el niño aparece en la tarjeta de su sala con inicial, edad, "sin padres vinculados" y badge de alergia o VINCULAR según corresponda.
- [x] El contador de la sala elegida se incrementa y la tarjeta muestra "sin padres vinculados" cuando no tiene padres.
- [x] El buscador filtra por nombre en las tres salas, oculta las salas sin coincidencias y muestra "No encontramos niños con ese nombre." cuando no hay resultados.
- [x] La sala vacía muestra "No hay niños en esta sala."
- [x] El niño creado persiste al navegar a su perfil y volver a `/kids`, y desaparece al recargar la página (sin persistencia).
- [x] El perfil del niño nuevo muestra su nombre, edad, sala correcta en cabecera y ficha, fecha de nacimiento formateada, ingreso del mes actual, alergias y notas médicas en el aviso, y "Sin padres vinculados.".
- [x] Los 8 perfiles mock existentes se ven igual que antes y `/kids/desconocido` sigue respondiendo 404.
- [x] El feed sigue mostrando "8 niños" y Sala Soles, y `Brand`, `AuthBrandPanel` e `invitation` no cambian.
- [x] Nombres de archivos, componentes, tipos y variables en inglés; el copy visible en español.
- [x] `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan.
- [x] Nada de `references/` se importa desde `app/` ni se modifica.

## Informe de verificación

> **Fecha:** 2026-12-23 · **Resultado:** 22/22 criterios cumplidos · **Arreglos necesarios:** 1 (`components/kids/AddChildModal.tsx`)

Verificado con `npm run lint`, `npx tsc --noEmit`, `npm run build`, Playwright MCP a 1440px y 390px, y Context7/`node_modules/next/dist/docs` para `notFound()` e `instant = false` en Next 16.

| # | Criterio | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | `/kids` renderiza la lista agrupada en Soles, Lunas y Estrellas sin errores en consola, con Soles en 8 niños y las otras dos en 0 | ✅ | Carga limpia a 1440 y 390: 0 errores y 0 warnings (`console/kids-desktop-1440-console.txt`, `console/kids-mobile-390-console.txt`); secciones `SALA SOLES 8 niños`, `SALA LUNAS 0 niños` y `SALA ESTRELLAS 0 niños` (`snapshots/kids-desktop-1440.yml`, `screens/kids-desktop-1440.png`) |
| 2 | El botón "Agregar niño" abre el modal y Cancelar, `Esc` y click en backdrop lo cierran | ✅ | Click en "Agregar niño" abre el `dialog`; `Cancelar`, `Escape` y click en backdrop (`elementFromPoint(100,100)` devuelve el `dialog`) pasan `open` a `false`; en los tres casos el foco vuelve al botón disparador |
| 3 | El modal abre con foco en el primer campo, atrapa el foco, bloquea el scroll de fondo y devuelve el foco al botón al cerrar | ✅ | Al abrir `document.activeElement.id === "child-name"`; Tab cicla dentro del diálogo (último campo → `Cancelar`; `Shift+Tab` en `Cancelar` → textarea) y no escapa; `body.style.overflow` y `main.style.overflow` quedan en `hidden` y se restauran al cerrar; el foco vuelve a "Agregar niño" |
| 4 | El modal coincide con `agregar-nino.dc.html` en textos, estructura, colores, radios, bordes, sombras y tipografías (comparación visual y computada a 1440px) | ✅ | Comparación con `mockup/agregar-nino-desktop-1440.png` y estilos computados (`compare/modal-computed-1440.json`): 520px, fondo `#FBF4EC`, radio 24px, borde `#ECE0D0`, sombra `0 20px 50px -24px rgba(63,54,46,.35)`, header `20px 26px`, cuerpo `24px 26px`, labels 12px/800/0.7px `#94887B` con `mb 8px`, inputs `13px 16px`/radio 14/1.5px `#EADFD0`/15px `#3F362E`/placeholder `#B6A99B`, título Fredoka 18px 600, Cancelar 15px 700 `#94887B`, Guardar 15px 800 `#D9583C`, textarea `min-height: 90px` con `line-height: 1.5` y `resize: vertical`. Desviaciones intencionales de la spec en observaciones |
| 5 | A 390px el modal cabe sin overflow horizontal y FECHA DE NACIMIENTO y SALA se apilan en una columna | ✅ | `compare/modal-mobile-390.json`: diálogo `x=16`, ancho 358.4, `right=374.4`, `docScrollWidth=390`, `scrollWidth=clientWidth=357`; FECHA (`top 328.7`) y SALA (`top 415.1`) en columna (`stacked: true`); a 390×500 scrollea dentro (`scrollHeight 588 > clientHeight 466`, `scrollTop` 0 → 120, `overflow-y: auto`); captura `screens/modal-open-mobile-390.png` |
| 6 | El formulario arranca vacío, con la sala en placeholder "Elegí una sala", sin chips y con los placeholders del mockup | ✅ | `compare/form-reset-1440.json`: `name`, `date` y `room` vacíos; select con "Elegí una sala" seleccionada y opciones Soles/Lunas/Estrellas; sin chips; placeholders "Ej. Martina López", "Ej. Maní, Lactosa" e "Indicaciones, medicación, contactos…"; `max` de fecha = hoy (`2026-12-23`) |
| 7 | Guardar con los obligatorios vacíos muestra errores inline bajo NOMBRE COMPLETO, FECHA DE NACIMIENTO y SALA, enfoca el primer error y no agrega ningún niño | ✅ | `compare/validation-empty-1440.json` y `compare/validation-borders-after-fix.json`: errores "Ingresá el nombre completo.", "Ingresá la fecha de nacimiento." y "Elegí una sala."; `aria-invalid="true"` y borde `rgb(217, 88, 60)` en los tres; foco en `child-name`; la grilla sigue con 8 tarjetas |
| 8 | Una fecha de nacimiento futura se rechaza con mensaje; una fecha válida pasada se acepta | ✅ | Con `2027-01-05` Guardar muestra "La fecha de nacimiento no puede ser futura." y enfoca `child-birth-date`; `max="2026-12-23"`; con `2022-03-12` se guarda y el perfil muestra "12 mar 2022" |
| 9 | Alergias y notas médicas pueden quedar vacías y el alta se guarda igual | ✅ | Alta de "Mateo Fernández" en Estrellas sin alergias ni notas: se guarda y la tarjeta muestra `VINCULAR` (`compare/after-save-optional-1440.json`) |
| 10 | Las alergias se agregan con coma o `Enter`, se muestran como chips removibles, ignoran vacías y duplicadas, y al guardar quedan en mayúsculas | ✅ | Coma: `maní,` → `MANÍ`; ` lactosa , MANÍ, ` → `LACTOSA` (duplicado y vacías ignorados). `Enter`: `huevo` → `HUEVO`; `Enter` con espacios no agrega nada; el botón `Quitar alergia HUEVO` lo elimina. Al guardar y en el perfil quedan `MANÍ` y `LACTOSA` |
| 11 | Los errores desaparecen al corregir el campo correspondiente y Guardar vuelve a validar todo | ✅ | Al escribir el nombre desaparece su error y quedan fecha/sala; al escribir la fecha queda solo sala; Guardar con fecha futura vuelve a mostrar el error de fecha y enfoca el primer inválido; con todo corregido guarda |
| 12 | Con datos válidos, el modal se cierra, el formulario se resetea, la búsqueda se limpia y el niño aparece en la tarjeta de su sala con inicial, edad, "sin padres vinculados" y badge de alergia o VINCULAR según corresponda | ✅ | `compare/after-save-1440.json` y `after-save-optional-1440.json`: modal cerrado y foco en el botón; al reabrir el formulario está vacío (`form-reset-1440.json`); búsqueda "Mateo" limpiada a `""`; "Benjamín Núñez" (B, "4 años · sin padres vinculados", badge `MANÍ`, `/kids/benjamin-nunez?created=1`) y "Mateo Fernández" (M, "2 años · sin padres vinculados", badge `VINCULAR`, `/kids/mateo-fernandez-2?created=1`) |
| 13 | El contador de la sala elegida se incrementa y la tarjeta muestra "sin padres vinculados" cuando no tiene padres | ✅ | Tras las altas: `SALA LUNAS 1 niño`, `SALA ESTRELLAS 1 niño` y `SALA SOLES 9 niños` (con "Lucía Paz"); las tarjetas sin padres dicen "sin padres vinculados" |
| 14 | El buscador filtra por nombre en las tres salas, oculta las salas sin coincidencias y muestra "No encontramos niños con ese nombre." cuando no hay resultados | ✅ | `Mateo` muestra Soles y Estrellas y oculta Lunas; `Núñez` muestra solo Lunas; `benjamín` muestra Soles y Lunas y oculta Estrellas; `zzz` deja 0 secciones y muestra "No encontramos niños con ese nombre." |
| 15 | La sala vacía muestra "No hay niños en esta sala." | ✅ | Lunas y Estrellas muestran "No hay niños en esta sala." en carga inicial (`snapshots/kids-desktop-1440.yml`) |
| 16 | El niño creado persiste al navegar a su perfil y volver a `/kids`, y desaparece al recargar la página (sin persistencia) | ✅ | `/kids` → perfil de Benjamín (`/kids/benjamin-nunez?created=1`) → "Volver a Niños": el niño y `SALA LUNAS 1 niño` siguen; recarga completa de `/kids`: vuelve a `SALA LUNAS 0 niños` y desaparecen los creados; `/kids/mateo-fernandez-2?created=1` tras recargar muestra "No encontramos este niño." |
| 17 | El perfil del niño nuevo muestra su nombre, edad, sala correcta en cabecera y ficha, fecha de nacimiento formateada, ingreso del mes actual, alergias y notas médicas en el aviso, y "Sin padres vinculados." | ✅ | `compare/profile-new-1440.json` y `screens/profile-new-desktop-1440.png`: "Benjamín Núñez", "4 años · Sala Lunas", ficha "Sala Lunas", "Fecha de nacimiento 12 mar 2022", "Ingreso dic 2026", aviso "Alergias y notas" con "Alergias: MANÍ, LACTOSA." y "Lleva inhalador en la mochila.", padres con "Sin padres vinculados." |
| 18 | Los 8 perfiles mock existentes se ven igual que antes y `/kids/desconocido` sigue respondiendo 404 | ✅ | Los 8 ids mock responden 200 con su nombre y "Sala Soles"; `screens/profile-mateo-desktop-1440.png` vs `.playwright-mcp/spec-02-kids/screens/profile-mateo-desktop-1440.png` idénticos; `/kids/desconocido` y `/kids/mateo-fernandez-2` sin `created=1` responden 404 HTTP |
| 19 | El feed sigue mostrando "8 niños" y Sala Soles, y `Brand`, `AuthBrandPanel` e `invitation` no cambian | ✅ | Feed en runtime: "Sala Soles" y "8 niños · martes 17 jun" (`screens/feed-desktop-1440.png`); `/login` y `/activate` muestran "Sala Soles" e invitación "Mateo · Sala Soles"; `git diff bb0d175..HEAD` no toca `Brand.tsx`, `AuthBrandPanel.tsx`, `InviteCard.tsx`, `invitation` ni `app/(app)/page.tsx` |
| 20 | Nombres de archivos, componentes, tipos y variables en inglés; el copy visible en español | ✅ | Revisión de archivos nuevos/modificados: `AddChildModal`, `ChildrenProvider`, `childFormat`, `buildChildId`, `normalizeAllergyTags`, `KidsDirectory`, `ChildProfileView`, etc.; el copy visible está en español |
| 21 | `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan | ✅ | Lint exit 0 (4 warnings preexistentes en `.github/`, ajenos a la app; `npx eslint app components` sin salida), `npx tsc --noEmit` exit 0 y `npm run build` exit 0 (`/kids` y `/kids/[id]` compiladas) |
| 22 | Nada de `references/` se importa desde `app/` ni se modifica | ✅ | `git grep "references/" -- app components data` sin coincidencias; `git status` sin cambios en `references/` |

**Arreglos aplicados (re-verificados):**

- `components/kids/AddChildModal.tsx`: en los tres campos obligatorios el borde rojo de error se perdía con el campo enfocado porque `focus:border-[#F2A78E]` pisaba a `border-accent`. Ahora las clases de foco se eligen según el estado (`invalidInputClassName` con `border-accent focus:border-accent` vs `validFocusClassName`). Re-verificado con Playwright: nombre, fecha y sala inválidos muestran `rgb(217, 88, 60)` aunque estén enfocados y el foco normal mantiene `rgb(242, 167, 142)`; `npm run lint`, `npx tsc --noEmit` y `npm run build` con exit 0.

**Observaciones (fuera de los criterios, sin cambios):**

- **Desviaciones intencionales del mockup (definidas por la spec):** el formulario arranca vacío (el mockup muestra "Soles" en SALA), el select usa placeholder "Elegí una sala", la fecha es `<input type="date">` con `max` igual a hoy (el mockup usa placeholder `dd/mm/aaaa`), las alergias viven en un contenedor de chips, el primer campo recibe foco inicial con borde `#F2A78E` y el modal se muestra como overlay sobre `/kids` en lugar de una página aislada.
- **Next.js 16:** `export const instant = false` y `notFound()` en el Server Component de `/kids/[id]` coinciden con la documentación de Next 16 consultada en Context7; el 404 HTTP es real (`/kids/desconocido` → 404) y el alta de la sesión abre con `?created=1`.
- **Lint:** 4 warnings preexistentes en `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs` (archivo ajeno a la app, ignorado por git). `npx eslint app components` pasa sin salida.
- **Artefactos:** `.playwright-mcp/spec-04-agregar-nino-modal/` con `screens/`, `mockup/`, `compare/`, `snapshots/` y `console/`. Una captura tomada antes de terminar la hidratación hizo que Playwright inyectara `caret-color: transparent` y React registrara un aviso de hidratación en dev; las cargas limpias con espera (`console/kids-desktop-1440-console.txt` y `console/kids-mobile-390-console.txt`) muestran 0 errores y 0 warnings.
- **Fuera de alcance:** sin persistencia (se pierde al recargar), sin edición, vínculo de padres, ruta `/kids/nuevo`, niños mock en Lunas/Estrellas ni actualización en vivo del contador del feed.

## Decisiones tomadas y descartadas

- **Sí:** modal sobre `/kids` en lugar de una ruta dedicada. Pedido explícito y el mockup es una tarjeta de formulario.
- **Sí:** tres salas mock Soles/Lunas/Estrellas, con Soles conservando los 8 niños y Lunas/Estrellas vacías. Mantiene los contadores del feed y la invitación sin inventar datos.
- **Sí:** store cliente compartido entre lista y perfil. El alta en memoria no debe terminar en un 404 al abrir el perfil.
- **Sí:** sin persistencia. No hay backend ni pedido de almacenamiento; se documenta que se pierde al recargar.
- **Sí:** fecha con `type="date"` y sala sin preseleccionar. Evita fechas mal formadas y obliga a elegir una sala.
- **Sí:** alergias como chips separadas por coma o `Enter`. El mockup las llama "etiquetas".
- **Sí:** notas médicas en `medicalNotes`, visibles en el aviso del perfil. Coherente con "Alergias y notas".
- **Sí:** errores inline al enviar con Guardar siempre habilitado. Más informativo que un botón deshabilitado.
- **Sí:** limpiar la búsqueda al guardar. Garantiza que el alta recién creada quede visible.
- **Sí:** marcador `?created=1` en los enlaces a perfiles de niños creados en la sesión. Como `notFound()` solo está soportado en Server Components (Next 16), el server necesita distinguir un perfil nuevo de un id inválido para mantener el 404 HTTP real sin agregar persistencia ni estado de servidor. Decisión confirmada durante la implementación.
- **No:** ruta `/kids/nuevo`. El mockup es un modal.
- **No:** niños mock en Lunas o Estrellas. Mantiene el conteo de 8 en Soles y el foco en el alta.
- **No:** localStorage, IndexedDB o base de datos. Fuera de alcance y se reinicia por diseño.
- **No:** validaciones adicionales ni nombres duplicados. Solo los obligatorios pedidos.
- **No:** actualizar el contador del feed en vivo. El feed sigue con datos mock.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `cacheComponents`/PPR y `notFound()` en `/kids/[id]` | El `notFound()` queda en el Server Component (documentación: solo Server Components, Server Functions y Route Handlers); se mantiene `export const instant = false` y el marcador `?created=1`; verificar 404 real y perfil nuevo en sesión. |
| El store en `(app)/layout.tsx` se reinicia al recargar | Es el comportamiento acordado; documentarlo en la spec y mostrar en la verificación que persiste entre navegaciones cliente. |
| Fechas `YYYY-MM-DD` interpretadas en UTC | Parsear como fecha local para edad, `max` y etiquetas; probar con fechas cerca de fin de mes/año. |
| Doble fuente de contadores entre `rooms[].children` y el store | Derivar los contadores de `/kids` siempre del store; `rooms[].children` solo para el feed y los datos mock. |
| Slugs con acentos o ñ (`Benjamín`, `Sofía`) | Normalizar con `normalize("NFD")`, quitar diacríticos y usar fallback si queda vacío. |
| Modal con contenido alto en mobile | `max-h` con scroll interno y bloqueo de scroll del fondo sin romper el scroll de `main` en desktop. |

## Lo que NO está en esta spec

- Persistencia real de los niños creados.
- Editar niño, vincular padre, resumen del día.
- Ruta dedicada de alta ni pantallas de confirmación.
- Niños mock adicionales en Lunas o Estrellas.
- Cambios en el feed o en los contadores globales fuera de `/kids`.
- Validaciones o filtros adicionales.

Cada una de esas cosas, si llega, va en su propia spec.

## Evidencia visual

![Modal Agregar niño desktop 1440](assets/04-agregar-nino-modal/modal-open-desktop-1440.png)
![Modal Agregar niño mobile 390](assets/04-agregar-nino-modal/modal-open-mobile-390.png)
