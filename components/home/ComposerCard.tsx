"use client";

import type { AppUser } from "@/utils/user";
import { CameraIcon } from "@/components/ui/icons";
import { usePostComposer } from "./PostComposerProvider";

interface ComposerCardProps {
  user: AppUser;
}

export function ComposerCard({ user }: ComposerCardProps) {
  const { openCreatePost } = usePostComposer();

  return (
    <button
      type="button"
      onClick={openCreatePost}
      className="mb-6 flex w-full cursor-pointer items-center gap-[14px] rounded-[18px] border border-line bg-surface px-[18px] py-[14px] text-left shadow-[0_4px_14px_-10px_rgba(120,90,60,0.4)]"
    >
      <div className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-avatar font-display text-[16px] font-semibold text-white">
        {user.initial}
      </div>
      <span className="flex-1 text-[15px] text-muted">Compartí un momento…</span>
      <span className="flex h-[38px] w-[38px] items-center justify-center rounded-[12px] bg-nav-active text-coral">
        <CameraIcon />
      </span>
    </button>
  );
}
