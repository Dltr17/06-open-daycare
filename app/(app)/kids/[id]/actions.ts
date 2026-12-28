"use server";

import { cookies } from "next/headers";
import type { ParentRelation } from "@/data/mock";
import {
  INVITATION_CODE_PATTERN,
  hasValidationErrors,
  normalizeInvitationCode,
  normalizeParentEmail,
  normalizeParentName,
  parentErrorMessages,
  relationToDb,
  validateParentInvitationForm,
} from "@/components/kids/parentFormat";
import { isStaffRole, requireAppUser } from "@/utils/supabase/auth";
import { createClient } from "@/utils/supabase/server";
import { sendParentInvitationEmail } from "@/utils/email/resend";

export interface CreateParentInvitationInput {
  childId: string;
  name: string;
  email: string;
  relation: ParentRelation;
  code: string;
}

export type CreateParentInvitationResult =
  | { ok: true; invitationId: string; code: string; expiresAt: string }
  | {
      ok: false;
      error: string;
      field?: "name" | "email" | "form";
      regenerateCode?: boolean;
    };

interface InvitationRpcRow {
  error_code: string | null;
  invitation_id: string | null;
  expires_at: string | null;
}

interface ChildEmailRow {
  full_name: string;
  rooms: { name: string } | null;
}

function mapRpcError(
  errorCode: string,
): Extract<CreateParentInvitationResult, { ok: false }> {
  switch (errorCode) {
    case "max_parents":
      return { ok: false, error: parentErrorMessages.maxParents, field: "form" };
    case "duplicate_email":
      return {
        ok: false,
        error: parentErrorMessages.duplicateEmail,
        field: "form",
      };
    case "forbidden":
      return { ok: false, error: parentErrorMessages.forbidden, field: "form" };
    case "invalid_code":
    case "duplicate_code":
      return {
        ok: false,
        error: parentErrorMessages.invalidCode,
        field: "form",
        regenerateCode: true,
      };
    default:
      return {
        ok: false,
        error: parentErrorMessages.createFailed,
        field: "form",
      };
  }
}

export async function createParentInvitation(
  input: CreateParentInvitationInput,
): Promise<CreateParentInvitationResult> {
  const user = await requireAppUser();
  if (!isStaffRole(user.role)) {
    return {
      ok: false,
      error: parentErrorMessages.forbidden,
      field: "form",
    };
  }

  const validationErrors = validateParentInvitationForm(input);
  if (hasValidationErrors(validationErrors)) {
    const field = validationErrors.name
      ? "name"
      : validationErrors.email
        ? "email"
        : "form";
    return {
      ok: false,
      error:
        validationErrors.name ??
        validationErrors.email ??
        validationErrors.relation ??
        parentErrorMessages.nameRequired,
      field,
    };
  }

  const name = normalizeParentName(input.name);
  const email = normalizeParentEmail(input.email);
  const code = normalizeInvitationCode(input.code);

  if (!INVITATION_CODE_PATTERN.test(code)) {
    return {
      ok: false,
      error: parentErrorMessages.invalidCode,
      field: "form",
      regenerateCode: true,
    };
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data, error } = await supabase.rpc("create_parent_invitation", {
    p_child_id: input.childId,
    p_full_name: name,
    p_email: email,
    p_relationship: relationToDb(input.relation),
    p_code: code,
  });

  if (error) {
    return {
      ok: false,
      error: parentErrorMessages.createFailed,
      field: "form",
      regenerateCode: true,
    };
  }

  const row = (Array.isArray(data) ? data[0] : data) as
    | InvitationRpcRow
    | null
    | undefined;

  if (!row?.invitation_id || row.error_code) {
    return mapRpcError(row?.error_code ?? "unknown");
  }

  const invitationId = row.invitation_id;
  const expiresAt = row.expires_at ?? "";
  const appUrl = process.env.APP_URL?.trim();

  const childResult = await supabase
    .from("childrens")
    .select("full_name, rooms(name)")
    .eq("id", input.childId)
    .maybeSingle();

  const childRow = childResult.data as unknown as ChildEmailRow | null;
  const childName = childRow?.full_name?.trim();
  const daycareName = childRow?.rooms?.name?.trim();

  if (
    !appUrl ||
    childResult.error ||
    !childName ||
    !daycareName
  ) {
    await supabase
      .from("invitations")
      .update({ status: "cancelled" })
      .eq("id", invitationId);
    return {
      ok: false,
      error: parentErrorMessages.sendFailed,
      field: "form",
      regenerateCode: true,
    };
  }

  const activationUrl = `${appUrl.replace(/\/+$/, "")}/activate?code=${encodeURIComponent(code)}&token=${encodeURIComponent(invitationId)}`;
  const emailResult = await sendParentInvitationEmail({
    to: email,
    parentName: name,
    childName,
    daycareName,
    code,
    activationUrl,
  });

  if (!emailResult.ok) {
    await supabase
      .from("invitations")
      .update({ status: "cancelled" })
      .eq("id", invitationId);
    return {
      ok: false,
      error: parentErrorMessages.sendFailed,
      field: "form",
      regenerateCode: true,
    };
  }

  return { ok: true, invitationId, code, expiresAt };
}
