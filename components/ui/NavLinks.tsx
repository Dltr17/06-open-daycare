"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { navItems } from "@/data/mock";
import type { UserRole } from "@/utils/user";
import { BellIcon, ChildrenIcon, HomeIcon, UserIcon } from "./icons";

const navIcons = [HomeIcon, ChildrenIcon, BellIcon, UserIcon];

const navEntries = navItems.map((item, index) => ({
  item,
  Icon: navIcons[index] ?? HomeIcon,
}));

const parentNavEntries = navEntries.filter(
  ({ item }) => item.href === "/" || item.href === "/kids",
);

function NavList({
  pathname,
  role,
}: {
  pathname: string | null;
  role: UserRole;
}) {
  const entries =
    role === "staff" || role === "admin" ? navEntries : parentNavEntries;

  return (
    <nav className="flex flex-1 flex-col gap-1">
      {entries.map(({ item, Icon }) => {
        const isActive =
          pathname !== null &&
          item.href !== "#" &&
          (pathname === item.href ||
            (item.href === "/" && pathname.startsWith("/posts")) ||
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

export function NavLinks({ role }: { role: UserRole }) {
  const pathname = usePathname();

  return <NavList pathname={pathname} role={role} />;
}

export function NavLinksFallback({ role }: { role: UserRole }) {
  return <NavList pathname={null} role={role} />;
}
