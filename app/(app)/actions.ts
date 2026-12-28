"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { POST_KIND_OPTIONS, type PostKind } from "@/data/mock";
import { isStaffRole, requireAppUser } from "@/utils/supabase/auth";
import { createClient } from "@/utils/supabase/server";

export type CreatePostResult =
  | { ok: true; id: string; skippedPhotos: number }
  | {
      ok: false;
      error: string;
      field?: "audience" | "kind" | "body" | "form";
    };

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const VALIDATION_MESSAGES = {
  forbidden: "No tienes permisos para publicar.",
  audience: "Elegí al menos un destinatario.",
  invalidAudience: "Elegí destinatarios válidos.",
  kind: "Elegí un tipo de publicación.",
  body: "Escribí una descripción.",
  generic: "No pudimos guardar la publicación. Inténtalo de nuevo.",
} as const;

const VALID_KINDS = new Set<string>(POST_KIND_OPTIONS.map((option) => option.kind));

function isPostKind(value: string): value is PostKind {
  return VALID_KINDS.has(value);
}

function parseAudienceChildIds(formData: FormData): string[] | null {
  const raw = formData.get("audienceChildIds");
  if (typeof raw !== "string" || !raw.trim()) {
    return [];
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return null;
    }
    const ids: string[] = [];
    for (const item of parsed) {
      if (typeof item !== "string" || !UUID_PATTERN.test(item)) {
        return null;
      }
      if (!ids.includes(item)) {
        ids.push(item);
      }
    }
    return ids;
  } catch {
    return null;
  }
}

function isForbiddenError(error: { code?: string; message: string }): boolean {
  return error.code === "42501" || /row-level security/i.test(error.message);
}

export async function createPost(
  formData: FormData,
): Promise<CreatePostResult> {
  const user = await requireAppUser();
  if (!isStaffRole(user.role)) {
    return { ok: false, error: VALIDATION_MESSAGES.forbidden, field: "form" };
  }

  const audienceChildIds = parseAudienceChildIds(formData);
  const wholeRoom = formData.get("wholeRoom") === "true";
  const rawKind = formData.get("kind");
  const kind = typeof rawKind === "string" ? rawKind : "";
  const rawBody = formData.get("body");
  const body =
    typeof rawBody === "string"
      ? rawBody.trim().replace(/\s+/g, " ")
      : "";

  if (audienceChildIds === null) {
    return {
      ok: false,
      error: VALIDATION_MESSAGES.invalidAudience,
      field: "audience",
    };
  }
  if (!wholeRoom && audienceChildIds.length === 0) {
    return { ok: false, error: VALIDATION_MESSAGES.audience, field: "audience" };
  }
  if (!isPostKind(kind)) {
    return { ok: false, error: VALIDATION_MESSAGES.kind, field: "kind" };
  }
  if (!body) {
    return { ok: false, error: VALIDATION_MESSAGES.body, field: "body" };
  }

  try {
    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);

    let roomId: string | null = null;
    if (wholeRoom) {
      const { data: room, error: roomError } = await supabase
        .from("rooms")
        .select("id")
        .eq("daycare_id", user.daycare.id)
        .eq("name", "Sala Soles")
        .maybeSingle();

      if (roomError) {
        throw roomError;
      }
      roomId = room?.id ?? null;
    } else {
      const { data: children, error: childrenError } = await supabase
        .from("childrens")
        .select("id, rooms!inner(daycare_id)")
        .in("id", audienceChildIds)
        .eq("rooms.daycare_id", user.daycare.id);

      if (childrenError) {
        throw childrenError;
      }
      const validIds = new Set((children ?? []).map((row) => row.id as string));
      if (audienceChildIds.some((id) => !validIds.has(id))) {
        return {
          ok: false,
          error: VALIDATION_MESSAGES.invalidAudience,
          field: "audience",
        };
      }
    }

    const { data: post, error: insertError } = await supabase
      .from("posts")
      .insert({
        author_id: user.id,
        ...(roomId ? { room_id: roomId } : {}),
        type: kind,
        body,
      })
      .select("id")
      .single();

    if (insertError) {
      return {
        ok: false,
        error: isForbiddenError(insertError)
          ? VALIDATION_MESSAGES.forbidden
          : VALIDATION_MESSAGES.generic,
        field: "form",
      };
    }

    const postId = post?.id as string | undefined;
    if (!postId) {
      return { ok: false, error: VALIDATION_MESSAGES.generic, field: "form" };
    }

    if (!wholeRoom) {
      const { error: linksError } = await supabase
        .from("post_children")
        .insert(
          audienceChildIds.map((childId) => ({
            post_id: postId,
            child_id: childId,
          })),
        );

      if (linksError) {
        return {
          ok: false,
          error: isForbiddenError(linksError)
            ? VALIDATION_MESSAGES.forbidden
            : VALIDATION_MESSAGES.generic,
          field: "form",
        };
      }
    }

    revalidatePath("/");
    return { ok: true, id: postId, skippedPhotos: 0 };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : VALIDATION_MESSAGES.generic;
    return {
      ok: false,
      error: isForbiddenError({ message })
        ? VALIDATION_MESSAGES.forbidden
        : VALIDATION_MESSAGES.generic,
      field: "form",
    };
  }
}
