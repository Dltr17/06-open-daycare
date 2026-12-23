import { currentUser, navItems } from "@/data/mock";
import { Brand } from "./Brand";
import {
  BellIcon,
  ChildrenIcon,
  CloseIcon,
  HomeIcon,
  LogoutIcon,
  PlusIcon,
  UserIcon,
} from "./icons";

const navIcons = [HomeIcon, ChildrenIcon, BellIcon, UserIcon];

interface SidebarContentProps {
  onClose?: () => void;
}

export function SidebarContent({ onClose }: SidebarContentProps) {
  return (
    <>
      <div className="flex items-center px-2 pt-1 pb-[22px]">
        <a href="#" className="flex items-center">
          <Brand />
        </a>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar menú"
            className="ml-auto flex h-8 w-8 items-center justify-center rounded-[10px] bg-cream text-soft"
          >
            <CloseIcon />
          </button>
        ) : null}
      </div>

      <a
        href="#"
        className="mb-[18px] flex w-full items-center justify-center gap-2 rounded-[14px] bg-[linear-gradient(180deg,#F4977E,#EE8164)] p-3 text-[14.5px] font-extrabold text-white shadow-[0_8px_18px_-8px_rgba(238,129,100,0.75)]"
      >
        <PlusIcon />
        Nueva publicación
      </a>

      <nav className="flex flex-1 flex-col gap-1">
        {navItems.map((item, index) => {
          const Icon = navIcons[index] ?? HomeIcon;

          return (
            <a
              key={item.label}
              href="#"
              className={`flex items-center gap-3 rounded-[12px] px-3 py-[11px] text-[14.5px] ${
                item.active
                  ? "bg-nav-active font-extrabold text-accent"
                  : "bg-transparent font-semibold text-nav"
              }`}
            >
              <Icon />
              {item.label}
            </a>
          );
        })}
      </nav>

      <div className="mt-2.5 border-t border-line pt-3.5">
        <div className="flex items-center gap-[11px] px-2 py-1.5">
          <div className="flex h-[38px] w-[38px] flex-none items-center justify-center rounded-full bg-avatar font-display text-[16px] font-semibold text-white">
            {currentUser.initial}
          </div>
          <div className="min-w-0 flex-1">
            <div className="text-[14px] font-extrabold text-ink">
              {currentUser.name}
            </div>
            <div className="text-[12px] text-muted">{currentUser.role}</div>
          </div>
          <a
            href="#"
            title="Cerrar sesión"
            className="flex h-8 w-8 flex-none items-center justify-center rounded-[10px] bg-cream text-soft"
          >
            <LogoutIcon />
          </a>
        </div>
      </div>
    </>
  );
}

export function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh w-[248px] flex-none flex-col border-r border-line bg-surface px-4 py-6 lg:flex">
      <SidebarContent />
    </aside>
  );
}
