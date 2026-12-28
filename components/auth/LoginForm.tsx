"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useState, type FormEvent } from "react";
import { createClient } from "@/utils/supabase/client";
import { AuthField } from "./AuthField";

function getLoginErrorMessage(code: string | undefined): string {
  if (code === "invalid_credentials") {
    return "Email o contraseña incorrectos.";
  }
  if (code === "email_not_confirmed") {
    return "Confirmá tu email antes de iniciar sesión.";
  }
  return "No pudimos iniciar sesión. Intentá de nuevo.";
}

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  // Next preserves route state across navigations; reset it when the page is hidden.
  useLayoutEffect(() => {
    return () => {
      setEmail("");
      setPassword("");
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    setError(null);

    if (!email.trim() || !password) {
      setError("Ingresá tu email y tu contraseña.");
      return;
    }

    setPending(true);

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (signInError) {
        setError(getLoginErrorMessage(signInError.code));
        setPending(false);
        return;
      }

      router.replace("/");
      router.refresh();
    } catch {
      setError("No pudimos iniciar sesión. Intentá de nuevo.");
      setPending(false);
    }
  }

  function handleEmailChange(value: string) {
    setEmail(value);
    setError(null);
  }

  function handlePasswordChange(value: string) {
    setPassword(value);
    setError(null);
  }

  const errorId = "login-error";

  return (
    <div>
      <h2 className="mb-[6px] font-display text-[30px] font-semibold text-ink">
        Iniciar sesión
      </h2>
      <p className="mb-7 text-[15px] text-soft">
        Ingresá para ver el día de hoy.
      </p>

      <form onSubmit={handleSubmit} noValidate>
        <AuthField
          id="login-email"
          label="EMAIL"
          type="email"
          autoComplete="email"
          placeholder="tu@email.com"
          value={email}
          onChange={(event) => handleEmailChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="mb-[18px]"
        />
        <AuthField
          id="login-password"
          label="CONTRASEÑA"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(event) => handlePasswordChange(event.target.value)}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errorId : undefined}
          className="mb-[10px]"
        />

        {error ? (
          <p
            id={errorId}
            role="alert"
            className="mb-4 text-[13.5px] font-bold text-accent"
          >
            {error}
          </p>
        ) : null}

        <div className="mb-5 text-right">
          <button
            type="button"
            className="cursor-pointer bg-transparent p-0 text-[13.5px] font-bold text-coral-deep"
          >
            ¿Olvidaste tu contraseña?
          </button>
        </div>

        <button
          type="submit"
          disabled={pending}
          aria-busy={pending}
          className="w-full cursor-pointer rounded-[15px] bg-[linear-gradient(180deg,#F4977E,#EE8164)] py-[15px] text-[16px] font-extrabold text-white shadow-[0_10px_22px_-8px_rgba(238,129,100,0.7)] disabled:cursor-not-allowed disabled:opacity-70"
        >
          {pending ? "Ingresando…" : "Iniciar sesión"}
        </button>
      </form>

      <p className="mt-6 text-center text-[14.5px] text-soft">
        ¿Te invitó la guardería?{" "}
        <Link href="/activate" className="font-extrabold text-coral-deep">
          Activá tu cuenta
        </Link>
      </p>
    </div>
  );
}
