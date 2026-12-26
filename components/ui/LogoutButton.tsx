"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/utils/supabase/client";
import { LogoutIcon } from "./icons";

export function LogoutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function handleLogout() {
    if (pending) return;

    setPending(true);

    const supabase = createClient();
    const { error } = await supabase.auth.signOut();

    if (error) {
      setPending(false);
      return;
    }

    router.replace("/login");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={pending}
      aria-busy={pending}
      title="Cerrar sesión"
      aria-label="Cerrar sesión"
      className="flex h-8 w-8 flex-none cursor-pointer items-center justify-center rounded-[10px] bg-cream text-soft disabled:cursor-not-allowed disabled:opacity-60"
    >
      <LogoutIcon />
    </button>
  );
}
