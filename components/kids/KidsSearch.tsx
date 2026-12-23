"use client";

import { useState } from "react";
import { SearchIcon } from "@/components/ui/icons";
import { children, room } from "@/data/mock";
import { ChildCard } from "./ChildCard";

export function KidsSearch() {
  const [query, setQuery] = useState("");
  const normalizedQuery = query.trim().toLocaleLowerCase("es");
  const filteredChildren = normalizedQuery
    ? children.filter((child) =>
        child.name.toLocaleLowerCase("es").includes(normalizedQuery),
      )
    : children;
  const visibleCount = normalizedQuery
    ? filteredChildren.length
    : room.children;

  return (
    <>
      <div className="mb-[22px] flex items-center gap-[11px] rounded-[14px] border border-line bg-surface px-4 py-3">
        <SearchIcon className="flex-none text-[#B0A290]" />
        <input
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Buscar niño…"
          aria-label="Buscar niño"
          className="min-w-0 flex-1 border-none bg-transparent text-[15px] text-ink placeholder:text-[#B6A99B] focus:outline-none"
        />
      </div>

      <div className="mb-[14px] flex items-center gap-3">
        <span className="text-[12.5px] font-extrabold tracking-[0.8px] text-ink">
          {room.name.toUpperCase()}
        </span>
        <span className="text-[13px] text-muted">
          {visibleCount === 1 ? "1 niño" : `${visibleCount} niños`}
        </span>
        <span className="h-px flex-1 bg-divider" />
      </div>

      {filteredChildren.length > 0 ? (
        <div className="grid grid-cols-1 gap-[14px] sm:grid-cols-2">
          {filteredChildren.map((child) => (
            <ChildCard key={child.id} child={child} />
          ))}
        </div>
      ) : (
        <p className="m-0 rounded-[18px] border border-dashed border-[#DBCDBA] bg-surface px-6 py-10 text-center text-[14.5px] text-soft">
          No encontramos niños con ese nombre.
        </p>
      )}
    </>
  );
}
