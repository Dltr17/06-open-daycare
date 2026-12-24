"use client";

import { PlusIcon } from "@/components/ui/icons";
import { usePostComposer } from "./PostComposerProvider";

interface NewPostButtonProps {
  onBeforeOpen?: () => void;
}

export function NewPostButton({ onBeforeOpen }: NewPostButtonProps) {
  const { openCreatePost } = usePostComposer();

  return (
    <button
      type="button"
      onClick={() => {
        onBeforeOpen?.();
        openCreatePost();
      }}
      className="mb-[18px] flex w-full cursor-pointer items-center justify-center gap-2 rounded-[14px] bg-[linear-gradient(180deg,#F4977E,#EE8164)] p-3 text-[14.5px] font-extrabold text-white shadow-[0_8px_18px_-8px_rgba(238,129,100,0.75)]"
    >
      <PlusIcon />
      Nueva publicación
    </button>
  );
}
