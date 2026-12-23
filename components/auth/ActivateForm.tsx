"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useState, type FormEvent } from "react";
import { CheckIcon } from "@/components/ui/icons";
import { AuthField } from "./AuthField";

export function ActivateForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [photoConsent, setPhotoConsent] = useState(false);

  // Next preserves route state across navigations; reset it when the page is hidden.
  useLayoutEffect(() => {
    return () => {
      setCode("");
      setEmail("");
      setPassword("");
      setPhotoConsent(false);
    };
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push("/");
  }

  return (
    <div>
      <form onSubmit={handleSubmit} noValidate>
        <AuthField
          id="invite-code"
          label="CÓDIGO DE INVITACIÓN"
          placeholder="7K4P9"
          value={code}
          onChange={(event) => setCode(event.target.value)}
          inputClassName="font-display text-[18px] font-bold tracking-[3px]"
          className="mb-[18px]"
        />
        <AuthField
          id="activate-email"
          label="EMAIL"
          type="email"
          autoComplete="email"
          placeholder="tu@email.com"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="mb-[18px]"
        />
        <AuthField
          id="activate-password"
          label="CREAR CONTRASEÑA"
          type="password"
          autoComplete="new-password"
          placeholder="••••••••"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mb-[18px]"
        />

        <label className="mb-6 flex cursor-pointer items-start gap-3 rounded-[14px] bg-[#FBF1D6] px-4 py-[14px]">
          <input
            type="checkbox"
            checked={photoConsent}
            onChange={(event) => setPhotoConsent(event.target.checked)}
            className="peer sr-only"
          />
          <span
            aria-hidden="true"
            className={`mt-px flex h-6 w-6 flex-none items-center justify-center rounded-[8px] transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-[#5FB97E] peer-focus-visible:ring-offset-2 ${
              photoConsent
                ? "bg-[#5FB97E] text-white"
                : "border-[1.5px] border-[#DCC998] bg-white"
            }`}
          >
            {photoConsent && <CheckIcon />}
          </span>
          <span className="text-[14px] leading-[1.45] text-[#8A7234]">
            Autorizo a la guardería a tomar y compartir fotos de mi hijo dentro
            de la app.
          </span>
        </label>

        <button
          type="submit"
          disabled={!photoConsent}
          className="w-full cursor-pointer rounded-[15px] bg-[linear-gradient(180deg,#F4977E,#EE8164)] py-[15px] text-[16px] font-extrabold text-white shadow-[0_10px_22px_-8px_rgba(238,129,100,0.7)] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
        >
          Activar mi cuenta
        </button>
      </form>

      <p className="mt-[22px] text-center text-[14.5px] text-soft">
        ¿Ya tenés cuenta?{" "}
        <Link href="/login" className="font-extrabold text-coral-deep">
          Iniciar sesión
        </Link>
      </p>
    </div>
  );
}
