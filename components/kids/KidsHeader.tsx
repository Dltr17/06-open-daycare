import { PlusIcon } from "@/components/ui/icons";

interface KidsHeaderProps {
  canManage: boolean;
  onAddClick?: () => void;
}

export function KidsHeader({ canManage, onAddClick }: KidsHeaderProps) {
  return (
    <div className="mb-[22px] flex flex-wrap items-end justify-between gap-4">
      <div>
        <div className="mb-1 text-[12.5px] font-extrabold tracking-[0.8px] text-accent">
          GESTIÓN
        </div>
        <h1 className="m-0 font-display text-[30px] font-semibold text-ink">
          Niños
        </h1>
      </div>
      {canManage ? (
        <button
          type="button"
          onClick={onAddClick}
          className="flex items-center gap-2 rounded-[14px] bg-[linear-gradient(180deg,#F4977E,#EE8164)] px-[18px] py-[11px] text-[14.5px] font-extrabold text-white shadow-[0_8px_18px_-8px_rgba(238,129,100,0.7)]"
        >
          <PlusIcon />
          Agregar niño
        </button>
      ) : null}
    </div>
  );
}
