import { cache } from "react";
import { cookies } from "next/headers";
import { io } from "next/cache";
import type { AvatarTone, Child, LinkedParent } from "@/data/mock";
import {
  mapChildRow,
  mapKidsRoomRow,
  sortChildRows,
  sortKidsRoomRows,
  type KidsRoom,
} from "@/components/kids/childMapper";
import { relationFromDb } from "@/components/kids/parentFormat";
import { requireAuth } from "./auth";
import { createClient } from "./server";

export interface KidsRoomRow {
  id: string;
  name: string;
  daycare_id: string;
}

export interface ChildRow {
  id: string;
  room_id: string;
  full_name: string;
  birth_date: string;
  enrolled_at: string;
  medical_notes: string | null;
  allergy_tags: string[];
}

export interface ChildProfileRow extends ChildRow {
  rooms: { id: string; name: string } | null;
}

export interface ChildProfileData {
  child: Child;
  room: KidsRoom;
  parents: LinkedParent[];
}

export interface KidsData {
  rooms: KidsRoom[];
  children: Child[];
}

interface ParentChildRow {
  child_id: string;
  parent_id: string;
  relationship: string;
  created_at: string;
  users: { full_name: string; status: string } | null;
}

interface InvitationRow {
  id: string;
  child_id: string;
  full_name: string;
  email: string;
  relationship: string;
  code: string;
  status: string;
  expires_at: string;
  created_at: string;
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const PARENT_AVATAR_TONES: AvatarTone[] = [
  "sky",
  "rose",
  "mint",
  "sun",
  "lilac",
];

function hashId(id: string): number {
  let hash = 0;
  for (let index = 0; index < id.length; index += 1) {
    hash = (hash * 31 + id.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function parentAvatarTone(id: string): AvatarTone {
  return PARENT_AVATAR_TONES[hashId(id) % PARENT_AVATAR_TONES.length];
}

function parentInitial(name: string): string {
  return Array.from(name.trim())[0]?.toLocaleUpperCase("es") ?? "?";
}

async function getParentsByChildIds(
  supabase: ReturnType<typeof createClient>,
  childIds: string[],
): Promise<Map<string, LinkedParent[]>> {
  const parentsByChild = new Map<string, LinkedParent[]>();
  if (childIds.length === 0) {
    return parentsByChild;
  }

  const [linksResult, invitationsResult] = await Promise.all([
    supabase
      .from("parent_children")
      .select("child_id, parent_id, relationship, created_at, users(full_name, status)")
      .in("child_id", childIds),
    supabase
      .from("invitations")
      .select(
        "id, child_id, full_name, email, relationship, code, status, expires_at, created_at",
      )
      .in("child_id", childIds)
      .eq("status", "pending")
      .gt("expires_at", new Date().toISOString()),
  ]);

  if (linksResult.error) {
    throw new Error(`Failed to load linked parents: ${linksResult.error.message}`);
  }
  if (invitationsResult.error) {
    throw new Error(`Failed to load invitations: ${invitationsResult.error.message}`);
  }

  const activeParents = ((linksResult.data ?? []) as unknown as ParentChildRow[])
    .filter((row) => row.users?.status === "active")
    .sort((first, second) => first.created_at.localeCompare(second.created_at));

  for (const row of activeParents) {
    const name = row.users?.full_name?.trim();
    if (!name) {
      continue;
    }
    const parent: LinkedParent = {
      id: row.parent_id,
      name,
      initial: parentInitial(name),
      relation: relationFromDb(row.relationship),
      status: "active",
      avatarTone: parentAvatarTone(name),
    };
    const list = parentsByChild.get(row.child_id) ?? [];
    list.push(parent);
    parentsByChild.set(row.child_id, list);
  }

  const pendingParents = ((invitationsResult.data ?? []) as unknown as InvitationRow[])
    .sort((first, second) => first.created_at.localeCompare(second.created_at));

  for (const row of pendingParents) {
    const name = row.full_name.trim();
    if (!name) {
      continue;
    }
    const parent: LinkedParent = {
      id: row.id,
      name,
      initial: parentInitial(name),
      relation: relationFromDb(row.relationship),
      status: "pending",
      avatarTone: parentAvatarTone(name),
      email: row.email,
      invitationCode: row.code,
    };
    const list = parentsByChild.get(row.child_id) ?? [];
    list.push(parent);
    parentsByChild.set(row.child_id, list);
  }

  return parentsByChild;
}

export const getChildProfile = cache(
  async (id: string): Promise<ChildProfileData | null> => {
    if (!UUID_PATTERN.test(id)) {
      return null;
    }

    await io();
    await requireAuth();
    const cookieStore = await cookies();
    const supabase = createClient(cookieStore);

    const { data, error } = await supabase
      .from("childrens")
      .select(
        "id, room_id, full_name, birth_date, enrolled_at, medical_notes, allergy_tags, rooms(id, name)",
      )
      .eq("id", id)
      .maybeSingle();

    if (error) {
      throw new Error(`Failed to load child: ${error.message}`);
    }

    const row = data as ChildProfileRow | null;
    if (!row?.rooms) {
      return null;
    }

    const parentsByChild = await getParentsByChildIds(supabase, [row.id]);

    return {
      child: mapChildRow(row),
      // The embedded relation only selects id and name, which is all mapKidsRoomRow uses.
      room: mapKidsRoomRow(row.rooms as KidsRoomRow),
      parents: parentsByChild.get(row.id) ?? [],
    };
  },
);

export const getKidsData = cache(async (): Promise<KidsData> => {
  await io();
  await requireAuth();
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);

  const [roomsResult, childrenResult] = await Promise.all([
    supabase.from("rooms").select("id, name, daycare_id"),
    supabase
      .from("childrens")
      .select(
        "id, room_id, full_name, birth_date, enrolled_at, medical_notes, allergy_tags",
      ),
  ]);

  if (roomsResult.error) {
    throw new Error(`Failed to load rooms: ${roomsResult.error.message}`);
  }
  if (childrenResult.error) {
    throw new Error(`Failed to load children: ${childrenResult.error.message}`);
  }

  const roomRows = (roomsResult.data ?? []) as KidsRoomRow[];
  const childRows = sortChildRows((childrenResult.data ?? []) as ChildRow[]);
  const parentsByChild = await getParentsByChildIds(
    supabase,
    childRows.map((row) => row.id),
  );

  return {
    rooms: sortKidsRoomRows(roomRows),
    children: childRows.map((row) => ({
      ...mapChildRow(row),
      parents: parentsByChild.get(row.id) ?? [],
    })),
  };
});
