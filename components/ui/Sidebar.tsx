import { Suspense } from "react";
import { formatUserRole, type AppUser } from "@/utils/user";
import { NewPostButton } from "@/components/home/NewPostButton";
import { Brand } from "./Brand";
import { LogoutButton } from "./LogoutButton";
import { NavLinks, NavLinksFallback } from "./NavLinks";
import { CloseIcon } from "./icons";

interface SidebarContentProps {
  user: AppUser;
  onClose?: () => void;
  onNewPostOpen?: () => void;
}

export function SidebarContent({
  user,
  onClose,
  onNewPostOpen,
}: SidebarContentProps) {
  const canManage = user.role === "staff" || user.role === "admin";
  const handleBeforeOpen =
    onClose || onNewPostOpen
      ? () => {
          onNewPostOpen?.();
          onClose?.();
        }
      : undefined;

  return (
    <>
      <div className="flex items-center px-2 pt-1 pb-[22px]">
        <a href="#" className="flex min-w-0 items-center">
          <Brand daycareName={user.daycare.name} />
        </a>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú"
            className="ml-auto flex h-8 w-8 flex-none items-center justify-center rounded-[10px] bg-cream text-soft"
          >
            <CloseIcon />
          </button>
        ) : null}
      </div>

      {canManage ? <NewPostButton onBeforeOpen={handleBeforeOpen} /> : null}

      <Suspense fallback={<NavLinksFallback role={user.role} />}>
        <NavLinks role={user.role} />
      </Suspense>

      <div className="mt-2.5 border-t border-line pt-3.5">
        <div className="flex items-center gap-[11px] px-2 py-1.5">
          <div className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-full bg-avatar font-display text-[16px] font-semibold text-white">
            {user.initial}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-[14px] font-extrabold text-ink">
              {user.fullName}
            </div>
            <div className="truncate text-[12px] text-muted">
              {formatUserRole(user.role)}
            </div>
          </div>
          <LogoutButton />
        </div>
      </div>
    </>
  );
}

interface SidebarProps {
  user: AppUser;
}

export function Sidebar({ user }: SidebarProps) {
  return (
    <aside className="sticky top-0 hidden h-dvh w-[248px] flex-none flex-col border-r border-line bg-surface px-4 py-6 lg:flex">
      <SidebarContent user={user} />
    </aside>
  );
}
