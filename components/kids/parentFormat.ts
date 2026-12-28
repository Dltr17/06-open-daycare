import {
  INVITATION_CODE,
  MAX_PARENTS_PER_CHILD,
  type AvatarTone,
  type Child,
  type LinkedParent,
  type ParentRelation,
} from "@/data/mock";

export type ParentRelationDb = "mother" | "father" | "guardian";

const emailPattern = /^\S+@\S+\.\S+$/;

const avatarToneOrder: AvatarTone[] = ["sky", "rose", "mint", "sun", "lilac"];

export const parentErrorMessages = {
  nameRequired: "Ingresá el nombre del padre/madre.",
  emailRequired: "Ingresá el email.",
  emailInvalid: "Ingresá un email válido.",
  maxParents: "Este niño ya tiene 4 padres vinculados.",
  duplicateEmail: "Ese email ya está invitado para este niño.",
} as const;

export interface ParentValidationErrors {
  name?: string;
  email?: string;
  form?: string;
}

export interface ParentInvitationInput {
  name: string;
  email: string;
  relation: ParentRelation;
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

export function normalizeParentName(name: string): string {
  return name.trim().replace(/\s+/g, " ");
}

export function normalizeParentEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isValidParentEmail(email: string): boolean {
  return emailPattern.test(email);
}

export function validateParentInvitation(
  child: Child,
  input: { name: string; email: string },
): ParentValidationErrors {
  const errors: ParentValidationErrors = {};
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

  if (child.parents.length >= MAX_PARENTS_PER_CHILD) {
    errors.form = parentErrorMessages.maxParents;
  } else if (
    email &&
    child.parents.some(
      (parent) =>
        parent.email !== undefined &&
        normalizeParentEmail(parent.email) === email,
    )
  ) {
    errors.form = parentErrorMessages.duplicateEmail;
  }

  return errors;
}

export function hasValidationErrors(errors: ParentValidationErrors): boolean {
  return Boolean(errors.name || errors.email || errors.form);
}

function buildParentId(name: string, existingParents: LinkedParent[]): string {
  const base =
    name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "padre";

  const usedIds = new Set(existingParents.map((parent) => parent.id));
  if (!usedIds.has(base)) {
    return base;
  }

  let suffix = 2;
  while (usedIds.has(`${base}-${suffix}`)) {
    suffix += 1;
  }

  return `${base}-${suffix}`;
}

export function buildInvitedParent(
  child: Child,
  existingParents: LinkedParent[],
  input: ParentInvitationInput,
): LinkedParent {
  const name = normalizeParentName(input.name);

  return {
    id: buildParentId(name, existingParents),
    name,
    initial: name.charAt(0).toLocaleUpperCase("es"),
    relation: input.relation,
    status: "pending",
    avatarTone: avatarToneOrder[child.parents.length % avatarToneOrder.length],
    email: normalizeParentEmail(input.email),
    invitationCode: INVITATION_CODE,
  };
}
