"use client";

import { useEffect, useState } from "react";
import {
  previewInvitation,
  type InvitationPreview,
} from "@/app/(auth)/activate/actions";
import {
  INVITATION_CODE_PATTERN,
  isValidParentEmail,
  normalizeInvitationCode,
  normalizeParentEmail,
} from "@/components/kids/parentFormat";

interface InviteCardProps {
  code: string;
  email: string;
  className?: string;
}

export function InviteCard({ code, email, className = "" }: InviteCardProps) {
  const normalizedCode = normalizeInvitationCode(code);
  const normalizedEmail = normalizeParentEmail(email);
  const canPreview =
    INVITATION_CODE_PATTERN.test(normalizedCode) &&
    isValidParentEmail(normalizedEmail);
  const previewKey = `${normalizedCode}:${normalizedEmail}`;

  const [previewState, setPreviewState] = useState<{
    key: string;
    data: InvitationPreview | null;
  } | null>(null);

  useEffect(() => {
    if (!canPreview) {
      return;
    }

    let active = true;
    const timer = setTimeout(async () => {
      const result = await previewInvitation(normalizedCode, normalizedEmail);
      if (active) {
        setPreviewState({
          key: previewKey,
          data: result.result === "valid" ? result : null,
        });
      }
    }, 250);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [canPreview, normalizedCode, normalizedEmail, previewKey]);

  const preview =
    canPreview && previewState?.key === previewKey ? previewState.data : null;

  const initial =
    preview?.result === "valid"
      ? Array.from(preview.childName.trim())[0]?.toLocaleUpperCase("es") ?? "?"
      : "?";

  return (
    <div
      className={`flex items-center gap-[14px] rounded-[16px] border-[1.5px] border-[#EADFD0] bg-white px-4 py-[14px] ${className}`}
    >
      <div className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-[#A9D9E8] font-display text-[19px] font-semibold text-[#1F7A93]">
        {initial}
      </div>
      <div>
        {preview?.result === "valid" ? (
          <>
            <div className="text-[13px] text-soft">Te invitaron a seguir a</div>
            <div className="font-display text-[17px] font-semibold text-ink">
              {preview.childName} · {preview.roomName}
            </div>
          </>
        ) : (
          <div className="text-[14.5px] font-semibold text-ink">
            Te invitaron a seguir el día de tu hijo.
          </div>
        )}
      </div>
    </div>
  );
}
