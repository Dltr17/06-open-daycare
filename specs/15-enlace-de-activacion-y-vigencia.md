# SPEC 15 — Enlace de activación con datos de la invitación y control de vigencia

> **Estado:** Aprobado
> **Depende de:** SPEC 09, SPEC 14
> **Fecha:** 2026-12-28
> **Objetivo:** Mostrar al abrir el enlace de activación el nombre del niño y el email invitado en solo lectura, y bloquear la activación con una notificación cuando el enlace ya no está vigente.

## Estado real previo (verificado en Supabase y en el código el 2026-12-28)

- Migraciones aplicadas: `001`–`016`. `public.invitations` existe con `id`, `code`, `email`, `status`, `expires_at` y `accepted_at`; `validate_invitation(p_code, p_email)`, `create_parent_invitation` y `handle_new_user` están vigentes (SPEC 14).
- El correo de invitación lleva `${APP_URL}/activate?code=<CODE>` (sin token). `app/(auth)/activate/page.tsx` precarga `code` y `InviteCard` muestra texto genérico hasta que se escribe un email que coincide con una invitación `pending` vigente.
- Si la invitación está `accepted`, `expired` o `cancelled`, `/activate?code=...` sigue mostrando el formulario completo; el estado solo se informa al enviar («Esta invitación ya fue usada.», «La invitación venció…», «Esta invitación fue cancelada.»).
- Si el usuario ya tiene sesión, `proxy.ts` redirige `/activate` a `/` (SPEC 09); si no tiene sesión y la invitación ya fue usada, el enlace sigue abriendo la pantalla de activación.
- El formulario deja editable el email y lo envía a `activateParentAccount`; la invitación no se consulta por enlace al cargar la página.

## Alcance

**In:**

- Migración `supabase/migrations/017_invitation_link_lookup.sql` con la función `public.get_invitation_by_code(p_code text, p_token uuid)` (`SECURITY DEFINER`, `VOLATILE`, `search_path = public`, ejecutable por `anon` y `authenticated`), que exige código **y** token (`invitations.id`) y devuelve `result` (`valid`, `accepted`, `expired`, `cancelled`, `not_found`); solo para `valid` devuelve `child_name`, `room_name`, `invited_email`, `code` y `expires_at`. `REVOKE`/`GRANT` explícitos y pruebas con `ROLLBACK`.
- El enlace del correo pasa a ser `${APP_URL}/activate?code=<CODE>&token=<INVITATION_ID>`; `app/(app)/kids/[id]/actions.ts` construye la URL con `encodeURIComponent` del código y del `invitationId`, y `buildParentInvitationEmail` sigue recibiendo `activationUrl` sin cambios de firma.
- `app/(auth)/activate/page.tsx` lee `code` y `token` de `searchParams`, consulta el estado de la invitación en el servidor y:
  - Si `valid`: renderiza `ActivateForm` con `initialCode`, `initialEmail`, `childName` y `roomName`.
  - Si `accepted`, `expired`, `cancelled` o `not_found` (incluidos token ausente o incorrecto): renderiza `InvitationNotice` en lugar del formulario.
- `components/auth/InviteCard.tsx`: recibe `childName` y `roomName` reales de la invitación válida y muestra `<nombre del niño> · <sala>` con la inicial; sin datos válidos no se monta (la página muestra la notificación).
- `components/auth/InvitationNotice.tsx` (nuevo): bloque de notificación visible con `role="alert"` y el texto exacto **«Este enlace ya no está vigente. Comunicate con la administración de OpenDayCare.»**, sin formulario ni campos editables.
- `components/auth/ActivateForm.tsx`: muestra el **email invitado precargado y no editable** (`readOnly`, sin `onChange`) y el **código en solo lectura**; el padre solo completa contraseña y checkbox de fotos. Mantiene validaciones inline en español, `aria-*`, foco al primer inválido, estado «Activando…» (`disabled`, `aria-busy`), `router.replace("/")` + `router.refresh()` y el enlace a `/login`.
- `app/(auth)/activate/actions.ts`: `activateParentAccount` cambia su entrada a `{ code, token, password, photoConsent }`, obtiene `invited_email` desde `get_invitation_by_code` en el servidor (nunca confía en un email del cliente), revalida con `validate_invitation` y llama a `signUp` con ese email y `options.data.invitation_code`. Conserva el mapeo de errores de SPEC 14. Se mantiene exportado `previewInvitation` por compatibilidad con SPEC 14, aunque el nuevo flujo no lo necesita.
- `proxy.ts`, `AUTH_ROUTES`, `/login`, el trigger `handle_new_user`, `data/mock.ts`, `references/` y el envío con Resend no cambian.

**Fuera de alcance (para futuras specs):**

