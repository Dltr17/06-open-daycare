"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navItems } from "@/data/mock";
import { BellIcon, ChildrenIcon, HomeIcon, UserIcon } from "./icons";

const navIcons = [HomeIcon, ChildrenIcon, BellIcon, UserIcon];

function NavList({ pathname }: { pathname: string | null }) {
  return (
    <nav className="flex flex-1 flex-col gap-1">
      {navItems.map((item, index) => {
        const Icon = navIcons[index] ?? HomeIcon;
        const isActive =
          pathname !== null &&
          item.href !== "#" &&
          (pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href)));

        return (
          <Link
            key={item.label}
            href={item.href}
            aria-current={isActive ? "page" : undefined}
            className={`flex items-center gap-3 rounded-[12px] px-3 py-[11px] text-[14.5px] ${
              isActive
                ? "bg-nav-active font-extrabold text-accent"
                : "bg-transparent font-semibold text-nav"
            }`}
          >
            <Icon />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function NavLinks() {
  const pathname = usePathname();

  return <NavList pathname={pathname} />;
}

export function NavLinksFallback() {
  return <NavList pathname={null} />;
}
