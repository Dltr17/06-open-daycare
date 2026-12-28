import { cache } from "react";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { formatUserInitial, type AppUser, type UserRole } from "@/utils/user";
import { createClient } from "./server";

export interface AuthUser {
  id: string;
  email: string | null;
}

interface UserProfileRow {
  full_name: string;
  role: UserRole;
  daycare_id: string;
  daycares: { id: string; name: string } | null;
}

function getFallbackFullName(authUser: AuthUser): string {
  const localPart = authUser.email?.split("@")[0]?.trim();
  return localPart || "Usuario";
}

function buildDegradedAppUser(authUser: AuthUser): AppUser {
  const fullName = getFallbackFullName(authUser);

  return {
    id: authUser.id,
    fullName,
    role: "parent",
    initial: formatUserInitial(fullName),
    daycare: { id: "", name: "" },
  };
}

export const getCurrentUser = cache(async (): Promise<AuthUser | null> => {
  await io();
  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (!claims) {
    return null;
  }

  return {
    id: claims.sub,
    email: claims.email ?? null,
  };
});

export async function requireAuth(): Promise<AuthUser> {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login");
  }

  return user;
}

export const getAppUser = cache(async (): Promise<AppUser | null> => {
  await io();
  const authUser = await getCurrentUser();

  if (!authUser) {
    return null;
  }

  const cookieStore = await cookies();
  const supabase = createClient(cookieStore);
  const { data } = await supabase
    .from("users")
    .select("full_name, role, daycare_id, daycares(id, name)")
    .eq("id", authUser.id)
    .maybeSingle();

  const row = data as unknown as UserProfileRow | null;
  if (!row || !row.daycares) {
    return buildDegradedAppUser(authUser);
  }

  return {
    id: authUser.id,
    fullName: row.full_name,
    role: row.role,
    initial: formatUserInitial(row.full_name),
    daycare: {
      id: row.daycares.id,
      name: row.daycares.name,
    },
  };
});

export async function requireAppUser(): Promise<AppUser> {
  const authUser = await requireAuth();
  const appUser = await getAppUser();

  return appUser ?? buildDegradedAppUser(authUser);
}

export function isStaffRole(role: UserRole): boolean {
  return role === "staff" || role === "admin";
}
