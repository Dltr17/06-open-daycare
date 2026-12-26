"use client";

import { useEffect } from "react";
import type { AppUser } from "@/utils/user";
import { SidebarContent } from "./Sidebar";

interface MobileDrawerProps {
  user: AppUser;
  open: boolean;
  onClose: () => void;
  onNewPostOpen?: () => void;
}

export function MobileDrawer({
  user,
  open,
  onClose,
  onNewPostOpen,
}: MobileDrawerProps) {
  useEffect(() => {
    if (!open) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, onClose]);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <button
        type="button"
        aria-label="Cerrar menú"
        onClick={onClose}
        className="absolute inset-0 bg-ink/35"
      />
      <div
        id="mobile-drawer"
        role="dialog"
        aria-modal="true"
        aria-label="Navegación"
        className="absolute inset-y-0 left-0 flex w-[280px] max-w-[85vw] flex-col bg-surface px-4 py-6 shadow-[0_20px_50px_-20px_rgba(63,54,46,0.45)]"
      >
        <SidebarContent
          user={user}
          onClose={onClose}
          onNewPostOpen={onNewPostOpen}
        />
      </div>
    </div>
  );
}
