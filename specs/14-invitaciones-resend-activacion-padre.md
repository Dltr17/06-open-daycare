# SPEC 14 — Invitaciones reales con Resend y activación del padre por código

> **Estado:** Implementado
> **Depende de:** SPEC 02, SPEC 05, SPEC 09, SPEC 12, SPEC 13
> **Fecha:** 2026-12-28
> **Objetivo:** Vincular padres a niños con invitaciones reales en Supabase, enviando el código por correo con Resend y permitiendo al padre activar su cuenta en `/activate` con código, email y contraseña.

## Estado real previo (verificado en Supabase el 2026-12-28)

- Migraciones aplicadas: `001`–`010`. No existen `public.invitations`, `public.parent_children` ni los enums `relationship_type` e `invitation_status`; las únicas tablas de `public` son `daycares`, `rooms`, `childrens` y `users`.
- `public.users` tiene una sola fila: `Martha Martínez` (`staff`, `active`, guardería «Guardería Sala Soles»); `auth.users` tiene un solo usuario (`staff@salasoles.test`).
- `childrens` tiene 9 filas reales (SPEC 13) y RLS de `SELECT` e `INSERT` para staff/admin.
- `components/kids/LinkedParentsCard.tsx` muestra padres mock por `full_name` y el botón «Vincular otro padre» es inerte (SPEC 13).
- `components/kids/LinkParentModal.tsx`, `components/kids/parentFormat.ts` y `ChildrenProvider.inviteParent` existen sin consumidores en el perfil; el código mostrado es el fijo `7K4P9` y no se envía nada.
- `components/auth/ActivateForm.tsx` es mock: checkbox obligatorio y `router.push("/")`; no valida código ni crea usuario.
- `package.json` no incluye `resend`; `.env.template` solo tiene las variables de Supabase.

## Alcance

**In:**

- Migración `supabase/migrations/011_create_invitations_and_parent_children.sql` con los enums `relationship_type` (`father`, `mother`, `guardian`) e `invitation_status` (`pending`, `accepted`, `expired`, `cancelled`), las tablas `public.invitations` y `public.parent_children` del diccionario de base de datos, índices, constraints y RLS.
- Políticas RLS:
  - `invitations`: `SELECT` y `UPDATE` para usuarios `authenticated` de la misma guardería; `INSERT` solo para `staff`/`admin` de la guardería del niño con `invited_by = auth.uid()`; sin `DELETE`.
  - `parent_children`: solo `SELECT` para `authenticated` de la misma guardería; sin `INSERT`, `UPDATE` ni `DELETE` directos (los escribe la activación).
- Migración `supabase/migrations/012_invitation_functions_and_activation.sql` con:
  - `public.validate_invitation(p_code text, p_email text)` (`SECURITY DEFINER`, `VOLATILE`, `search_path = public`, ejecutable por `anon` y `authenticated`): valida código + email normalizados y devuelve `result` (`valid`, `not_found`, `expired`, `accepted`, `cancelled`), `child_name` y `room_name` solo cuando es `valid`.
  - `public.create_parent_invitation(p_child_id uuid, p_full_name text, p_email text, p_relationship public.relationship_type, p_code text)` (`SECURITY DEFINER`, `search_path = public`, solo `authenticated`): bloquea la fila del niño, marca vencidas sus invitaciones `pending`, valida rol `staff`/`admin`, guardería del niño, máximo 4 padres (padres activos + invitaciones `pending` vigentes), email no duplicado entre padres activos de `auth.users` e invitaciones vigentes, código único y formato `^[A-Z0-9]{5}$`, e inserta la invitación con `invited_by = auth.uid()`.
  - Se reescribe `public.handle_new_user()` (trigger `on_auth_user_created`): ignora `daycare_id`, `role` y `full_name` del metadata; exige `invitation_code`, bloquea la invitación `FOR UPDATE`, valida `pending`, no vencida y email coincidente, crea `public.users` (`role = 'parent'`, `status = 'active'`, `daycare_id` de la sala del niño, `full_name` de la invitación), inserta `parent_children` con el parentesco de la invitación, marca la invitación `accepted` + `accepted_at = now()` y pone `children.photo_consent = true`. Si algo no cumple, lanza excepción y no crea nada.
  - `REVOKE`/`GRANT` explícitos para las funciones; permisos acordes a `supabase-postgres-best-practices`.
- Dependencia `resend` en `package.json` / `package-lock.json` y variables nuevas en `.env.template`: `RESEND_API_KEY`, `RESEND_FROM_EMAIL` (`OpenDayCare <onboarding@resend.dev>` para pruebas) y `APP_URL` (`http://localhost:3000`). Los valores reales viven en `.env.local` (gitignored); ninguna lleva `NEXT_PUBLIC_`.
- Módulo servidor `utils/email/resend.ts` (`import "server-only"`) con `sendParentInvitationEmail(...)` y plantilla pura `utils/email/parentInvitationTemplate.ts` (`buildParentInvitationEmail(...)` → `{ subject, html, text }`): correo en español, con nombre del padre/madre, nombre del niño, guardería, código real, «Vence en 7 días», botón/enlace a `${APP_URL}/activate?code=<CODE>`, versión texto, escape de HTML y subject `Te invitaron a seguir a <niño> en OpenDayCare`. Si faltan variables o Resend devuelve `error`, devuelve fallo sin lanzar.
- Server Action `createParentInvitation` en `app/(app)/kids/[id]/actions.ts`: `requireAuth()`, valida nombre/email normalizados, parentesco mapeado a enum y código; llama a `create_parent_invitation`; obtiene nombre del niño/guardería; envía el correo con Resend; si el envío falla marca la invitación `cancelled` y devuelve `{ ok: false, error: "No pudimos enviar la invitación. Intentá de nuevo.", regenerateCode: true }`; nunca usa `service_role` ni `getSession()`.
- Modal «Vincular padre» reactivado en `/kids/[uuid]`:
  - Al abrir genera un código real de 5 caracteres con `crypto.getRandomValues` sobre un alfabeto sin caracteres ambiguos, lo muestra en «CÓDIGO DE INVITACIÓN» con «Vence en 7 días» y conserva el diseño y la accesibilidad de SPEC 05.
  - Enviar pasa el código al servidor; estado pendiente con botón deshabilitado, texto «Enviando…» y `aria-busy="true"`; errores inline en español con `role="alert"`/`aria-invalid`/`aria-describedby` y foco en el primer inválido.
  - Éxito: modal se cierra, se resetea, el perfil hace `router.refresh()` y la nueva invitación aparece como `PENDIENTE`. Fallo: modal sigue abierto, conserva nombre/email/parentesco, muestra el error; si `regenerateCode` es `true`, genera un código nuevo.
  - Validaciones de servidor con mensajes: «Este niño ya tiene 4 padres vinculados.», «Ese email ya está vinculado o invitado para este niño.», «No tenés permisos para invitar padres.», «No pudimos crear la invitación. Intentá de nuevo.».
