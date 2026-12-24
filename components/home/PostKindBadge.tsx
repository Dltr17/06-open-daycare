import type { PostKind } from "@/data/mock";

interface BadgeStyle {
  label: string;
  className: string;
  dotClassName: string;
}

const badgeStyles: Record<PostKind, BadgeStyle> = {
  meal: {
    label: "COMIDA",
    className: "bg-[#9A7B1E] text-white",
    dotClassName: "bg-white",
  },
  nap: {
    label: "SIESTA",
    className: "bg-[#E7DCF6] text-[#7B5FC0]",
    dotClassName: "bg-[#7B5FC0]",
  },
  achievement: {
    label: "LOGRO",
    className: "bg-achievement-bg text-achievement-ink",
    dotClassName: "bg-achievement-ink",
  },
  activity: {
    label: "ACTIVIDAD",
    className: "bg-activity-bg text-activity-ink",
    dotClassName: "bg-activity-ink",
  },
  encouragement: {
    label: "ÁNIMO",
    className: "bg-[#F9D2DE] text-[#C56486]",
    dotClassName: "bg-[#C56486]",
  },
  photo: {
    label: "FOTO",
    className: "bg-[#FBD8CC] text-[#D9684A]",
    dotClassName: "bg-[#D9684A]",
  },
  announcement: {
    label: "ANUNCIO",
    className: "bg-announcement-bg text-announcement-ink",
    dotClassName: "bg-announcement-ink",
  },
};

interface PostKindBadgeProps {
  kind: PostKind;
}

export function PostKindBadge({ kind }: PostKindBadgeProps) {
  const badge = badgeStyles[kind];

  return (
    <div
      className={`flex items-center gap-[7px] rounded-full px-3 py-[6px] ${badge.className}`}
    >
      <span className={`h-2 w-2 rounded-full ${badge.dotClassName}`} />
      <span className="text-[12px] font-extrabold tracking-[0.5px]">
        {badge.label}
      </span>
    </div>
  );
}
