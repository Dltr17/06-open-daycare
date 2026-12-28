"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import {
  activateParentAccount,
  type ActivateParentResult,
} from "@/app/(auth)/activate/actions";
import { CheckIcon } from "@/components/ui/icons";
import {
  INVITATION_CODE_PATTERN,
  isValidParentEmail,
  normalizeInvitationCode,
  normalizeParentEmail,
} from "@/components/kids/parentFormat";
import { AuthField } from "./AuthField";
import { InviteCard } from "./InviteCard";

interface ActivateFormProps {
  initialCode?: string;
}

interface ActivateErrors {
  code?: string;
  email?: string;
  password?: string;
  consent?: string;
  form?: string;
}

const errorClassName = "mt-1.5 text-[12.5px] font-bold text-accent";

function validateClient(input: {
  code: string;
  email: string;
  password: string;
  photoConsent: boolean;
}): ActivateErrors {
  const errors: ActivateErrors = {};
  const code = normalizeInvitationCode(input.code);
  const email = normalizeParentEmail(input.email);

  if (!code) {
    errors.code = "Ingresá el código de invitación.";
  } else if (!INVITATION_CODE_PATTERN.test(code)) {
    errors.code = "El código de invitación no es válido.";
  }

  if (!email) {
    errors.email = "Ingresá tu email.";
  } else if (!isValidParentEmail(email)) {
    errors.email = "Ingresá un email válido.";
  }

  if (!input.password) {
    errors.password = "Creá una contraseña.";
  } else if (input.password.length < 8 || input.password.length > 72) {
    errors.password = "La contraseña debe tener al menos 8 caracteres.";
  }

  if (!input.photoConsent) {
    errors.consent =
      "Tenés que autorizar el uso de fotos para activar la cuenta.";
  }

  return errors;
}

export function ActivateForm({ initialCode = "" }: ActivateFormProps) {
  const router = useRouter();
  const codeInputRef = useRef<HTMLInputElement>(null);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const passwordInputRef = useRef<HTMLInputElement>(null);
  const consentInputRef = useRef<HTMLInputElement>(null);
  const submitButtonRef = useRef<HTMLButtonElement>(null);

  const [code, setCode] = useState(initialCode);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [photoConsent, setPhotoConsent] = useState(false);
  const [errors, setErrors] = useState<ActivateErrors>({});
  const [pending, setPending] = useState(false);

  function clearError(field: keyof ActivateErrors) {
    setErrors((current) => {
      if (!current[field]) {
        return current;
      }
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function focusFirstError(nextErrors: ActivateErrors) {
    if (nextErrors.code) {
      codeInputRef.current?.focus();
    } else if (nextErrors.email) {
      emailInputRef.current?.focus();
    } else if (nextErrors.password) {
      passwordInputRef.current?.focus();
    } else if (nextErrors.consent) {
      consentInputRef.current?.focus();
    } else if (nextErrors.form) {
      submitButtonRef.current?.focus();
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) {
      return;
    }

    const nextErrors = validateClient({ code, email, password, photoConsent });
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      focusFirstError(nextErrors);
      return;
    }

    setPending(true);
    const result: ActivateParentResult = await activateParentAccount({
      code,
      email,
      password,
      photoConsent,
    });
    setPending(false);

    if (result.ok) {
      router.replace("/");
      router.refresh();
      return;
    }

    const serverErrors: ActivateErrors = result.field
      ? { [result.field]: result.error }
      : { form: result.error };
    setErrors(serverErrors);
    focusFirstError(serverErrors);
  }

  return (
    <div>
      <InviteCard code={code} email={email} className="mb-[22px]" />
      <form onSubmit={handleSubmit} noValidate>
        <AuthField
          id="invite-code"
          inputRef={codeInputRef}
          label="CÓDIGO DE INVITACIÓN"
          placeholder="7K4P9"
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            clearError("code");
            clearError("form");
          }}
          inputClassName="font-display text-[18px] font-bold tracking-[3px]"
          className="mb-[18px]"
          aria-invalid={Boolean(errors.code)}
          aria-describedby={errors.code ? "invite-code-error" : undefined}
        />
        {errors.code ? (
          <p id="invite-code-error" role="alert" className={errorClassName}>
            {errors.code}
          </p>
        ) : null}
        <AuthField
          id="activate-email"
          inputRef={emailInputRef}
          label="EMAIL"
          type="email"
          autoComplete="email"
          placeholder="tu@email.com"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            clearError("email");
            clearError("form");
          }}
          className="mb-[18px]"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? "activate-email-error" : undefined}
        />
        {errors.email ? (
          <p id="activate-email-error" role="alert" className={errorClassName}>
            {errors.email}
          </p>
        ) : null}
        <AuthField
          id="activate-password"
          inputRef={passwordInputRef}
          label="CREAR CONTRASEÑA"
          type="password"
          autoComplete="new-password"
          placeholder="••••••••"
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            clearError("password");
            clearError("form");
          }}
          className="mb-[18px]"
          aria-invalid={Boolean(errors.password)}
          aria-describedby={
            errors.password ? "activate-password-error" : undefined
          }
        />
        {errors.password ? (
          <p id="activate-password-error" role="alert" className={errorClassName}>
            {errors.password}
          </p>
        ) : null}

        <label className="mb-6 flex cursor-pointer items-start gap-3 rounded-[14px] bg-[#FBF1D6] px-4 py-[14px]">
          <input
            ref={consentInputRef}
            type="checkbox"
            checked={photoConsent}
            onChange={(event) => {
              setPhotoConsent(event.target.checked);
              clearError("consent");
              clearError("form");
            }}
            aria-invalid={Boolean(errors.consent)}
            aria-describedby={errors.consent ? "activate-consent-error" : undefined}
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
        {errors.consent ? (
          <p id="activate-consent-error" role="alert" className={errorClassName}>
            {errors.consent}
          </p>
        ) : null}

        {errors.form ? (
          <p
            id="activate-form-error"
            role="alert"
            className="mb-3 text-[13px] font-bold text-accent"
          >
            {errors.form}
          </p>
        ) : null}

        <button
          ref={submitButtonRef}
          type="submit"
          disabled={!photoConsent || pending}
          aria-busy={pending}
          className="w-full cursor-pointer rounded-[15px] bg-[linear-gradient(180deg,#F4977E,#EE8164)] py-[15px] text-[16px] font-extrabold text-white shadow-[0_10px_22px_-8px_rgba(238,129,100,0.7)] disabled:cursor-not-allowed disabled:opacity-50 disabled:shadow-none"
        >
          {pending ? "Activando…" : "Activar mi cuenta"}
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
