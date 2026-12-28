"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { LinkedParent, ParentStatus } from "@/data/mock";
import { PlusIcon } from "@/components/ui/icons";
import { parentAvatarToneStyles } from "./avatarTones";
import { LinkParentModal } from "./LinkParentModal";

interface LinkedParentsCardProps {
  child: { id: string; name: string };
  parents: LinkedParent[];
  canManage: boolean;
}

const statusStyles: Record<
  ParentStatus,
  { label: string; className: string; detail: string }
> = {
  active: {
    label: "ACTIVA",
    className: "bg-[#CFEBD8] text-[#3E9B6C]",
    detail: "activa",
  },
  pending: {
    label: "PENDIENTE",
    className: "bg-[#F7E7A6] text-[#9A7B1E]",
    detail: "invitación enviada",
  },
};

function parentRow(parent: LinkedParent) {
  const status = statusStyles[parent.status];

  return (
    <div key={parent.id} className="flex items-center gap-3">
      <div
        className={`flex h-10 w-10 flex-none items-center justify-center rounded-full font-display text-[16px] font-semibold ${parentAvatarToneStyles[parent.avatarTone]}`}
      >
        {parent.initial}
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[14.5px] font-extrabold text-ink">
          {parent.name}
        </div>
        <div className="text-[12.5px] text-muted">
          {parent.relation} · {status.detail}
        </div>
      </div>
      <span
        className={`flex-none rounded-full px-[9px] py-1 text-[10.5px] font-extrabold ${status.className}`}
      >
        {status.label}
      </span>
    </div>
  );
}

export function LinkedParentsCard({
  child,
  parents,
  canManage,
}: LinkedParentsCardProps) {
  const router = useRouter();
  const [isModalOpen, setIsModalOpen] = useState(false);

  return (
    <div className="rounded-[16px] border border-line bg-surface px-[18px] py-4">
      <div className="mb-[14px] text-[12.5px] font-extrabold tracking-[0.8px] text-[#8A7C6D]">
        PADRES VINCULADOS
      </div>
      <div className="flex flex-col gap-[14px]">
        {parents.length === 0 ? (
          <p className="m-0 text-[13.5px] text-muted">
            Sin padres vinculados.
          </p>
        ) : null}
        {parents.map((parent) => parentRow(parent))}
        {canManage ? (
          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="flex cursor-pointer items-center gap-3 pt-2 text-left"
          >
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-full border-[1.5px] border-dashed border-[#D8CBBA] text-[#B0A290]">
              <PlusIcon />
            </span>
            <span className="text-[14.5px] font-extrabold text-coral-deep">
              Vincular otro padre
            </span>
          </button>
        ) : null}
      </div>
      {canManage ? (
        <LinkParentModal
          open={isModalOpen}
          child={child}
          onClose={() => setIsModalOpen(false)}
          onInvited={() => router.refresh()}
        />
      ) : null}
    </div>
  );
}
