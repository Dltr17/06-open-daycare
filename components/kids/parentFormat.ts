import type { ParentRelation } from "@/data/mock";

export type ParentRelationDb = "mother" | "father" | "guardian";

export const INVITATION_CODE_PATTERN = /^[A-Z0-9]{5}$/;

const INVITATION_CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const MOCK_INVITATION_CODE = "7K4P9";
const emailPattern = /^\S+@\S+\.\S+$/;

export const parentErrorMessages = {
  nameRequired: "Ingresá el nombre del padre/madre.",
  emailRequired: "Ingresá el email.",
  emailInvalid: "Ingresá un email válido.",
  relationRequired: "Elegí el parentesco.",
  invalidCode: "El código de invitación no es válido.",
  maxParents: "Este niño ya tiene 4 padres vinculados.",
  duplicateEmail: "Ese email ya está vinculado o invitado para este niño.",
  forbidden: "No tenés permisos para invitar padres.",
  createFailed: "No pudimos crear la invitación. Intentá de nuevo.",
  sendFailed: "No pudimos enviar la invitación. Intentá de nuevo.",
} as const;

export interface ParentInvitationFormErrors {
  name?: string;
  email?: string;
  relation?: string;
}

export interface ParentInvitationFormInput {
  name: string;
  email: string;
  relation: ParentRelation;
}

export function generateInvitationCode(): string {
  let code = "";

  do {
    const values = new Uint32Array(5);
    crypto.getRandomValues(values);
    const limit = Math.floor(0x100000000 / INVITATION_CODE_ALPHABET.length) *
      INVITATION_CODE_ALPHABET.length;

    code = "";
    for (const value of values) {
      const index = value < limit
        ? value % INVITATION_CODE_ALPHABET.length
        : (value - limit) % INVITATION_CODE_ALPHABET.length;
      code += INVITATION_CODE_ALPHABET[index];
    }
  } while (code === MOCK_INVITATION_CODE);

  return code;
}

export function normalizeInvitationCode(code: string): string {
  return code.trim().toUpperCase();
}

export function normalizeParentName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

export function normalizeParentEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidParentEmail(email: string): boolean {
  return emailPattern.test(email);
}

export function relationToDb(relation: ParentRelation): ParentRelationDb {
  switch (relation) {
    case "Mamá":
      return "mother";
    case "Papá":
      return "father";
    case "Tutor/a":
      return "guardian";
  }
}

export function relationFromDb(value: ParentRelationDb | string): ParentRelation {
  switch (value) {
    case "mother":
      return "Mamá";
    case "father":
      return "Papá";
    case "guardian":
      return "Tutor/a";
    default:
      return "Tutor/a";
  }
}

export function validateParentInvitationForm(
  input: ParentInvitationFormInput,
): ParentInvitationFormErrors {
  const errors: ParentInvitationFormErrors = {};
  const name = normalizeParentName(input.name);
  const email = normalizeParentEmail(input.email);

  if (!name) {
    errors.name = parentErrorMessages.nameRequired;
  }

  if (!email) {
    errors.email = parentErrorMessages.emailRequired;
  } else if (!isValidParentEmail(email)) {
    errors.email = parentErrorMessages.emailInvalid;
  }

  if (!input.relation) {
    errors.relation = parentErrorMessages.relationRequired;
  }

  return errors;
}

export function hasValidationErrors(
  errors: ParentInvitationFormErrors,
): boolean {
  return Boolean(errors.name || errors.email || errors.relation);
}
