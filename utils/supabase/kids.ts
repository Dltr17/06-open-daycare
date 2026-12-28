import { cache } from "react";
import { cookies } from "next/headers";
import { io } from "next/cache";
import type { Child } from "@/data/mock";
import {
  mapChildRow,
  mapKidsRoomRow,
  sortChildRows,
  sortKidsRoomRows,
  type KidsRoom,
} from "@/components/kids/childMapper";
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
}

export interface KidsData {
  rooms: KidsRoom[];
  children: Child[];
}

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

    return {
      child: mapChildRow(row),
      // The embedded relation only selects id and name, which is all mapKidsRoomRow uses.
      room: mapKidsRoomRow(row.rooms as KidsRoomRow),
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

  return {
    rooms: sortKidsRoomRows(roomRows),
    children: childRows.map(mapChildRow),
  };
});
