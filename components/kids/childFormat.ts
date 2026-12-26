import type { AvatarTone, Child } from "@/data/mock";

const spanishMonths = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

export const avatarToneOrder: AvatarTone[] = ["sky", "rose", "mint", "sun", "lilac"];

export function parseLocalDate(isoDate: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(isoDate);
  if (!match) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);

  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

export function getTodayIsoDate(today = new Date()): string {
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function calculateAge(isoDate: string, today = new Date()): number {
  const birthDate = parseLocalDate(isoDate);
  if (!birthDate) {
    return 0;
  }

  let age = today.getFullYear() - birthDate.getFullYear();
  const monthDiff = today.getMonth() - birthDate.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
    age -= 1;
  }

  return Math.max(0, age);
}

export function formatBirthDateLabel(isoDate: string): string {
  const date = parseLocalDate(isoDate);
  if (!date) {
    return isoDate;
  }

  return `${date.getDate()} ${spanishMonths[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatJoinedLabel(today = new Date()): string {
  return `${spanishMonths[today.getMonth()]} ${today.getFullYear()}`;
}

export function formatJoinedDateLabel(isoDate: string): string {
  const date = parseLocalDate(isoDate);
  if (!date) {
    return isoDate;
  }

  return `${spanishMonths[date.getMonth()]} ${date.getFullYear()}`;
}

export function slugifyChildName(name: string): string {
  return (
    name
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "nino"
  );
}

export function buildChildId(name: string, existingChildren: Child[]): string {
  const base = slugifyChildName(name);

  const usedIds = new Set(existingChildren.map((child) => child.id));
  if (!usedIds.has(base)) {
    return base;
  }

  let suffix = 2;
  while (usedIds.has(`${base}-${suffix}`)) {
    suffix += 1;
  }

  return `${base}-${suffix}`;
}

export function normalizeAllergyTags(input: string | string[]): string[] {
  const parts = Array.isArray(input) ? input : input.split(",");
  const seen = new Set<string>();
  const tags: string[] = [];

  for (const part of parts) {
    const tag = part.trim().toLocaleUpperCase("es").replace(/\s+/g, " ");
    if (!tag || seen.has(tag)) {
      continue;
    }
    seen.add(tag);
    tags.push(tag);
  }

  return tags;
}

export function nextAvatarTone(existingChildren: Child[]): AvatarTone {
  return avatarToneOrder[existingChildren.length % avatarToneOrder.length];
}