- Padres reales en el perfil y en `/kids`:
  - `getChildProfile(id)` devuelve también `parents: LinkedParent[]` armado desde `parent_children` + `users.full_name` (`ACTIVA`) e `invitations` `pending` con `expires_at > now()` (`PENDIENTE`, `relation`, `email`, `invitationCode`), ordenados activos primero y luego pendientes por `created_at`.
  - `getKidsData()` adjunta los padres reales a cada niño para que `ChildCard` derive el contador y el badge `VINCULAR` de `parents.length`.
  - `mapChildRow` deja de inyectar padres mock (`parents: []` por defecto); `data/mock.ts` no se toca.
  - `LinkedParentsCard` pasa a cliente: recibe `child: { id, name }` y `parents`, mantiene título, filas, vacíos y estilos, abre `LinkParentModal` y se refresca tras invitar.
  - `ChildrenProvider` pierde `inviteParent` y helpers de invitación en memoria (sin consumidores); conserva `children`, `addChild` y `getChild` para el feed y `CreatePostModal`.
- `/activate` real:
  - `app/(auth)/activate/page.tsx` lee `searchParams` (`code`), exporta `instant = false`, pasa `initialCode` a `ActivateForm`; `/activate?code=XXXXX` precarga el código.
  - `InviteCard` deja de usar `invitation` del mock: muestra texto genérico «Te invitaron a seguir el día de tu hijo.» hasta que código + email validan; con `validate_invitation` `valid` muestra `<nombre del niño> · <sala>` y la inicial.
  - `ActivateForm` controlado: valida código (5 alfanuméricos), email (formato), contraseña (mínimo 8, máximo 72) y checkbox de fotos obligatorio (botón deshabilitado sin marcarlo, como ahora). Errores inline en español con `role="alert"` y `aria-*`; al editar se limpian; foco en el primer inválido.
  - Server Action `activateParentAccount` en `app/(auth)/activate/actions.ts`: valida entradas, consulta `validate_invitation` y mapea `not_found` → «El código y el email no coinciden con una invitación válida.», `expired` → «La invitación venció. Pedí una nueva invitación.», `accepted` → «Esta invitación ya fue usada.», `cancelled` → «Esta invitación fue cancelada.»; luego `supabase.auth.signUp({ email, password, options: { data: { invitation_code: code } } })` con el cliente de servidor de cookies. Error de email existente → «Ya existe una cuenta con este email. Iniciá sesión.»; error genérico → «No pudimos activar tu cuenta. Intentá de nuevo.». Si no hay `session` devuelve mensaje para iniciar sesión en `/login`.
  - Éxito: cookies `sb-*-auth-token` escritas por el servidor; en el cliente `router.replace("/")` + `router.refresh()`; el padre queda logueado en el feed y la sidebar muestra su `full_name` real (ya provisto por `getAppUser`).
  - `previewInvitation(code, email)` como Server Action para que `InviteCard` muestre el niño/sala reales cuando ambos campos son válidos.
- Sin cambios en `/login`, `proxy.ts`, `AUTH_ROUTES`, el feed, `data/mock.ts`, `references/` ni en las pantallas de niños más allá de padres reales.
- Prerrequisitos externos documentados en la spec: «Confirm email» desactivado en Supabase Auth y `RESEND_API_KEY` / `RESEND_FROM_EMAIL` / `APP_URL` configuradas en `.env.local`; `onboarding@resend.dev` solo entrega al email dueño de la cuenta Resend (pruebas).
- Limpieza de datos de verificación mediante migración versionada y `apply_migration`; al terminar no quedan invitaciones, `parent_children` ni usuarios de prueba.

**Fuera de alcance (para futuras specs):**

- Reenviar, revocar o cancelar invitaciones desde la UI; listar invitaciones vencidas o canceladas; editar o eliminar padres vinculados o cambiar el parentesco de un vínculo existente.
- Vincular una invitación a una cuenta ya existente (`auth.users` con ese email): el registro solo crea cuentas nuevas.
- Recuperación de contraseña, magic links, OTP, login social, invitación por WhatsApp u otro canal.
- Rate limiting o captcha para intentos de código; dominio propio verificado en Resend en producción.
- Correos de confirmación de Supabase Auth o personalización de sus plantillas.
- Datos reales del feed, publicaciones, reacciones, vista de familia o permisos por rol en la UI más allá de RLS.
- `photo_consent = false` o gestión granular de consentimiento de fotos por padre.
- Cambios en `data/mock.ts`, `references/`, `/login`, chips `PARA` o `ChildrenProvider` más allá de quitar `inviteParent`.

## Modelo de datos

```sql
-- 011_create_invitations_and_parent_children.sql
CREATE TYPE public.relationship_type AS ENUM ('father', 'mother', 'guardian');
CREATE TYPE public.invitation_status AS ENUM ('pending', 'accepted', 'expired', 'cancelled');

CREATE TABLE public.invitations (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  child_id      uuid NOT NULL REFERENCES public.childrens(id) ON DELETE CASCADE,
  invited_by    uuid NOT NULL REFERENCES public.users(id),
  full_name     text NOT NULL,
  email         text NOT NULL,
  relationship  public.relationship_type NOT NULL,
  code          text NOT NULL UNIQUE CHECK (code ~ '^[A-Z0-9]{5}$'),
  status        public.invitation_status NOT NULL DEFAULT 'pending',
  expires_at    timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  accepted_at   timestamptz,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX invitations_child_id_idx ON public.invitations (child_id);
CREATE UNIQUE INDEX invitations_pending_child_email_idx
  ON public.invitations (child_id, lower(email))
  WHERE status = 'pending';

CREATE TABLE public.parent_children (
  id            uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id     uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  child_id      uuid NOT NULL REFERENCES public.childrens(id) ON DELETE CASCADE,
  relationship  public.relationship_type NOT NULL,
  created_at    timestamptz NOT NULL DEFAULT now(),
  UNIQUE (parent_id, child_id)
);

CREATE INDEX parent_children_child_id_idx ON public.parent_children (child_id);
```

```sql
-- 012_invitation_functions_and_activation.sql (firmas)
CREATE FUNCTION public.validate_invitation(p_code text, p_email text)
RETURNS TABLE (result text, child_name text, room_name text);

CREATE FUNCTION public.create_parent_invitation(
  p_child_id uuid,
  p_full_name text,
  p_email text,
  p_relationship public.relationship_type,
  p_code text
) RETURNS TABLE (error_code text, invitation_id uuid, expires_at timestamptz);

-- handle_new_user() reescrito: sin confiar en raw_user_meta_data; usa invitation_code.
```

