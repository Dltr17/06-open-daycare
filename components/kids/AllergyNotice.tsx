import type { Child } from "@/data/mock";
import { AlertIcon } from "@/components/ui/icons";

interface AllergyNoticeProps {
  child: Child;
}

export function AllergyNotice({ child }: AllergyNoticeProps) {
  const notes: string[] = [];

  if (child.allergyNote) {
    notes.push(child.allergyNote);
  } else if (child.allergies.length > 0) {
    notes.push(`Alergias: ${child.allergies.join(", ")}.`);
  }

  if (child.medicalNotes) {
    notes.push(child.medicalNotes);
  }

  if (notes.length === 0) {
    return null;
  }

  return (
    <div className="flex gap-[14px] rounded-[16px] bg-[#FBDAD6] px-[18px] py-4">
      <div className="flex h-10 w-10 flex-none items-center justify-center rounded-[11px] bg-[#F4A8A0] text-white">
        <AlertIcon />
      </div>
      <div>
        <div className="mb-0.5 text-[15px] font-extrabold text-[#C5413A]">
          Alergias y notas
        </div>
        <div className="text-[14.5px] leading-[1.5] text-[#B25249]">
          {notes.map((note, index) => (
            <p key={index} className={index > 0 ? "mt-1.5 mb-0" : "m-0"}>
              {note}
            </p>
          ))}
        </div>
      </div>
    </div>
  );
}
