import type { Metadata } from "next";
import { AuthBrandPanel } from "@/components/auth/AuthBrandPanel";
import { LoginForm } from "@/components/auth/LoginForm";
import { Brand } from "@/components/ui/Brand";

export const metadata: Metadata = {
  title: "Iniciar sesión | OpenDayCare",
};

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.05fr_1fr]">
      <AuthBrandPanel />
      <div className="flex items-center justify-center px-6 py-10 lg:p-10">
        <div className="w-full max-w-[392px]">
          <div className="mb-8 lg:hidden">
            <Brand compact />
            <h1 className="sr-only">Iniciar sesión en OpenDayCare</h1>
          </div>
          <LoginForm />
        </div>
      </div>
    </main>
  );
}