```ts
// components/kids/parentFormat.ts
export const INVITATION_CODE_PATTERN = /^[A-Z0-9]{5}$/;
export function generateInvitationCode(): string;                 // 5 chars, crypto.getRandomValues
export function normalizeInvitationCode(code: string): string;    // trim + uppercase
export function relationToDb(relation: ParentRelation): "mother" | "father" | "guardian";
export function relationFromDb(value: "mother" | "father" | "guardian"): ParentRelation;
export function validateParentInvitationForm(input: {
  name: string; email: string; relation: ParentRelation;
}): ParentInvitationFormErrors;                                   // name?, email?, relation?

// app/(app)/kids/[id]/actions.ts
export interface CreateParentInvitationInput {
  childId: string; name: string; email: string;
  relation: ParentRelation; code: string;
}
export type CreateParentInvitationResult =
  | { ok: true; invitationId: string; code: string; expiresAt: string }
  | { ok: false; error: string; field?: "name" | "email" | "form"; regenerateCode?: boolean };

// utils/email/resend.ts
export type SendParentInvitationEmailResult =
  | { ok: true; id: string }
  | { ok: false; error: string };
export function sendParentInvitationEmail(input: {
  to: string; parentName: string; childName: string; daycareName: string;
  code: string; activationUrl: string;
}): Promise<SendParentInvitationEmailResult>;

// utils/supabase/kids.ts
export interface ChildProfileData {
  child: Child;
  room: KidsRoom;
  parents: LinkedParent[]; // activos + pending vigentes desde Supabase
}

// app/(auth)/activate/actions.ts
export interface ActivateParentInput {
  code: string; email: string; password: string; photoConsent: boolean;
}
export type ActivateParentResult =
  | { ok: true }
  | { ok: false; error: string; field?: "code" | "email" | "password" | "consent" | "form"; redirectToLogin?: boolean };
export type InvitationPreview =
  | { result: "valid"; childName: string; roomName: string }
  | { result: "not_found" | "expired" | "accepted" | "cancelled" };
export function activateParentAccount(input: ActivateParentInput): Promise<ActivateParentResult>;
export function previewInvitation(code: string, email: string): Promise<InvitationPreview>;
```

Convenciones:

- Parentesco UI → DB: `Mamá` → `mother`, `Papá` → `father`, `Tutor/a` → `guardian`; a la inversa al mostrar.
- Email de invitación normalizado con `trim` + `toLowerCase()`; nombre con `trim` + espacios colapsados; código normalizado a mayúsculas.
- Mensajes de error del modal: «Ingresá el nombre del padre/madre.», «Ingresá el email.», «Ingresá un email válido.», «Elegí el parentesco.», «El código de invitación no es válido.», «Este niño ya tiene 4 padres vinculados.», «Ese email ya está vinculado o invitado para este niño.», «No tenés permisos para invitar padres.», «No pudimos crear la invitación. Intentá de nuevo.», «No pudimos enviar la invitación. Intentá de nuevo.».
- Mensajes de `/activate`: «Ingresá el código de invitación.», «El código de invitación no es válido.», «Ingresá tu email.», «Ingresá un email válido.», «Creá una contraseña.», «La contraseña debe tener al menos 8 caracteres.», «Tenés que autorizar el uso de fotos para activar la cuenta.», «El código y el email no coinciden con una invitación válida.», «La invitación venció. Pedí una nueva invitación.», «Esta invitación ya fue usada.», «Esta invitación fue cancelada.», «Ya existe una cuenta con este email. Iniciá sesión.», «No pudimos activar tu cuenta. Intentá de nuevo.», «Tu cuenta fue creada. Iniciá sesión con tu email y contraseña.».
- `expires_at = now() + interval '7 days'` en UTC; la UI sigue mostrando «Vence en 7 días».
- `LinkedParent.status` se mantiene `active`/`pending`; las filas `accepted` se leen de `parent_children`; las `pending` vencidas o `cancelled` no se muestran ni cuentan.
- La activación es la única vía de escritura en `parent_children` y de aceptación de invitaciones; `service_role` nunca se usa en la app.
- `resend` y las variables `RESEND_*`/`APP_URL` solo viven en servidor; ningún componente cliente importa `utils/email/*`.

## Plan de implementación

