import { rooms, type Child } from "@/data/mock";

interface ChildInfoCardProps {
  child: Child;
}

interface InfoRowProps {
  label: string;
  value: string;
  bordered?: boolean;
}

function InfoRow({ label, value, bordered = false }: InfoRowProps) {
  return (
    <div
      className={`flex justify-between gap-4 px-[18px] py-[15px] ${
        bordered ? "border-b border-post-line" : ""
      }`}
    >
      <span className="text-[14.5px] text-soft">{label}</span>
      <span className="text-right text-[14.5px] font-extrabold text-ink">
        {value}
      </span>
    </div>
  );
}

export function ChildInfoCard({ child }: ChildInfoCardProps) {
  const childRoom = rooms.find((room) => room.id === child.roomId);

  return (
    <div className="overflow-hidden rounded-[16px] border border-line bg-surface">
      <InfoRow
        label="Fecha de nacimiento"
        value={child.birthDateLabel}
        bordered
      />
      <InfoRow label="Sala" value={childRoom?.shortName ?? ""} bordered />
      <InfoRow label="Ingreso" value={child.joinedLabel} />
    </div>
  );
}
