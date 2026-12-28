interface InviteCardProps {
  childName: string;
  roomName: string;
  className?: string;
}

export function InviteCard({
  childName,
  roomName,
  className = "",
}: InviteCardProps) {
  const initial =
    Array.from(childName.trim())[0]?.toLocaleUpperCase("es") ?? "?";

  return (
    <div
      className={`flex items-center gap-[14px] rounded-[16px] border-[1.5px] border-[#EADFD0] bg-white px-4 py-[14px] ${className}`}
    >
      <div className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[#A9D9E8] font-display text-[19px] font-semibold text-[#1F7A93]">
        {initial}
      </div>
      <div>
        <div className="text-[13px] text-soft">Te invitaron a seguir a</div>
        <div className="font-display text-[17px] font-semibold text-ink">
          {childName} · {roomName}
        </div>
      </div>
    </div>
  );
}
