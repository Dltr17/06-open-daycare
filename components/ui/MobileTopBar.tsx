"use client";

import { useEffect, useRef, useState } from "react";
import type { AppUser } from "@/utils/user";
import { useSubscribeToCreatePostClose } from "@/components/home/PostComposerProvider";
import { Brand } from "./Brand";
import { MobileDrawer } from "./MobileDrawer";
import { MenuIcon } from "./icons";

interface MobileTopBarProps {
  user: AppUser;
}

export function MobileTopBar({ user }: MobileTopBarProps) {
  const [open, setOpen] = useState(false);
  const subscribeToCreatePostClose = useSubscribeToCreatePostClose();
  const shouldReopenDrawerRef = useRef(false);
  const shouldFocusNewPostRef = useRef(false);

  useEffect(
    () =>
      subscribeToCreatePostClose(() => {
        if (!shouldReopenDrawerRef.current) {
          return;
        }
        shouldReopenDrawerRef.current = false;
        shouldFocusNewPostRef.current = true;
        setOpen(true);
      }),
    [subscribeToCreatePostClose],
  );

  useEffect(() => {
    if (!open || !shouldFocusNewPostRef.current) {
      return;
    }
    shouldFocusNewPostRef.current = false;
    const newPostButton = Array.from(
      document.querySelectorAll<HTMLButtonElement>("#mobile-drawer button"),
    ).find((button) => button.textContent?.includes("Nueva publicación"));
    newPostButton?.focus();
  }, [open]);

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
        <div className="min-w-0 flex-1">
          <Brand compact daycareName={user.daycare.name} />
        </div>
        <div className="ml-auto flex h-9 w-9 flex-none items-center justify-center rounded-full bg-avatar font-display text-[15px] font-semibold text-white">
          {user.initial}
        </div>
      </header>
      <MobileDrawer
        user={user}
        open={open}
        onClose={() => setOpen(false)}
        onNewPostOpen={() => {
          shouldReopenDrawerRef.current = true;
        }}
      />
    </>
  );
}
