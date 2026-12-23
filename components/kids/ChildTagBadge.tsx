interface ChildTagBadgeProps {
  variant: "allergy" | "link";
  label: string;
}

const variantStyles = {
  allergy: "bg-[#FBD8CC] text-[#D9684A]",
  link: "bg-[#F9D2DE] text-[#C56486]",
};

export function ChildTagBadge({ variant, label }: ChildTagBadgeProps) {
  return (
    <span
      className={`flex-none rounded-full px-[9px] py-[5px] text-[11px] font-extrabold ${variantStyles[variant]}`}
    >
      {label}
    </span>
  );
}