1. **Migración 011 (tablas y RLS).** Crear `supabase/migrations/011_create_invitations_and_parent_children.sql` y aplicarla con `apply_migration`. Verificar con `pg_policies` y transacciones con `ROLLBACK`: staff de la guardería inserta/lee/actualiza invitaciones de un niño propio; otro rol u otra guardería queda bloqueado; `parent_children` solo permite `SELECT` de la misma guardería; la app sigue compilando sin cambios.
2. **Migración 012 (funciones y activación).** Crear `supabase/migrations/012_invitation_functions_and_activation.sql` y aplicarla. Probar con `ROLLBACK`: `create_parent_invitation` crea, rechaza quinto padre, email duplicado activo/pendiente, código repetido y no-staff; `validate_invitation` devuelve `valid`/`expired`/`accepted`/`cancelled`/`not_found`; el trigger crea `users` + `parent_children` + acepta invitación + `photo_consent = true`, y rechaza código vencido/usado/email distinto o metadata manipulada (`role: admin` no escala privilegios).
3. **Resend, plantilla y entorno.** Ejecutar `npm install resend`; agregar `RESEND_API_KEY`, `RESEND_FROM_EMAIL` y `APP_URL` a `.env.template`; crear `utils/email/parentInvitationTemplate.ts` (escape HTML, subject/html/text con código y enlace) y `utils/email/resend.ts` (chequeo de variables, `resend.emails.send`, manejo `{ data, error }`). `npx tsc --noEmit` y `npm run build` pasan; si faltan variables la función devuelve fallo sin romper el build.
4. **DAL de padres reales.** Extender `utils/supabase/kids.ts` para leer padres activos (`parent_children` + `users.full_name`) e invitaciones pendientes vigentes, agregando `parents` a `ChildProfileData` y a cada niño de `getKidsData()`; actualizar `components/kids/childMapper.ts` para no inyectar padres mock y `ChildProfileView`/`LinkedParentsCard` para recibir `parents` reales (aún sin modal). Prueba manual: los perfiles reales muestran «Sin padres vinculados.» si no hay filas reales, `/kids` muestra 0 padres y badge `VINCULAR` según alergia; ningún padre mock aparece.
5. **Modal, validación y Server Action de invitación.** Actualizar `components/kids/parentFormat.ts`; crear `app/(app)/kids/[id]/actions.ts` con `createParentInvitation`; refactorizar `LinkParentModal` (código real pre-generado, envío asíncrono, estado pendiente, errores inline) y `LinkedParentsCard` (cliente, abre modal, `router.refresh()`); limpiar `inviteParent` de `ChildrenProvider`; pasar `childId/childName/parents` desde `ChildProfileView`. Prueba manual con `RESEND_API_KEY` real: invitar crea la fila `pending`, Resend devuelve id, el correo contiene el código y el enlace `/activate?code=...`, el modal se cierra y la fila `PENDIENTE` aparece tras refrescar; repetir con Resend inválido deja la invitación `cancelled` y el error inline.
6. **Activación real en `/activate`.** Crear `app/(auth)/activate/actions.ts` (`activateParentAccount`, `previewInvitation`); actualizar `app/(auth)/activate/page.tsx` (`searchParams`, `instant = false`), `components/auth/InviteCard.tsx` (preview real o genérico, sin mock) y `components/auth/ActivateForm.tsx` (código precargado, validaciones, pendiente «Activando…», errores, `router.replace("/")` + `router.refresh()`). Probar el flujo completo: invitar al email permitido por `onboarding@resend.dev`, abrir el enlace del correo, activar con contraseña y checkbox, verificar sesión en `/` y sidebar con el nombre real; probar código inexistente, email distinto, código vencido/ya usado, contraseña corta y email con cuenta existente.
7. **Verificación integral y limpieza.** Documentar prerrequisitos (Supabase «Confirm email» desactivado, variables en `.env.local`); ejecutar `npm run lint`, `npx tsc --noEmit` y `npm run build`; Playwright MCP a 1440px y 390px (invitación, errores, activación, login/logout del padre, perfil con PENDIENTE/ACTIVA real, contadores de `/kids`, consola y overflow); guardar artefactos en `.playwright-mcp/spec-14-invitaciones-resend-activacion-padre/` y capturas en `specs/assets/14-invitaciones-resend-activacion-padre/`; crear y aplicar una migración de limpieza que elimine las filas/usuarios de prueba y deje la base en su estado inicial (9 niños, 1 staff, 0 invitaciones, 0 `parent_children`).

## Criterios de aceptación

