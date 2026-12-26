import { room } from "@/data/mock";
import { SunIcon } from "./icons";

interface BrandProps {
  compact?: boolean;
  daycareName?: string;
}

export function Brand({ compact = false, daycareName }: BrandProps) {
  const resolvedDaycareName = daycareName === undefined ? room.name : daycareName;
  const showDaycareName = resolvedDaycareName.trim().length > 0;

  return (
    <div className="flex min-w-0 items-center gap-[11px]">
      <div
        className={`flex flex-none items-center justify-center bg-[linear-gradient(155deg,#F8C3A8,#F2937A)] ${
          compact
            ? "h-[34px] w-[34px] rounded-[11px]"
            : "h-[38px] w-[38px] rounded-[12px]"
        }`}
      >
        <SunIcon width={compact ? 19 : 21} height={compact ? 19 : 21} />
      </div>
      <div className="min-w-0">
        <div
          className={`truncate font-display font-semibold leading-none text-ink ${
            compact ? "text-[15px]" : "text-[17px]"
          }`}
        >
          OpenDayCare
        </div>
        {showDaycareName ? (
          <div
            className={`mt-0.5 truncate text-muted ${
              compact ? "text-[11px]" : "text-[11.5px]"
            }`}
          >
            {resolvedDaycareName}
          </div>
        ) : null}
      </div>
    </div>
  );
}
