# SPEC 04 — Agregar niño: modal en /kids

> **Estado:** Aprobado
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

- [ ] `/kids` renderiza la lista agrupada en Soles, Lunas y Estrellas sin errores en consola, con Soles en 8 niños y las otras dos en 0.
- [ ] El botón "Agregar niño" abre el modal y Cancelar, `Esc` y click en backdrop lo cierran.
- [ ] El modal abre con foco en el primer campo, atrapa el foco, bloquea el scroll de fondo y devuelve el foco al botón al cerrar.
- [ ] El modal coincide con `agregar-nino.dc.html` en textos, estructura, colores, radios, bordes, sombras y tipografías (comparación visual y computada a 1440px).
- [ ] A 390px el modal cabe sin overflow horizontal y FECHA DE NACIMIENTO y SALA se apilan en una columna.
- [ ] El formulario arranca vacío, con la sala en placeholder "Elegí una sala", sin chips y con los placeholders del mockup.
- [ ] Guardar con los obligatorios vacíos muestra errores inline bajo NOMBRE COMPLETO, FECHA DE NACIMIENTO y SALA, enfoca el primer error y no agrega ningún niño.
- [ ] Una fecha de nacimiento futura se rechaza con mensaje; una fecha válida pasada se acepta.
- [ ] Alergias y notas médicas pueden quedar vacías y el alta se guarda igual.
- [ ] Las alergias se agregan con coma o `Enter`, se muestran como chips removibles, ignoran vacías y duplicadas, y al guardar quedan en mayúsculas.
- [ ] Los errores desaparecen al corregir el campo correspondiente y Guardar vuelve a validar todo.
- [ ] Con datos válidos, el modal se cierra, el formulario se resetea, la búsqueda se limpia y el niño aparece en la tarjeta de su sala con inicial, edad, "sin padres vinculados" y badge de alergia o VINCULAR según corresponda.
- [ ] El contador de la sala elegida se incrementa y la tarjeta muestra "sin padres vinculados" cuando no tiene padres.
- [ ] El buscador filtra por nombre en las tres salas, oculta las salas sin coincidencias y muestra "No encontramos niños con ese nombre." cuando no hay resultados.
- [ ] La sala vacía muestra "No hay niños en esta sala."
- [ ] El niño creado persiste al navegar a su perfil y volver a `/kids`, y desaparece al recargar la página (sin persistencia).
- [ ] El perfil del niño nuevo muestra su nombre, edad, sala correcta en cabecera y ficha, fecha de nacimiento formateada, ingreso del mes actual, alergias y notas médicas en el aviso, y "Sin padres vinculados.".
- [ ] Los 8 perfiles mock existentes se ven igual que antes y `/kids/desconocido` sigue respondiendo 404.
- [ ] El feed sigue mostrando "8 niños" y Sala Soles, y `Brand`, `AuthBrandPanel` e `invitation` no cambian.
- [ ] Nombres de archivos, componentes, tipos y variables en inglés; el copy visible en español.
- [ ] `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan.
- [ ] Nada de `references/` se importa desde `app/` ni se modifica.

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