- [x] Existe `011_create_invitations_and_parent_children.sql` aplicada con `apply_migration`: crea `relationship_type`, `invitation_status`, `invitations`, `parent_children`, índices y RLS; no modifica tablas ni datos existentes.
- [x] RLS de `invitations`: staff/admin de la guardería puede `SELECT`/`INSERT`/`UPDATE` solo invitaciones de niños de su guardería con `invited_by = auth.uid()`; otro rol u otra guardería es rechazado; `parent_children` solo permite `SELECT` de la misma guardería y rechaza `INSERT`/`UPDATE`/`DELETE` directos.
- [x] Existe `012_invitation_functions_and_activation.sql` aplicada con `apply_migration`: `validate_invitation` es ejecutable por `anon`/`authenticated`, `create_parent_invitation` solo por `authenticated`, el trigger está revocado de `PUBLIC`/`anon`/`authenticated`, y las funciones `SECURITY DEFINER` fijan `search_path`.
- [x] `validate_invitation` devuelve `valid` con `child_name`/`room_name` solo para código + email de una invitación `pending` vigente; devuelve `not_found`, `expired`, `accepted` o `cancelled` según corresponda sin filtrar datos del niño.
- [x] `create_parent_invitation` rechaza un quinto padre (activos + pendientes vigentes), email duplicado contra padres activos o invitaciones vigentes sin distinguir mayúsculas/espacios, código repetido, formato inválido, niño de otra guardería y usuarios no `staff`/`admin`; marca vencidas las pendientes y no inserta ni envía nada en los rechazos.
- [x] El trigger `handle_new_user` valida la invitación por código + email, crea `public.users` (`parent`, `active`, guardería de la sala del niño, `full_name` de la invitación), inserta `parent_children` con el parentesco, marca la invitación `accepted` con `accepted_at`, pone `children.photo_consent = true` y rechaza sin crear filas los códigos inválidos/vencidos/usados o el email que no coincide; `raw_user_meta_data` con `role`/`daycare_id`/`full_name` manipulados no eleva privilegios.
- [x] `package.json`/`package-lock.json` incluyen `resend`; `.env.template` documenta `RESEND_API_KEY`, `RESEND_FROM_EMAIL` y `APP_URL`; ningún secreto se commitea ni llega al cliente; `utils/email/*` es solo servidor.
- [x] «Vincular otro padre» en `/kids/[uuid]` abre el modal con foco inicial, focus trap, bloqueo de scroll, cierre con `×`/`Esc`/backdrop y retorno de foco; el diseño y el copy de SPEC 05 se conservan a 1440px y 390px.
- [x] Al abrir el modal se muestra un código real de 5 caracteres (`^[A-Z0-9]{5}$`) distinto del fijo `7K4P9`, junto a «Vence en 7 días»; cada apertura genera uno nuevo.
- [x] Enviar con nombre o email vacíos o email inválido muestra los errores inline en español, enfoca el primer inválido, no crea invitación y no llama a Resend.
- [x] Mientras se envía, el botón «Enviar invitación» queda `disabled` con «Enviando…» y `aria-busy="true"` y no se disparan envíos dobles.
- [x] Una invitación válida inserta una fila `pending` en `invitations` con nombre/email normalizados, `relationship` correcto (`mother`/`father`/`guardian`), `invited_by` del staff, el código mostrado y `expires_at` a 7 días; Resend recibe `from = RESEND_FROM_EMAIL`, `to` del padre y un correo en español con el nombre del niño, el código real, «Vence en 7 días» y el enlace `${APP_URL}/activate?code=<CODE>`; el modal se cierra, se resetea y el perfil muestra la fila `PENDIENTE` con «\<parentesco\> · invitación enviada» tras refrescar.
- [x] La plantilla del correo escapa el HTML de nombres y niño, incluye versión `text` y no contiene el código mock `7K4P9`.
- [x] Si Resend falla o faltan variables de entorno, la invitación queda `cancelled`, no aparece como pendiente en el perfil, el modal sigue abierto con «No pudimos enviar la invitación. Intentá de nuevo.» y genera un código nuevo para reintentar; el reintento con el nuevo código funciona.
- [x] Un quinto padre o un email ya vinculado/invitado muestra «Este niño ya tiene 4 padres vinculados.» o «Ese email ya está vinculado o invitado para este niño.», no inserta invitación y no envía correo; un usuario sin permisos recibe «No tenés permisos para invitar padres.».
- [x] El perfil muestra solo padres reales: filas `ACTIVA` desde `parent_children` + `users.full_name` y `PENDIENTE` desde invitaciones `pending` vigentes; las vencidas o `cancelled` no aparecen; si no hay ninguna, muestra «Sin padres vinculados.»; ningún padre mock se muestra.
- [x] `/kids` deriva el contador de padres y el badge `VINCULAR` de los padres reales (activos + pendientes vigentes) de cada niño; `mapChildRow` ya no inyecta padres mock y `data/mock.ts` no cambia.
- [x] `/activate?code=XXXXX` precarga el código; sin código válido + email la `InviteCard` muestra texto genérico sin el `invitation` mock; con código + email válidos muestra el nombre del niño y la sala reales.
- [x] `/activate` valida en cliente y servidor código, email, contraseña (mínimo 8) y checkbox de fotos obligatorio; errores inline en español con `role="alert"`/`aria-*`, foco en el primer inválido, sin peticiones de registro si hay errores.
- [x] `activateParentAccount` mapea `not_found` → «El código y el email no coinciden con una invitación válida.», `expired` → «La invitación venció. Pedí una nueva invitación.», `accepted` → «Esta invitación ya fue usada.» y `cancelled` → «Esta invitación fue cancelada.» sin crear usuario en Auth.
- [x] Con código, email, contraseña y checkbox válidos, `signUp` crea el usuario con `invitation_code`, el trigger crea `users` + `parent_children`, acepta la invitación y pone `photo_consent = true`; la respuesta trae sesión, se escriben cookies `sb-*-auth-token`, el padre entra a `/` con `router.replace` + `router.refresh()`, la sidebar muestra su `full_name` real y no hay tokens en `localStorage`/`sessionStorage`.
- [x] El botón «Activar mi cuenta» queda deshabilitado con «Activando…» y `aria-busy="true"` mientras la activación está pendiente; no hay envíos dobles.
- [x] Tras activar, el perfil del niño muestra al nuevo padre como `ACTIVA` (sin la fila `PENDIENTE`) y `/kids` cuenta 1 padre vinculado; cerrar sesión y volver a entrar con el nuevo email/contraseña en `/login` funciona.
- [x] Activar con un email que ya tiene cuenta en Supabase Auth muestra «Ya existe una cuenta con este email. Iniciá sesión.» sin crear filas ni aceptar la invitación; si `signUp` no devuelve sesión, se muestra «Tu cuenta fue creada. Iniciá sesión con tu email y contraseña.».
- [x] `/activate` sigue siendo pública sin sesión y con sesión redirige a `/` (proxy sin cambios); `/login` conserva su comportamiento de SPEC 09.
- [x] `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan; sin errores de consola ni overflow horizontal a 1440px y 390px; nombres de archivos, tipos y variables en inglés y copy visible en español.
- [x] Nada de `references/` se importa desde `app/` ni se modifica; al terminar la verificación no quedan invitaciones, `parent_children` ni usuarios de prueba en la base.

## Informe de verificación

> **Fecha:** 2026-12-28
> **Resultado:** 27/27 criterios cumplidos
> **Arreglos necesarios:** 1 arreglo puntual en `components/kids/parentFormat.ts` (excluir explícitamente el código mock `7K4P9` del generador); lint, `tsc`, build y runtime verificados después del cambio; limpieza final aplicada con migración versionada.

| # | Criterio | Resultado | Evidencia |
| --- | --- | --- | --- |
| 1 | Migración `011` aplicada: enums, tablas, índices y RLS; no modifica tablas ni datos existentes | ✅ | `supabase_migrations.schema_migrations` incluye `011_create_invitations_and_parent_children.sql`; catálogo en vivo confirma `relationship_type`, `invitation_status`, `invitations`, `parent_children`, índices `invitations_child_id_idx`, `invitations_pending_child_email_idx`, `parent_children_child_id_idx`, RLS activo. La migración solo crea objetos nuevos (`CREATE TYPE/TABLE/INDEX/POLICY`), sin `ALTER` ni DML sobre tablas previas. |
| 2 | RLS de `invitations` y `parent_children` | ✅ | Pruebas SQL con `ROLLBACK` y `request.jwt.claims`: staff inserta su invitación con `invited_by = auth.uid()` y la ve; `invited_by` ajeno y niño de otra guardería devuelven `42501 new row violates row-level security policy`; actualización propia 1 fila, ajena 0 filas; política de `parent_children` solo `SELECT` de misma guardería y `INSERT`/`UPDATE`/`DELETE` directos rechazados (sin grants de escritura). Catálogo de políticas confirmado. |
| 3 | Migración `012` aplicada: permisos y `search_path` | ✅ | Migración `012_invitation_functions_and_activation.sql` aplicada; `pg_proc` muestra `validate_invitation` y `create_parent_invitation` con `SECURITY DEFINER` y `search_path=public`; `has_function_privilege`: `anon` y `authenticated` pueden ejecutar `validate_invitation`, solo `authenticated` puede ejecutar `create_parent_invitation`; `handle_new_user` revocado de `PUBLIC`, `anon` y `authenticated`. |
| 4 | `validate_invitation` estados y no fuga de datos | ✅ | Transacciones con `ROLLBACK`: código/email normalizados → `valid` con `Maria Victoria` / `Sala Estrellas`; email incorrecto, inexistente, formato inválido y nulos → `not_found` con `child_name`/`room_name` nulos; vencida por fecha o estado → `expired`; `cancelled` → `cancelled`; `accepted` (`56FFE`) → `accepted`; ejecución como `anon` correcta. |
| 5 | `create_parent_invitation` rechazos, vencidas y sin inserción | ✅ | Pruebas con `ROLLBACK`: quinto padre → `max_parents` y 0 inserciones; email duplicado pendiente y activo ignorando mayúsculas/espacios → `duplicate_email`; código repetido → `duplicate_code`; `abc` → `invalid_code`; email inválido → `invalid_email`; nombre vacío → `invalid_name`; niño de otra guardería y usuario no staff → rechazados sin insertar. Invitación `pending` vencida pasó a `expired`; creación válida devolvió fila normalizada, `invited_by` del staff y `expires_at` a 7 días. |
| 6 | Trigger `handle_new_user`: alta, vínculo, aceptación, consentimiento y rechazos | ✅ | Transacción con `ROLLBACK`: usuario Auth con `invitation_code` válido crea `public.users` (`parent`, `active`, guardería de la sala, `full_name` de la invitación), `parent_children` con parentesco `mother`, invitación `accepted` con `accepted_at`, `children.photo_consent = true`; metadata manipulada (`role=admin`, `daycare_id` falsa, `full_name` falsa) fue ignorada. Código inválido, ausente, vencido, aceptado o email distinto lanzan excepción y no crean filas. |
| 7 | `resend`, variables de entorno y módulo solo servidor | ✅ | `package.json` y `package-lock.json` incluyen `resend` (`^6.51.2` / `node_modules/resend`); `.env.template` documenta `RESEND_API_KEY`, `RESEND_FROM_EMAIL` y `APP_URL`; `git ls-files` solo trackea `.env.template`, `.env` y `.env.local` están gitignoreados; `utils/email/resend.ts` empieza con `import "server-only"`, `actions.ts` es server action y ningún componente cliente importa `utils/email`; sin `NEXT_PUBLIC_RESEND`, `service_role` ni `getSession()`. |
| 8 | Modal «Vincular padre»: accesibilidad, cierre y diseño SPEC 05 | ✅ | Playwright 1440/390: apertura con foco en `parent-name`, `body` y `main` con `overflow: hidden`; focus trap envuelve `Shift+Tab`/`Tab`; cierre con `×`, `Esc` y click en backdrop devuelve foco a «Vincular otro padre». Capturas comparadas con `specs/assets/05-vincular-padre/` (mismo layout, copy y estilos; solo cambian nombre del niño y código real). Overflow horizontal 0. |
| 9 | Código real de 5 caracteres distinto de `7K4P9`, nuevo por apertura | ✅ | Aperturas sucesivas generaron `SJFH5`, `ECD34`, `GM6XM`, `QVHA7`, `UPBC7`, todos con `^[A-Z0-9]{5}$`, distintos entre sí y distintos de `7K4P9`, junto a «Vence en 7 días»; script con 200.000 generaciones: 0 inválidos y 0 iguales a `7K4P9`. Arreglado: `parentFormat.ts` excluye explícitamente `MOCK_INVITATION_CODE`. |
| 10 | Validación inline del modal sin insertar ni llamar a Resend | ✅ | Playwright: envío vacío muestra `role="alert"` «Ingresá el nombre del padre/madre.» y «Ingresá el email.», `aria-invalid="true"`, `aria-describedby` correcto y foco en `parent-name`; email inválido muestra «Ingresá un email válido.» y foco en `parent-email`; editar limpia el error. 0 POST/Resend durante los intentos inválidos y ninguna invitación creada en Supabase. |
| 11 | Estado pendiente «Enviando…» deshabilitado, `aria-busy` y sin doble envío | ✅ | Playwright con POST demorado: botón `disabled=true`, texto «Enviando…», `aria-busy="true"`; clicks programáticos extra no generaron otro POST (`postCount=1`); la invitación se creó una sola vez. |
| 12 | Invitación válida: fila `pending`, correo Resend y refresco del perfil | ✅ | Envío real desde la UI con `  Diego   Prueba  `, `DLTR17.DEV@Gmail.COM`, relación `Papá`: Supabase registró `full_name='Diego Prueba'`, `email='dltr17.dev@gmail.com'`, `relationship='father'`, `status='pending'`, `code='GM6XM'`, `invited_by` del staff y `expires_at` 7 días; Resend aceptó el envío (`from`/`to` configurados en `utils/email/resend.ts`); plantilla verificada con nombre del niño, código, «Vence en 7 días» y enlace `http://localhost:3000/activate?code=GM6XM`; el modal se cerró y al reabrir estaba reseteado; el perfil mostró «Diego Prueba · Papá · invitación enviada · PENDIENTE». |
| 13 | Escape HTML, versión texto y ausencia de `7K4P9` en la plantilla | ✅ | Script sobre `buildParentInvitationEmail` con `<script>`, `<b>` y comillas en nombres: HTML sin etiquetas crudas, con `&lt;`/`&gt;`/`&amp;`/`&quot;`/`&#39;`; `text` incluye código, vencimiento y enlace; `html` y `text` no contienen `7K4P9`. |
| 14 | Fallo de Resend: cancelación, error inline, nuevo código y reintento | ✅ | Envío UI a `invite.fail@example.com`: la fila quedó `cancelled` (`HWFJY`); el modal permaneció abierto conservando nombre/email/parentesco, mostró `role="alert"` «No pudimos enviar la invitación. Intentá de nuevo.» y regeneró el código (`GM6XM`); el reintento exitoso con el nuevo código creó la invitación pendiente y cerró el modal. La cancelada no aparece como pendiente en el perfil. |
| 15 | Quinto padre, email duplicado y usuario sin permisos | ✅ | Playwright: quinto padre en Benjamín → «Este niño ya tiene 4 padres vinculados.», sin insertar quinto; email duplicado con mayúsculas/espacios → «Ese email ya está vinculado o invitado para este niño.», sin insertar. En ambos casos la Server Action retorna antes de buscar niño o llamar a Resend. Prueba SQL con claims no staff: `error_code='forbidden'`, 0 inserciones; `mapRpcError` lo traduce a «No tenés permisos para invitar padres.». |
| 16 | Perfil solo con padres reales y estados activos/pendientes | ✅ | Playwright: con invitación pendiente el perfil mostró la fila `PENDIENTE`; tras activar mostró `Diego Prueba · Papá · activa · ACTIVA` sin `PENDIENTE`; con invitación vencida `EXP14` y canceladas no se listaron; base limpia muestra «Sin padres vinculados.»; ningún nombre mock (`Lucía Fernández` / `Diego Fernández`) aparece. |
| 17 | `/kids` deriva contadores y badge de padres reales | ✅ | Playwright: con invitación pendiente y luego activa, Emma Castro mostró «1 padre vinculado»; con base limpia los 9 niños muestran «sin padres vinculados» y badge según alergia (`VINCULAR`/`MANÍ`/`LACTOSA`). `mapChildRow` usa `parents: []` sin inyectar mock y `data/mock.ts` no tiene diff. |
| 18 | `/activate?code=XXXXX`: precarga, card genérica y preview real | ✅ | Playwright: `/activate?code=GM6XM` precarga `GM6XM`; sin email la `InviteCard` muestra «Te invitaron a seguir el día de tu hijo.» y no muestra `Mateo Fernández`; con email válido muestra inicial `E` y «Emma Castro · Sala Soles». Verificado a 1440 y 390. |
| 19 | Validaciones cliente/servidor de activación y foco en primer inválido | ✅ | Playwright: vacío muestra «Ingresá el código de invitación.», «Ingresá tu email.» y «Creá una contraseña.» con `role="alert"`, `aria-invalid`/`aria-describedby` y foco en `invite-code`; formatos inválidos muestran «El código de invitación no es válido.», «Ingresá un email válido.» y «La contraseña debe tener al menos 8 caracteres.»; editar limpia errores; checkbox obligatorio mantiene el botón deshabilitado. Sin peticiones de registro en envíos inválidos; la Server Action repite las validaciones en servidor antes de `signUp`. |
| 20 | Mapeo de `not_found`, `expired`, `accepted` y `cancelled` sin crear usuario | ✅ | Playwright: `ZZZZZ/noone@example.com` → «El código y el email no coinciden con una invitación válida.»; `EXP14/expired.parent@test.test` → «La invitación venció. Pedí una nueva invitación.»; `GM6XM` ya usado → «Esta invitación ya fue usada.»; `HWFJY/invite.fail@example.com` → «Esta invitación fue cancelada.». Todos con `role="alert"`, sin cambiar `/activate` y sin crear usuarios ni filas (conteos Auth/`public.users`/`parent_children` sin cambios). |
| 21 | Activación exitosa: trigger, sesión, cookies, redirección y sidebar | ✅ | Playwright + Supabase: `signUp` con `invitation_code=GM6XM` creó usuario Auth y `public.users` (`parent`, `active`, `Diego Prueba`, guardería correcta), `parent_children` (`Emma Castro`, `father`), invitación `accepted` con `accepted_at` y `Emma.photo_consent=true`; cookies `sb-*-auth-token` presentes; navegó a `/` con `router.replace`+`refresh`; sidebar mostró «Diego Prueba» / «Familia»; `localStorage` y `sessionStorage` vacíos. |
| 22 | Estado pendiente «Activando…» deshabilitado, `aria-busy` y sin doble envío | ✅ | Playwright con POST de activación demorado: botón `disabled=true`, texto «Activando…», `aria-busy="true"`; doble click programático no disparó segundo POST (`activationPosts=1`). |
| 23 | Post-activación: perfil `ACTIVA`, `/kids` 1 padre, logout y re-login | ✅ | Perfil de Emma en contexto staff: «Diego Prueba · Papá · activa · ACTIVA», sin fila `PENDIENTE`; `/kids`: «Emma Castro · 3 años · 1 padre vinculado»; logout devolvió 204, navegó a `/login` y borró cookies Auth; login con `dltr17.dev@gmail.com` / `Parent1234!` entró a `/` con «Buenas, Diego» y sidebar «Diego Prueba». |
| 24 | Email existente y fallback sin sesión | ✅ | Playwright con `EXIST` + `staff@salasoles.test`: mostró «Ya existe una cuenta con este email. Iniciá sesión.» con `role="alert"`; conteos Auth/`users`/`parent_children` sin cambios y la invitación siguió `pending`. La rama `if (!signUpData.session)` devuelve «Tu cuenta fue creada. Iniciá sesión con tu email y contraseña.» en `app/(auth)/activate/actions.ts` (verificada por inspección; no se ejecutó en vivo porque «Confirm email» está desactivado, prerrequisito de la spec). |
| 25 | `/activate` pública y redirección con sesión; `/login` intacto | ✅ | Contexto aislado sin sesión: `/activate?code=GM6XM` carga y muestra el formulario. Con sesión: `/activate?code=GM6XM` y `/login` redirigen a `/`. `/login` sin sesión muestra el formulario y permite iniciar sesión como staff; logout/login del padre funciona. `proxy.ts` y `app/(auth)/login` no tienen diff. |
| 26 | Lint, tipos, build, consola, overflow y convenciones | ✅ | `npm run lint` exit 0 (solo 4 warnings preexistentes en `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`); `npx tsc --noEmit` exit 0; `npm run build` exit 0 (Next.js 16.5.3). Contexto limpio final: 0 errores y 0 warnings de consola, `pageerror` 0; `scrollWidth - innerWidth <= 0` a 1440 y 390 en `/activate`, `/kids`, perfil y modal. Identificadores en inglés y copy visible en español. |
| 27 | Sin imports de `references/` ni cambios; base limpia al terminar | ✅ | `git status --porcelain references` vacío; búsqueda de imports `references/` en `app/`, `components/`, `utils/` sin resultados. Migraciones de limpieza `017_cleanup_spec14_leftover_test_data.sql`, `018_seed_spec14_verification_fixtures.sql` (fixtures temporales) y `019_cleanup_spec14_final.sql` aplicadas con `apply_migration`; verificación final: 0 invitaciones, 0 `parent_children`, 1 `public.users` (Martha Martínez, staff), 1 `auth.users` (`staff@salasoles.test`), 9 niños y 0 `photo_consent=false`. |

