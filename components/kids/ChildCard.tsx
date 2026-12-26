import Link from "next/link";
import { children as mockChildren, type Child } from "@/data/mock";
import { ChevronRightIcon } from "@/components/ui/icons";
import { ChildTagBadge } from "./ChildTagBadge";
import { childAvatarToneStyles } from "./avatarTones";
import { slugifyChildName } from "./childFormat";

interface ChildCardProps {
  child: Child;
}

function parentCountLabel(count: number) {
  if (count === 0) {
    return "sin padres vinculados";
  }

  return count === 1 ? "1 padre vinculado" : `${count} padres vinculados`;
}

export function ChildCard({ child }: ChildCardProps) {
  const hasAllergy = child.allergies.length > 0;
  const needsLink = !hasAllergy && child.parents.length === 0;
  const isCreated = !mockChildren.some((item) => item.name === child.name);
  const slug = slugifyChildName(child.name);
  const href = isCreated
    ? `/kids/${slug}?created=1`
    : `/kids/${slug}`;

  return (
    <Link
      href={href}
      className="flex min-w-0 items-center gap-[14px] rounded-[18px] border border-line bg-surface p-4 shadow-[0_4px_14px_-12px_rgba(120,90,60,0.5)] transition-[0.15s] hover:-translate-y-0.5 hover:border-[#F2A78E]"
    >
      <div
        className={`flex h-12 w-12 flex-none items-center justify-center rounded-full font-display text-[19px] font-semibold ${childAvatarToneStyles[child.avatarTone]}`}
      >
        {child.initial}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate font-display text-[16px] font-semibold text-ink">
          {child.name}
        </div>
        <div className="text-[13px] text-muted">
          {child.age} años · {parentCountLabel(child.parents.length)}
        </div>
      </div>
      {hasAllergy ? (
        <ChildTagBadge variant="allergy" label={child.allergies[0]} />
      ) : needsLink ? (
        <ChildTagBadge variant="link" label="VINCULAR" />
      ) : (
        <ChevronRightIcon className="flex-none text-[#CBB89F]" />
      )}
    </Link>
  );
}
