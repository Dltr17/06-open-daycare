import type { Child, Post, PostKind } from "@/data/mock";
import type { AppUser } from "@/utils/user";

export interface PostFormValues {
  audienceChildIds: string[];
  wholeRoom: boolean;
  kind: PostKind | null;
  body: string;
}

export interface NewPostInput {
  audienceChildIds: string[];
  wholeRoom: boolean;
  kind: PostKind;
  body: string;
  photoCount: number;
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

export function hasPostValidationErrors(errors: PostValidationErrors): boolean {
  return Object.values(errors).some(Boolean);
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

function nextPostId(existingPosts: Post[]): string {
  const highest = existingPosts.reduce((max, post) => {
    const match = /^post-(\d+)$/.exec(post.id);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  return `post-${highest + 1}`;
}

function formatLocalTime(): string {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

function normalizeBody(body: string): string {
  return body.trim().replace(/\s+/g, " ");
}

function normalizePhotoCount(photoCount: number): number {
  if (!Number.isFinite(photoCount) || photoCount <= 0) {
    return 0;
  }
  return Math.floor(photoCount);
}

export function buildPost(
  input: NewPostInput,
  existingPosts: Post[],
  childrenList: Child[],
  user: AppUser,
): Post {
  const photoCount = normalizePhotoCount(input.photoCount);
  const audience = formatAudience(childrenList, input);

  return {
    id: nextPostId(existingPosts),
    kind: input.kind,
    author: user.fullName,
    initial: user.initial,
    time: formatLocalTime(),
    audience,
    body: normalizeBody(input.body),
    likes: 0,
    comments: 0,
    ...(photoCount > 0
      ? {
          photoLabel: `Foto · ${photoCount} ${photoCount === 1 ? "imagen adjunta" : "imágenes adjuntas"}`,
          photoCount,
        }
      : {}),
  };
}