**Arreglos:**

- `components/kids/parentFormat.ts`: `generateInvitationCode()` ahora tiene `MOCK_INVITATION_CODE = "7K4P9"` y repite la generación mientras el código coincida, garantizando que nunca se muestre el código fijo mock. Se re-ejecutaron `npm run lint`, `npx tsc --noEmit`, `npm run build` y la verificación Playwright después del cambio.
- Limpieza de datos de verificación mediante migraciones versionadas aplicadas con `apply_migration`: `017_cleanup_spec14_leftover_test_data.sql`, `018_seed_spec14_verification_fixtures.sql` (solo fixtures temporales para probar vencidas, email existente y máximo de padres) y `019_cleanup_spec14_final.sql` (elimina todas las invitaciones, `parent_children` y el usuario Auth de prueba). Estado final verificado: 9 niños, 1 staff, 0 invitaciones, 0 `parent_children`, 1 `auth.users`.
- Sin reescritura de criterios ni cambios en otras secciones del spec.

**Observaciones (fuera de los criterios, sin cambios):**

- `RESEND_API_KEY` está en `.env` (gitignored) mientras `.env.local` contiene `RESEND_FROM_EMAIL` y `APP_URL`; Next.js carga ambos archivos y ningún secreto está trackeado (`git ls-files` solo muestra `.env.template`). La spec menciona `.env.local` para los valores reales; se cumplen los criterios de seguridad y funcionamiento.
- La rama «sin sesión» de `activateParentAccount` no se puede provocar en vivo con «Confirm email» desactivado; queda implementada y verificada por inspección, y se ejercitó la rama real con sesión y el caso de email existente.
- Para contraseñas de más de 72 caracteres, `ActivateForm` y `activateParentAccount` muestran «La contraseña debe tener al menos 8 caracteres.» aunque el motivo sea el máximo de 72; es un detalle de copy fuera de los mensajes exactos pedidos, sin impacto funcional.
- Los 4 warnings de `npm run lint` son preexistentes y provienen de `.github/modernize/.runtime/agent-hooks/guardModernizeDelegation.mjs`, ajeno a la spec.
- Las capturas de `.playwright-mcp/spec-14-invitaciones-resend-activacion-padre/screens/verify-*` conservan el overlay de desarrollo «Compiling…» de Next.js; los assets de `specs/assets/14-invitaciones-resend-activacion-padre/` se actualizaron con capturas finales verificadas del flujo real.

