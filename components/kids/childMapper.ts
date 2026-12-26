import { children as mockChildren, type Child } from "@/data/mock";
import type { ChildRow, KidsRoomRow } from "@/utils/supabase/kids";
import {
  avatarToneOrder,
  calculateAge,
  formatBirthDateLabel,
  formatJoinedDateLabel,
  normalizeAllergyTags,
} from "./childFormat";

export interface KidsRoom {
  id: string;
  name: string;
  shortName: string;
}

export interface KidsSection {
  room: KidsRoom;
  children: Child[];
}

const FIXED_ROOM_ORDER = ["Sala Soles", "Sala Lunas", "Sala Estrellas"];

function hashId(id: string): number {
  let hash = 0;
  for (let index = 0; index < id.length; index += 1) {
    hash = (hash * 31 + id.charCodeAt(index)) >>> 0;
  }
  return hash;
}

function getRoomOrderIndex(name: string): number {
  const index = FIXED_ROOM_ORDER.indexOf(name);
  return index === -1 ? FIXED_ROOM_ORDER.length : index;
}

export function mapKidsRoomRow(row: KidsRoomRow): KidsRoom {
  const shortName = row.name.replace(/^Sala\s+/i, "").trim();
  return {
    id: row.id,
    name: row.name,
    shortName: shortName || row.name,
  };
}

export function sortKidsRoomRows(rows: KidsRoomRow[]): KidsRoom[] {
  return [...rows]
    .sort((first, second) => {
      const rankDiff =
        getRoomOrderIndex(first.name) - getRoomOrderIndex(second.name);
      if (rankDiff !== 0) {
        return rankDiff;
      }
      return first.name.localeCompare(second.name, "es");
    })
    .map(mapKidsRoomRow);
}

export function sortChildRows(rows: ChildRow[]): ChildRow[] {
  return [...rows].sort((first, second) =>
    first.full_name.localeCompare(second.full_name, "es"),
  );
}

export function mapChildRow(row: ChildRow): Child {
  const mockChild = mockChildren.find((item) => item.name === row.full_name);
  const medicalNotes = row.medical_notes?.trim();
  const trimmedName = row.full_name.trim();
  const initial =
    Array.from(trimmedName)[0]?.toLocaleUpperCase("es") || "?";

  return {
    id: row.id,
    // `Child.roomId` is typed as the mock RoomId, but real rows carry the room UUID.
    roomId: row.room_id as Child["roomId"],
    name: row.full_name,
    initial,
    age: calculateAge(row.birth_date),
    avatarTone: avatarToneOrder[hashId(row.id) % avatarToneOrder.length],
    allergies: normalizeAllergyTags(row.allergy_tags ?? []),
    birthDateLabel: formatBirthDateLabel(row.birth_date),
    joinedLabel: formatJoinedDateLabel(row.enrolled_at),
    ...(mockChild?.allergyNote ? { allergyNote: mockChild.allergyNote } : {}),
    ...(medicalNotes ? { medicalNotes } : {}),
    parents: mockChild ? [...mockChild.parents] : [],
  };
}

export function groupKidsByRoom(
  rooms: KidsRoom[],
  children: Child[],
): KidsSection[] {
  return rooms.map((room) => ({
    room,
    children: children.filter((child) => child.roomId === room.id),
  }));
}
