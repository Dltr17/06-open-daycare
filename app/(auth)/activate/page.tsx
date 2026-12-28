import { ActivateForm } from "@/components/auth/ActivateForm";
import { InvitationNotice } from "@/components/auth/InvitationNotice";
import { SunIcon } from "@/components/ui/icons";
import { getInvitationLinkState } from "./actions";

export const instant = false;

interface ActivatePageProps {
  searchParams: Promise<{ code?: string | string[]; token?: string | string[] }>;
}

export default async function ActivatePage({
  searchParams,
}: ActivatePageProps) {
  const params = await searchParams;
  const rawCode = Array.isArray(params.code) ? params.code[0] : params.code;
  const rawToken = Array.isArray(params.token) ? params.token[0] : params.token;
  const linkState = await getInvitationLinkState(rawCode ?? "", rawToken ?? "");

  return (
    <div className="flex min-h-dvh items-center justify-center p-10">
      <div className="w-full max-w-[440px]">
        <div className="mb-[22px] flex h-[58px] w-[58px] items-center justify-center rounded-[18px] bg-[linear-gradient(155deg,#F8C3A8,#F2937A)] shadow-[0_12px_26px_-10px_rgba(238,129,100,0.65)]">
          <SunIcon width={30} height={30} />
        </div>
        {linkState.result === "valid" ? (
          <>
            <h1 className="mb-2 font-display text-[32px] font-semibold leading-[1.15] text-ink">
              Bienvenida a OpenDayCare
            </h1>
            <p className="mb-[26px] text-[15.5px] leading-[1.55] text-soft">
              Te invitaron a seguir el día de tu hijo. Creá tu contraseña para
              activar la cuenta.
            </p>
            <ActivateForm
              key={`${linkState.code}:${rawToken ?? ""}`}
              initialCode={linkState.code}
              initialToken={rawToken ?? ""}
              initialEmail={linkState.email}
              childName={linkState.childName}
              roomName={linkState.roomName}
            />
          </>
        ) : (
          <InvitationNotice />
        )}
      </div>
    </div>
  );
}
