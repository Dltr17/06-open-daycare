import "server-only";

import { Resend } from "resend";
import {
  buildParentInvitationEmail,
  type ParentInvitationTemplateInput,
} from "./parentInvitationTemplate";

export interface SendParentInvitationEmailInput extends ParentInvitationTemplateInput {
  to: string;
}

export type SendParentInvitationEmailResult =
  | { ok: true; id: string }
  | { ok: false; error: string };

export async function sendParentInvitationEmail(
  input: SendParentInvitationEmailInput,
): Promise<SendParentInvitationEmailResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.RESEND_FROM_EMAIL?.trim();

  if (!apiKey || !from) {
    return { ok: false, error: "Missing Resend configuration" };
  }

  try {
    const resend = new Resend(apiKey);
    const { subject, html, text } = buildParentInvitationEmail(input);
    const { data, error } = await resend.emails.send({
      from,
      to: input.to,
      subject,
      html,
      text,
    });

    if (error || !data?.id) {
      return {
        ok: false,
        error: error?.message ?? "Resend did not return an email id",
      };
    }

    return { ok: true, id: data.id };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Unexpected Resend error",
    };
  }
}