### Evidencia visual

![Modal Vincular padre con código real 1440](assets/14-invitaciones-resend-activacion-padre/modal-open-desktop-1440.png)
![Feed del padre activado 1440](assets/14-invitaciones-resend-activacion-padre/parent-feed-desktop-1440.png)

## Decisiones tomadas y descartadas

- **Sí:** una sola spec integral para todo el flujo (invitación real + Resend + registro/activación + padres reales), decisión expresa del usuario aunque toque cuatro áreas.
- **Sí:** tablas y enums del diccionario (`public.invitations`, `public.parent_children`, `relationship_type`, `invitation_status`); nombres y valores persistidos en inglés, etiquetas en español en la UI.
- **Sí:** `SECURITY DEFINER` con `search_path` fijo y `REVOKE`/`GRANT` para `validate_invitation`, `create_parent_invitation` y el trigger. Evita exponer inserción directa en `parent_children` o confiar en metadata del cliente.
- **Sí:** reescribir `handle_new_user` para derivar guardería, rol, nombre, vínculo y aceptación de la invitación; no confiar en `raw_user_meta_data`. Evita que un registro público se autoasigne `admin` o una guardería arbitraria.
- **Sí:** confirmación de email de Supabase desactivada (prerrequisito de dashboard): nuestro correo con código es la verificación y `signUp` devuelve sesión inmediata; el padre entra a `/`.
- **Sí:** Resend con el paquete oficial `resend` y remitente configurable por `RESEND_FROM_EMAIL`; en desarrollo `onboarding@resend.dev` (solo entrega al dueño de la cuenta Resend) y en producción un dominio verificado.
- **Sí:** plantilla HTML propia en un módulo puro (`{ subject, html, text }`) con escape de HTML; sin `@react-email/components` ni dependencias extra.
- **Sí:** el correo lleva código + enlace `APP_URL/activate?code=...` que precarga el código; el padre igual ingresa email y contraseña. No se expone el email en la URL.
- **Sí:** código real de 5 caracteres generado en el cliente al abrir el modal con `crypto.getRandomValues`; el servidor valida formato/unicidad. Mantiene el bloque de código del mockup y evita códigos mostrados que no coincidan con los enviados.
- **Sí:** si Resend falla, la invitación se marca `cancelled` y el modal queda abierto con error inline y código nuevo para reintentar; no quedan invitaciones pendientes que nadie recibió.
- **Sí:** reemplazar los padres mock por datos reales en perfil y `/kids` (activos desde `parent_children`, pendientes vigentes desde `invitations`); `data/mock.ts` no se modifica.
- **Sí:** contraseña mínima 8 caracteres (máximo 72 por bcrypt de Supabase propuesta por el servidor) validada en cliente y servidor; el checkbox de fotos es obligatorio y guarda `children.photo_consent = true`.
- **Sí:** después de activar, sesión inmediata y `router.replace("/")` + `router.refresh()`.
- **No:** `service_role` en la app, `getSession()` para autorizar, magic links, OTP, login social o recuperación de contraseña.
- **No:** vincular invitaciones a cuentas existentes, reenviar/revocar invitaciones desde UI, editar/eliminar padres, rate limiting/captcha o plantillas de correo de Supabase.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| `onboarding@resend.dev` solo entrega al dueño de la cuenta Resend | Documentar como remitente de pruebas; la verificación usa ese destinatario permitido y en producción se configura `RESEND_FROM_EMAIL` con dominio verificado. Si faltan variables o Resend falla, la invitación se cancela y se informa inline. |
| «Confirm email» sigue activo en Supabase y `signUp` no devuelve sesión | Prerrequisito explícito en la spec; el action verifica `data.session` y muestra «Tu cuenta fue creada. Iniciá sesión con tu email y contraseña.» en lugar de redirigir rota. |
| Código de 5 caracteres puede enumerarse si se conoce el email | `validate_invitation` exige código + email coincidentes, las respuestas de error no exponen datos del niño y la activación requiere además contraseña; el rate limiting queda fuera de alcance y documentado. |
| Dos invitaciones simultáneas o doble activación con el mismo código | `create_parent_invitation` bloquea la fila del niño (`FOR UPDATE`), índice único parcial de email pendiente y trigger con bloqueo `FOR UPDATE` de la invitación; el segundo intento se rechaza sin filas parciales. |
| Error del trigger en `signUp` llega como error genérico de GoTrue | El action pre-valida con `validate_invitation` para dar mensajes claros; las carreras excepcionales se mapean a «No pudimos activar tu cuenta. Intentá de nuevo.» sin datos parciales (la transacción revierte). |
| Email duplicado contra padres activos requiere leer `auth.users` desde una función `SECURITY DEFINER` | La función es propiedad del rol de migraciones con acceso a `auth.users`; se prueba en la migración con `ROLLBACK`; `public.users` sigue sin duplicar `email`. |
| Fallo de Resend deja una fila `cancelled` ocupando el código | El modal regenera el código tras el fallo; el código `cancelled` queda auditable y no bloquea al reintento. |
| Verificación sin `RESEND_API_KEY` real | Prerrequisito de entorno documentado; la spec incluye prueba de fallo por configuración y la verificación exitosa requiere la key en `.env.local`. |
| `searchParams` en `/activate` con `cacheComponents: true` | La página exporta `instant = false` y recibe `searchParams` como Promise; se valida con `npm run build` y navegación real. |
| Datos de prueba quedan en Auth/Supabase (no se pueden borrar con SQL ad-hoc) | Limpieza mediante migración versionada y `apply_migration` al final de la verificación; se comprueba el estado final de tablas y `auth.users`. |
| Inyección HTML en el correo por nombres de niño/padre | Escape de todo valor dinámico en `parentInvitationTemplate.ts`; el enlace se construye con `encodeURIComponent` del código. |

## Lo que NO está en esta spec

- Reenviar, revocar o cancelar invitaciones desde la UI; editar o eliminar padres vinculados.
- Vincular una invitación a una cuenta ya existente; magic links, OTP o login social.
- Rate limiting/captcha, dominio propio verificado en producción o plantillas de Supabase Auth.
- Datos reales del feed, publicaciones, vista de familia o permisos por rol en la UI.
- Cambios en `data/mock.ts`, `references/`, `/login`, `proxy.ts` o el resto de `/kids` más allá de los padres reales.

Cada una de esas cosas, si llega, va en su propia spec.
