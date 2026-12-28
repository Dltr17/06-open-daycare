import { cache } from "react";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { formatAudience } from "@/components/home/postFormat";
import type { PostKind } from "@/data/mock";
import { requireAppUser } from "./auth";
import { createClient } from "./server";

export type { PostKind };

export interface FeedPhoto {
  id: string;
  url: string;
  position: number;
  width: number | null;
  height: number | null;
}

export interface FeedPost {
  id: string;
  kind: PostKind;
  authorName: string;
  authorInitial: string;
  time: string;
  roomName: string | null;
  audience: string;
  body: string;
  photos: FeedPhoto[];
  authorIsCurrentUser: boolean;
}

export interface PostPhotoData {
  post: FeedPost;
  photo: FeedPhoto;
}

interface PostRow {
  id: string;
  author_id: string;
  room_id: string | null;
  type: PostKind;
  body: string;
  published_at: string;
  users: { full_name: string } | null;
  rooms: { id: string; name: string } | null;
  post_children: Array<{
    child_id: string;
    childrens: { id: string; full_name: string } | null;
  }> | null;
  post_photos: Array<{
    id: string;
    url: string;
    position: number;
    width: number | null;
    height: number | null;
  }> | null;
}

type SupabaseClient = ReturnType<typeof createClient>;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SIGNED_URL_TTL_SECONDS = 3600;
const POST_SELECT =
  "id, author_id, room_id, type, body, published_at, users(full_name), rooms(id, name), post_children(child_id, childrens(id, full_name)), post_photos(id, url, position, width, height)";

function formatLocalTime(publishedAt: string): string {
  const date = new Date(publishedAt);
  return `${String(date.getHours()).padStart(2, "0")}:${String(date.getMinutes()).padStart(2, "0")}`;
}

function getAuthorInitial(fullName: string): string {
  return Array.from(fullName.trim())[0]?.toLocaleUpperCase("es") ?? "?";
}

async function toFeedPost(
  row: PostRow,
  supabase: SupabaseClient,
  currentUserId: string,
): Promise<FeedPost> {
  const photoRows = [...(row.post_photos ?? [])].sort(
    (first, second) => first.position - second.position,
  );
  // Keep rows whose signature fails with an empty `url` so the UI can render
  // the dotted fallback instead of silently hiding the photo.
  const signedPhotos = await Promise.all(
    photoRows.map(async (photo): Promise<FeedPhoto> => {
      const { data, error } = await supabase.storage
        .from("post-photos")
        .createSignedUrl(photo.url, SIGNED_URL_TTL_SECONDS);

      return {
        id: photo.id,
        url: error ? "" : (data?.signedUrl ?? ""),
        position: photo.position,
        width: photo.width,
        height: photo.height,
      };
    }),
  );

  // `getKidsData()` orders children by full name; keep the same order for audience labels.
  const audienceChildren = (row.post_children ?? [])
    .map((link) => link.childrens)
    .filter(
      (child): child is { id: string; full_name: string } => Boolean(child),
    )
    .sort((first, second) =>
      first.full_name.localeCompare(second.full_name, "es"),
    );
  const authorName = row.users?.full_name?.trim() || "Equipo Sala Soles";

  return {
    id: row.id,
    kind: row.type,
    authorName,
    authorInitial: getAuthorInitial(authorName),
    time: formatLocalTime(row.published_at),
    roomName: row.rooms?.name ?? null,
    audience: formatAudience(
      audienceChildren.map((child) => ({
        id: child.id,
        name: child.full_name,
      })),
      {
        wholeRoom: audienceChildren.length === 0,
        audienceChildIds: audienceChildren.map((child) => child.id),
      },
    ),
    body: row.body,
    photos: signedPhotos,
    authorIsCurrentUser: row.author_id === currentUserId,
  };
}

export const getPostsData = cache(async (): Promise<FeedPost[]> => {
  await io();
  const user = await requireAppUser();
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const { data, error } = await supabase
    .from("posts")
    .select(POST_SELECT)
    .order("published_at", { ascending: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Failed to load posts: ${error.message}`);
  }

  const rows = (data ?? []) as unknown as PostRow[];
  return Promise.all(
    rows.map((row) => toFeedPost(row, supabase, user.id)),
  );
});

export const getPostById = cache(
  async (id: string): Promise<FeedPost | null> => {
    if (!UUID_PATTERN.test(id)) {
      return null;
    }

    await io();
    const user = await requireAppUser();
    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);

    const { data, error } = await supabase
      .from("posts")
      .select(POST_SELECT)
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to load post: ${error.message}`);
    }

    const row = data as unknown as PostRow | null;
    if (!row) {
      return null;
    }

    return toFeedPost(row, supabase, user.id);
  },
);

export const getPostPhoto = cache(
  async (postId: string, photoId: string): Promise<PostPhotoData | null> => {
    if (!UUID_PATTERN.test(postId) || !UUID_PATTERN.test(photoId)) {
      return null;
    }

    const post = await getPostById(postId);
    if (!post) {
      return null;
    }

    const photo = post.photos.find((item) => item.id === photoId);
    return photo ? { post, photo } : null;
  },
);
