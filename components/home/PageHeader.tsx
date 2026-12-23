import { currentUser, room } from "@/data/mock";

export function PageHeader() {
  const firstName = currentUser.name.split(" ")[0];

  return (
    <div className="mb-6">
      <div className="mb-1 text-[12.5px] font-extrabold tracking-[0.8px] text-accent">
        GUARDERÍA · {room.name.toUpperCase()}
      </div>
      <h1 className="m-0 font-display text-[30px] font-semibold text-ink">
        Buenas, {firstName}
      </h1>
      <p className="mt-[5px] text-[14.5px] text-soft">
        {room.children} niños · {room.dateLabel}
      </p>
    </div>
  );
}
