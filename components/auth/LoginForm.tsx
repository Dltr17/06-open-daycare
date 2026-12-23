"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLayoutEffect, useState, type FormEvent } from "react";
import { AuthField } from "./AuthField";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Next preserves route state across navigations; reset it when the page is hidden.
  useLayoutEffect(() => {
    return () => {
      setEmail("");
      setPassword("");
    };
  }, []);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    router.push("/");
  }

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
          onChange={(event) => setEmail(event.target.value)}
          className="mb-[18px]"
        />
        <AuthField
          id="login-password"
          label="CONTRASEÑA"
          type="password"
          autoComplete="current-password"
          placeholder="••••••••"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="mb-[10px]"
        />

        <div className="mb-5 text-right">
          <span className="cursor-pointer text-[13.5px] font-bold text-coral-deep">
            ¿Olvidaste tu contraseña?
          </span>
        </div>

        <button
          type="submit"
          className="w-full cursor-pointer rounded-[15px] bg-[linear-gradient(180deg,#F4977E,#EE8164)] py-[15px] text-[16px] font-extrabold text-white shadow-[0_10px_22px_-8px_rgba(238,129,100,0.7)]"
        >
          Iniciar sesión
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
