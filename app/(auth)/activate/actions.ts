"use server";

import { cookies } from "next/headers";
import {
  INVITATION_CODE_PATTERN,
  isValidParentEmail,
  normalizeInvitationCode,
  normalizeParentEmail,
} from "@/components/kids/parentFormat";
import { createClient } from "@/utils/supabase/server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface ActivateParentInput {
  code: string;
  token: string;
  password: string;
  photoConsent: boolean;
}

export type ActivateParentResult =
  | { ok: true }
  | {
      ok: false;
      error: string;
      field?: "code" | "email" | "password" | "consent" | "form";
      redirectToLogin?: boolean;
    };

export type InvitationPreview =
  | { result: "valid"; childName: string; roomName: string }
  | { result: "not_found" | "expired" | "accepted" | "cancelled" };

export type InvitationLinkState =
  | {
      result: "valid";
      childName: string;
      roomName: string;
      email: string;
      code: string;
    }
  | { result: "accepted" | "expired" | "cancelled" | "not_found" };

interface ValidateInvitationRow {
  result: string;
  child_name: string | null;
  room_name: string | null;
}

interface InvitationLinkRow {
  result: string | null;
  child_name: string | null;
  room_name: string | null;
  invited_email: string | null;
  code: string | null;
  expires_at: string | null;
}

const invitationErrors: Record<string, string> = {
  not_found: "El código y el email no coinciden con una invitación válida.",
  expired: "La invitación venció. Pedí una nueva invitación.",
  accepted: "Esta invitación ya fue usada.",
  cancelled: "Esta invitación fue cancelada.",
};

function normalizeToken(token: string): string {
  return typeof token === "string" ? token.trim() : "";
}

function mapLinkRow(row: InvitationLinkRow | null | undefined): InvitationLinkState {
  const result = row?.result ?? "not_found";

  if (
    result === "valid" &&
    row?.child_name &&
    row?.room_name &&
    row?.invited_email &&
    row?.code
  ) {
    return {
      result: "valid",
      childName: row.child_name,
      roomName: row.room_name,
      email: row.invited_email,
      code: row.code,
    };
  }

  if (
    result === "accepted" ||
    result === "expired" ||
    result === "cancelled"
  ) {
    return { result };
  }

  return { result: "not_found" };
}

export async function getInvitationLinkState(
  code: string,
  token: string,
): Promise<InvitationLinkState> {
  const normalizedCode = normalizeInvitationCode(code);
  const normalizedToken = normalizeToken(token);

  if (
    !INVITATION_CODE_PATTERN.test(normalizedCode) ||
    !UUID_PATTERN.test(normalizedToken)
  ) {
    return { result: "not_found" };
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { data, error } = await supabase.rpc("get_invitation_by_code", {
    p_code: normalizedCode,
    p_token: normalizedToken,
  });

  if (error) {
    return { result: "not_found" };
  }

  const row = (Array.isArray(data) ? data[0] : data) as
    | InvitationLinkRow
    | null
    | undefined;

  return mapLinkRow(row);
}

export async function activateParentAccount(
  input: ActivateParentInput,
): Promise<ActivateParentResult> {
  const code = normalizeInvitationCode(input.code);
  const token = normalizeToken(input.token);

  if (!code) {
    return { ok: false, error: "Ingresá el código de invitación.", field: "code" };
  }
  if (!INVITATION_CODE_PATTERN.test(code)) {
    return {
      ok: false,
      error: "El código de invitación no es válido.",
      field: "code",
    };
  }
  if (!token || !UUID_PATTERN.test(token)) {
    return {
      ok: false,
      error: invitationErrors.not_found,
      field: "form",
    };
  }
  if (!input.password) {
    return { ok: false, error: "Creá una contraseña.", field: "password" };
  }
  if (input.password.length < 8) {
    return {
      ok: false,
      error: "La contraseña debe tener al menos 8 caracteres.",
      field: "password",
    };
  }
  if (input.password.length > 72) {
    return {
      ok: false,
      error: "La contraseña debe tener al menos 8 caracteres.",
      field: "password",
    };
  }
  if (!input.photoConsent) {
    return {
      ok: false,
      error: "Tenés que autorizar el uso de fotos para activar la cuenta.",
      field: "consent",
    };
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const linkState = await getInvitationLinkState(code, token);
  if (linkState.result !== "valid") {
    return {
      ok: false,
      error: invitationErrors[linkState.result] ?? invitationErrors.not_found,
      field: "form",
    };
  }

  const email = normalizeParentEmail(linkState.email);

  const { data, error } = await supabase.rpc("validate_invitation", {
    p_code: code,
    p_email: email,
  });

  if (error) {
    return {
      ok: false,
      error: "No pudimos activar tu cuenta. Intentá de nuevo.",
      field: "form",
    };
  }

  const row = (Array.isArray(data) ? data[0] : data) as
    | ValidateInvitationRow
    | null
    | undefined;

  if (!row || row.result !== "valid") {
    return {
      ok: false,
      error:
        invitationErrors[row?.result ?? "not_found"] ??
        invitationErrors.not_found,
      field: "form",
    };
  }

  const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
    email,
    password: input.password,
    options: { data: { invitation_code: code } },
  });

  if (signUpError) {
    const message = signUpError.message.toLowerCase();
    const alreadyExists =
      signUpError.code === "user_already_exists" ||
      message.includes("already registered") ||
      message.includes("already exists");

    if (alreadyExists) {
      return {
        ok: false,
        error: "Ya existe una cuenta con este email. Iniciá sesión.",
        field: "form",
        redirectToLogin: true,
      };
    }

    return {
      ok: false,
      error: "No pudimos activar tu cuenta. Intentá de nuevo.",
      field: "form",
    };
  }

  if (!signUpData.session) {
    return {
      ok: false,
      error: "Tu cuenta fue creada. Iniciá sesión con tu email y contraseña.",
      field: "form",
      redirectToLogin: true,
    };
  }

  return { ok: true };
}

export async function previewInvitation(
  code: string,
  email: string,
): Promise<InvitationPreview> {
  const normalizedCode = normalizeInvitationCode(code);
  const normalizedEmail = normalizeParentEmail(email);

  if (
    !INVITATION_CODE_PATTERN.test(normalizedCode) ||
    !isValidParentEmail(normalizedEmail)
  ) {
    return { result: "not_found" };
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { data, error } = await supabase.rpc("validate_invitation", {
    p_code: normalizedCode,
    p_email: normalizedEmail,
  });

  if (error) {
    return { result: "not_found" };
  }

  const row = (Array.isArray(data) ? data[0] : data) as
    | ValidateInvitationRow
    | null
    | undefined;

  if (
    row?.result === "valid" &&
    row.child_name &&
    row.room_name
  ) {
    return {
      result: "valid",
      childName: row.child_name,
      roomName: row.room_name,
    };
  }

  if (
    row?.result === "expired" ||
    row?.result === "accepted" ||
    row?.result === "cancelled"
  ) {
    return { result: row.result };
  }

  return { result: "not_found" };
}
