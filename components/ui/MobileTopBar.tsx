"use client";

import { useState } from "react";
import { currentUser } from "@/data/mock";
import { Brand } from "./Brand";
import { MobileDrawer } from "./MobileDrawer";
import { MenuIcon } from "./icons";

export function MobileTopBar() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <header className="sticky top-0 z-40 flex items-center gap-3 border-b border-line bg-surface px-4 py-3 lg:hidden">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Abrir menú"
          aria-expanded={open}
          aria-controls="mobile-drawer"
          className="flex h-10 w-10 flex-none items-center justify-center rounded-[12px] bg-cream text-nav"
        >
          <MenuIcon />
        </button>
        <Brand compact />
        <div className="ml-auto flex h-9 w-9 flex-none items-center justify-center rounded-full bg-avatar font-display text-[15px] font-semibold text-white">
          {currentUser.initial}
        </div>
      </header>
      <MobileDrawer open={open} onClose={() => setOpen(false)} />
    </>
  );
}
