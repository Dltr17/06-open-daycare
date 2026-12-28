export interface ParentInvitationTemplateInput {
  parentName: string;
  childName: string;
  daycareName: string;
  code: string;
  activationUrl: string;
}

export interface ParentInvitationEmail {
  subject: string;
  html: string;
  text: string;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildParentInvitationEmail(
  input: ParentInvitationTemplateInput,
): ParentInvitationEmail {
  const parentName = escapeHtml(input.parentName);
  const childName = escapeHtml(input.childName);
  const daycareName = escapeHtml(input.daycareName);
  const code = escapeHtml(input.code);
  const activationUrl = escapeHtml(input.activationUrl);

  const subject = `Te invitaron a seguir a ${input.childName} en OpenDayCare`;

  const html = `<!DOCTYPE html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>${subject}</title>
  </head>
  <body style="margin:0;padding:24px;background:#f6ecdf;font-family:Arial,Helvetica,sans-serif;color:#3f362e;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#fffdf9;border:1px solid #ece0d0;border-radius:20px;overflow:hidden;">
      <tr>
        <td style="padding:28px 32px 8px;font-size:24px;font-weight:700;color:#d9583c;">OpenDayCare</td>
      </tr>
      <tr>
        <td style="padding:8px 32px 0;font-size:18px;font-weight:700;">¡Hola, ${parentName}!</td>
      </tr>
      <tr>
        <td style="padding:12px 32px 0;font-size:15px;line-height:1.6;">
          Te invitaron desde <strong>${daycareName}</strong> para seguir el día de <strong>${childName}</strong> en OpenDayCare.
        </td>
      </tr>
      <tr>
        <td style="padding:20px 32px 0;">
          <table role="presentation" cellpadding="0" cellspacing="0" style="background:#fbe3d8;border-radius:14px;padding:16px 24px;width:100%;">
            <tr>
              <td style="font-size:12px;letter-spacing:1px;text-transform:uppercase;color:#94887b;">Código de invitación</td>
            </tr>
            <tr>
              <td style="font-size:30px;font-weight:700;letter-spacing:6px;color:#3f362e;padding-top:6px;">${code}</td>
            </tr>
            <tr>
              <td style="font-size:13px;color:#94887b;padding-top:6px;">Vence en 7 días</td>
            </tr>
          </table>
        </td>
      </tr>
      <tr>
        <td style="padding:24px 32px 0;">
          <a href="${activationUrl}" style="display:inline-block;background:#d9583c;color:#fffdf9;text-decoration:none;font-weight:700;font-size:15px;padding:14px 24px;border-radius:12px;">
            Activar mi cuenta
          </a>
        </td>
      </tr>
      <tr>
        <td style="padding:16px 32px 0;font-size:13px;line-height:1.6;color:#94887b;">
          También podés copiar este enlace en tu navegador:<br />
          <a href="${activationUrl}" style="color:#c5503a;word-break:break-all;">${activationUrl}</a>
        </td>
      </tr>
      <tr>
        <td style="padding:24px 32px 32px;font-size:12px;color:#a89a8b;">
          Si no esperabas esta invitación, podés ignorar este correo.
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = [
    `¡Hola, ${input.parentName}!`,
    "",
    `Te invitaron desde ${input.daycareName} para seguir el día de ${input.childName} en OpenDayCare.`,
    "",
    `Código de invitación: ${input.code}`,
    "Vence en 7 días",
    "",
    `Activá tu cuenta en: ${input.activationUrl}`,
    "",
    "Si no esperabas esta invitación, podés ignorar este correo.",
  ].join("\n");

  return { subject, html, text };
}