- Reenviar, renovar o cancelar enlaces desde la UI; pedir una nueva invitación.
- Enviar el enlace por otro canal o exponer el email de la invitación en la URL.
- Cambiar el mensaje de las invitaciones `pending` válidas ni el flujo de activación con sesión iniciada (redirección a `/` por SPEC 09).
- Permisos de padres en el resto de la app (SPEC 16).
- Dominio verificado en Resend o cambios en las plantillas de Supabase Auth.

## Modelo de datos

```sql
-- 017_invitation_link_lookup.sql
CREATE FUNCTION public.get_invitation_by_code(p_code text, p_token uuid)
RETURNS TABLE (
  result        text,
  child_name    text,
  room_name     text,
  invited_email text,
  code          text,
  expires_at    timestamptz
);
-- p_token = public.invitations.id (UUID opaco incluido en el enlace del correo).
-- Solo result = 'valid' devuelve datos del niño, email, código y vencimiento.
```

```ts
// app/(auth)/activate/actions.ts
export type InvitationLinkState =
  | {
      result: "valid";
      childName: string;
      roomName: string;
      email: string;
      code: string;
    }
  | { result: "accepted" | "expired" | "cancelled" | "not_found" };

export interface ActivateParentInput {
  code: string;
  token: string;
  password: string;
  photoConsent: boolean;
}

export function getInvitationLinkState(
  code: string,
  token: string,
): Promise<InvitationLinkState>;
```

Convenciones:

- Código normalizado con `trim` + `toUpperCase()`; email normalizado con `trim` + `toLowerCase()` y `INVITATION_CODE_PATTERN = /^[A-Z0-9]{5}$/`.
- `token` se valida como UUID antes de llamar a la función; si falta o no coincide con `invitations.id`, `result = "not_found"`.
- Los estados no `valid` nunca devuelven `child_name`, `room_name` ni `invited_email`.
- Copia visible en español; nombres de archivos, tipos y variables en inglés.
- `searchParams` en `/activate` sigue siendo una `Promise` con `export const instant = false` (SPEC 14).

## Plan de implementación

1. **Migración 017 (lookup por enlace).** Crear `supabase/migrations/017_invitation_link_lookup.sql` y aplicarla con `apply_migration`. Verificar con `pg_proc` (`prosecdef`, `proconfig`, `GRANT`/`REVOKE`) y transacciones con `ROLLBACK`: `valid` solo con código + token de una invitación `pending` vigente; `accepted`, `expired`, `cancelled` y `not_found` sin filtrar datos del niño ni del email; token erróneo o nulo → `not_found`. `npm run build` sigue pasando.
2. **Enlace del correo.** Actualizar `app/(app)/kids/[id]/actions.ts` para construir `${APP_URL}/activate?code=<CODE>&token=<invitationId>`; verificar que la plantilla `utils/email/parentInvitationTemplate.ts` siga incluyendo el enlace completo en `html` y `text` y escapando el HTML.
3. **Server Actions de activación.** Agregar `getInvitationLinkState` y actualizar `activateParentAccount` en `app/(auth)/activate/actions.ts` para recibir `{ code, token, password, photoConsent }`, derivar el email de la invitación y conservar los mensajes de error de SPEC 14. `npx tsc --noEmit` pasa.
4. **Página, tarjeta, notificación y formulario.** Actualizar `app/(auth)/activate/page.tsx`, `components/auth/InviteCard.tsx` y `components/auth/ActivateForm.tsx`; crear `components/auth/InvitationNotice.tsx` con el texto exacto. El email se muestra en un campo `readOnly` (o bloque visual equivalente) y no se envía desde el cliente.
5. **Verificación y limpieza.** Ejecutar `npm run lint`, `npx tsc --noEmit`, `npm run build`; probar con Playwright a 1440px y 390px un enlace `pending` (nombre del niño, email no editable, activación hasta el feed) y enlaces `accepted`, `expired`, `cancelled` y con token inválido (solo notificación, sin formulario); revisar consola y overflow; guardar artefactos en `.playwright-mcp/spec-15-enlace-de-activacion-y-vigencia/` y capturas en `specs/assets/15-enlace-de-activacion-y-vigencia/`; limpiar datos de prueba con migración versionada y `apply_migration`.

## Criterios de aceptación

