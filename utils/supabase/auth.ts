import { cache } from "react";
import { cookies } from "next/headers";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "./server";

export interface AuthUser {
  id: string;
  email: string | null;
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
