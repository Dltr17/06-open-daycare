import type { Child } from "@/data/mock";

export interface PostFormValues {
  audienceChildIds: string[];
  wholeRoom: boolean;
  kind: string | null;
  body: string;
}

export interface PostValidationErrors {
  audience?: string;
  kind?: string;
  body?: string;
}

export const postErrorMessages = {
  audience: "Elegí al menos un destinatario.",
  kind: "Elegí un tipo de publicación.",
  body: "Escribí una descripción.",
} as const;

export function validateNewPost(values: PostFormValues): PostValidationErrors {
  const errors: PostValidationErrors = {};

  if (!values.wholeRoom && values.audienceChildIds.length === 0) {
    errors.audience = postErrorMessages.audience;
  }
  if (!values.kind) {
    errors.kind = postErrorMessages.kind;
  }
  if (!values.body.trim()) {
    errors.body = postErrorMessages.body;
  }

  return errors;
}

export function formatAudience(
  childrenList: ReadonlyArray<Pick<Child, "id" | "name">>,
  values: Pick<PostFormValues, "audienceChildIds" | "wholeRoom">,
): string {
  if (values.wholeRoom) {
    return "toda la sala";
  }

  const selectedNames = childrenList
    .filter((child) => values.audienceChildIds.includes(child.id))
    .map((child) => child.name.split(/\s+/)[0] ?? child.name);

  if (selectedNames.length === 0) {
    return "familia";
  }
  if (selectedNames.length === 1) {
    return `familia de ${selectedNames[0]}`;
  }

  return `familia de ${selectedNames.slice(0, -1).join(", ")} y ${selectedNames[selectedNames.length - 1]}`;
}
