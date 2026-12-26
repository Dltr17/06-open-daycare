export type UserRole = "staff" | "parent" | "admin";

export interface AppUser {
  id: string;
  fullName: string;
  role: UserRole;
  initial: string;
  daycare: { id: string; name: string };
}

const USER_ROLE_LABELS: Record<UserRole, string> = {
  staff: "Maestra",
  parent: "Familia",
  admin: "Administración",
};

export function formatUserRole(role: UserRole): string {
  return USER_ROLE_LABELS[role];
}

export function formatUserInitial(fullName: string): string {
  const trimmedName = fullName.trim();
  if (!trimmedName) {
    return "?";
  }

  const firstCharacter = Array.from(trimmedName)[0];
  return firstCharacter ? firstCharacter.toLocaleUpperCase("es") : "?";
}
