import type { Child } from "@/data/mock";
import { childAvatarToneStyles } from "./avatarTones";
import type { KidsRoom } from "./childMapper";

interface ChildProfileHeaderProps {
  child: Child;
  room: KidsRoom;
  canManage: boolean;
}

export function ChildProfileHeader({
  child,
  room,
  canManage,
}: ChildProfileHeaderProps) {
  return (
    <div className="flex flex-wrap items-center gap-[18px]">
      <div
        className={`flex h-[84px] w-[84px] flex-none items-center justify-center rounded-full font-display text-[34px] font-semibold ${childAvatarToneStyles[child.avatarTone]}`}
      >
        {child.initial}
      </div>
      <div className="min-w-0 flex-1">
        <h1 className="m-0 font-display text-[28px] font-semibold text-ink">
          {child.name}
        </h1>
        <p className="m-0 mt-[3px] text-[15px] text-soft">
          {child.age} años · {room.name}
        </p>
      </div>
      {canManage ? (
        <a
          href="#"
          className="flex-none rounded-[12px] border-[1.5px] border-line bg-surface px-4 py-[9px] text-[14px] font-bold text-nav"
        >
          Editar
        </a>
      ) : null}
    </div>
  );
}
