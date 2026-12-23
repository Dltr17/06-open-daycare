import { room } from "@/data/mock";
import { SunIcon } from "./icons";

interface BrandProps {
  compact?: boolean;
}

export function Brand({ compact = false }: BrandProps) {
  return (
    <div className="flex items-center gap-[11px]">
      <div
        className={`flex flex-none items-center justify-center bg-[linear-gradient(155deg,#F8C3A8,#F2937A)] ${
          compact
            ? "h-[34px] w-[34px] rounded-[11px]"
            : "h-[38px] w-[38px] rounded-[12px]"
        }`}
      >
        <SunIcon width={compact ? 19 : 21} height={compact ? 19 : 21} />
      </div>
      <div>
        <div
          className={`font-display font-semibold leading-none text-ink ${
            compact ? "text-[15px]" : "text-[17px]"
          }`}
        >
          OpenDayCare
        </div>
        <div
          className={`mt-0.5 text-muted ${
            compact ? "text-[11px]" : "text-[11.5px]"
          }`}
        >
          {room.name}
        </div>
      </div>
    </div>
  );
}
