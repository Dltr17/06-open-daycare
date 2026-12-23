import { invitation } from "@/data/mock";

interface InviteCardProps {
  className?: string;
}

export function InviteCard({ className = "" }: InviteCardProps) {
  return (
    <div
      className={`flex items-center gap-[14px] rounded-[16px] border-[1.5px] border-[#EADFD0] bg-white px-4 py-[14px] ${className}`}
    >
      <div className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[#A9D9E8] font-display text-[19px] font-semibold text-[#1F7A93]">
        {invitation.initial}
      </div>
      <div>
        <div className="text-[13px] text-soft">Te invitaron a seguir a</div>
        <div className="font-display text-[17px] font-semibold text-ink">
          {invitation.childName} · {invitation.roomName}
        </div>
      </div>
    </div>
  );
}
