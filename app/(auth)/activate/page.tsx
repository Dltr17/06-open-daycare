import { ActivateForm } from "@/components/auth/ActivateForm";
import { InviteCard } from "@/components/auth/InviteCard";
import { SunIcon } from "@/components/ui/icons";

export default function ActivatePage() {
  return (
    <div className="flex min-h-dvh items-center justify-center p-6 sm:p-10">
      <div className="w-full max-w-[440px]">
        <div className="mb-[22px] flex h-[58px] w-[58px] items-center justify-center rounded-[18px] bg-[linear-gradient(155deg,#F8C3A8,#F2937A)] shadow-[0_12px_26px_-10px_rgba(238,129,100,0.65)]">
          <SunIcon width={30} height={30} />
        </div>
        <h1 className="mb-2 font-display text-[32px] font-semibold leading-[1.15] text-ink">
          Bienvenida a OpenDayCare
        </h1>
        <p className="mb-[26px] text-[15.5px] leading-[1.55] text-soft">
          Te invitaron a seguir el día de tu hijo. Creá tu contraseña para
          activar la cuenta.
        </p>
        <InviteCard className="mb-[22px]" />
        <ActivateForm />
      </div>
    </div>
  );
}
