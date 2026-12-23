import { rooms, type Child } from "@/data/mock";
import { childAvatarToneStyles } from "./avatarTones";

interface ChildProfileHeaderProps {
  child: Child;
}

export function ChildProfileHeader({ child }: ChildProfileHeaderProps) {
  const childRoom = rooms.find((room) => room.id === child.roomId);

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
          {child.age} años · {childRoom?.name}
        </p>
      </div>
      <a
        href="#"
        className="flex-none rounded-[12px] border-[1.5px] border-line bg-surface px-4 py-[9px] text-[14px] font-bold text-nav"
      >
        Editar
      </a>
    </div>
  );
}