- [ ] Existe `017_invitation_link_lookup.sql` aplicada con `apply_migration`: crea `get_invitation_by_code(text, uuid)` `SECURITY DEFINER`, `VOLATILE`, `search_path = public`, ejecutable por `anon`/`authenticated`, con `REVOKE`/`GRANT` explícitos.
- [ ] `get_invitation_by_code` devuelve `valid`, `child_name`, `room_name`, `invited_email`, `code` y `expires_at` únicamente cuando código + token coinciden con una invitación `pending` vigente; devuelve `accepted`, `expired`, `cancelled` o `not_found` sin filtrar datos del niño ni del email.
- [ ] El correo enviado por Resend contiene `${APP_URL}/activate?code=<CODE>&token=<INVITATION_ID>` en `html` y `text`, sin exponer el email del padre en la URL.
- [ ] Al abrir un enlace `pending` válido se muestran el nombre del niño, la sala y el email de la invitación; el email y el código son de solo lectura y no pueden editarse desde `/activate`.
- [ ] El formulario de activación solo permite editar contraseña y checkbox de fotos; no hay campo de email editable ni petición que confíe en un email del cliente.
- [ ] Al abrir un enlace con invitación `accepted`, `expired` o `cancelled`, o con token ausente/incorrecto, no se renderiza el formulario y se muestra únicamente «Este enlace ya no está vigente. Comunicate con la administración de OpenDayCare.» con `role="alert"`.
- [ ] Un enlace ya usado no permite activar de nuevo ni crear usuario en Auth; el trigger y `validate_invitation` siguen rechazando el código usado aunque se llame directamente al RPC o a la Server Action.
- [ ] Las validaciones de contraseña (mínimo 8, máximo 72) y checkbox obligatorio se mantienen; el botón «Activar mi cuenta» queda `disabled` con «Activando…» y `aria-busy="true"` mientras se activa, sin envíos dobles.
- [ ] La activación válida conserva cookies `sb-*-auth-token`, redirige a `/` con `router.replace` + `router.refresh()`, muestra el `full_name` real en la sidebar y deja la invitación `accepted` con `accepted_at` y `children.photo_consent = true`.
- [ ] `/activate` sigue siendo pública sin sesión; con sesión activa `proxy.ts` redirige a `/` (sin cambios); `/login` y el trigger `handle_new_user` no se modifican.
- [ ] `npm run lint`, `npx tsc --noEmit` y `npm run build` pasan; sin errores de consola ni overflow horizontal a 1440px y 390px.
- [ ] Al terminar la verificación no quedan usuarios, invitaciones ni vínculos de prueba en Supabase.

## Decisiones tomadas y descartadas

- **Sí:** token opaco en el enlace usando `invitations.id` (UUID de 128 bits), sin columna nueva. Permite mostrar nombre, sala y email al abrir el correo sin que un código de 5 caracteres adivinado exponga esos datos.
- **No:** mostrar nombre y email con solo `?code=XXXXX`. El código corto es enumerable y SPEC 14 decidió no filtrar datos del niño sin verificar la invitación completa.
- **No:** incluir el email del invitado en la URL. La decisión de SPEC 14 se mantiene; el email viaja desde el servidor al abrir el enlace con token válido.
- **Sí:** email y código de solo lectura; la Server Action deriva el email desde `get_invitation_by_code`. Evita que un cliente manipule el destinatario de la activación.
- **Sí:** una única notificación «Este enlace ya no está vigente…» para `accepted`, `expired`, `cancelled` y `not_found`, sin formulario. Cumple lo pedido y no filtra el motivo del enlace a terceros.
- **Sí:** conservar `previewInvitation` y los mensajes de `validate_invitation`/`activateParentAccount` de SPEC 14 para no romper el contrato previo; esta spec sustituye el comportamiento de `/activate` descrito en el alcance de SPEC 14 («texto genérico hasta código + email» y «email editable»).
- **No:** reenviar o renovar enlaces, ni modificar `proxy.ts` para que un usuario con sesión vea la notificación en lugar de la redirección a `/`.

## Riesgos

| Riesgo | Mitigación |
| --- | --- |
| El código de 5 caracteres sigue siendo adivinable | El token UUID del enlace es obligatorio para obtener datos o activar; sin token válido la respuesta es `not_found` sin datos. |
| El `id` de la invitación aparece en el correo y en props de staff | No es secreto de autorización por sí solo: se exige además el `code` y el estado `pending`; RLS impide que `anon` consulte `invitations`. |
| Enlaces antiguos sin `token` (generados antes de esta spec) | Se tratan como `not_found` y muestran la notificación; hay que generar una nueva invitación desde el modal. |
| Usuario con sesión que abre un enlace usado | `proxy.ts` redirige a `/` antes de renderizar `/activate`, por lo que no puede reactivar; se documenta como comportamiento heredado de SPEC 09. |
| Datos de prueba en Auth/Supabase | Se crean y eliminan mediante migraciones versionadas con `apply_migration`. |

## Lo que NO está en esta spec

- Renovar, reenviar o cancelar invitaciones desde la UI.
- Mostrar el email del invitado en la URL o cambiar el remitente de Resend.
- Modificar `/login`, `proxy.ts`, `AUTH_ROUTES`, `data/mock.ts`, `references/` ni el trigger `handle_new_user`.
- Filtrar el feed o restringir permisos de padres en el resto de la aplicación (SPEC 16).
