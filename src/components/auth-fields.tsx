"use client";

import { useState } from "react";
import type { UseFormRegisterReturn } from "react-hook-form";
import { signInWithProvider } from "@/lib/auth/actions";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const box = "h-13 rounded-2xl border border-track bg-card";

export function ProviderButtons({ next, onError }: { next?: string; onError: (message: string) => void }) {
  const start = async (provider: "apple" | "google") => {
    const { error } = await signInWithProvider(provider, next);
    if (error === "disabled") onError("Este acceso todavía no está disponible. Usa tu correo.");
    else if (error) onError("No se pudo conectar. Inténtalo de nuevo.");
  };
  const style = "h-13 w-full flex-none cursor-pointer rounded-full text-base font-semibold disabled:cursor-default disabled:opacity-40";
  return (
    <div className="flex flex-col gap-2.5">
      <button type="button" disabled={!isSupabaseConfigured} onClick={() => start("apple")} className={`${style} bg-fg text-ink`}>
        Continuar con Apple
      </button>
      <button type="button" disabled={!isSupabaseConfigured} onClick={() => start("google")} className={`${style} border border-raised bg-card`}>
        Continuar con Google
      </button>
      <div className="mt-1.5 flex items-center gap-3 text-[13px] text-fg-dim">
        <span className="h-px flex-1 bg-track" />o con tu correo<span className="h-px flex-1 bg-track" />
      </div>
    </div>
  );
}

export function EmailField({ error, ...input }: UseFormRegisterReturn & { error?: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-semibold text-fg-soft">Correo</span>
      <input type="email" autoComplete="email" inputMode="email" placeholder="tu@correo.com" aria-invalid={Boolean(error)} className={`${box} px-4 text-base placeholder:text-fg-dim`} {...input} />
      {error && <span role="alert" className="text-[13px] text-danger">{error}</span>}
    </label>
  );
}

export function PasswordField({
  error, autoComplete, label = "Contraseña", ...input
}: UseFormRegisterReturn & { error?: string; autoComplete: "current-password" | "new-password"; label?: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={input.name} className="text-[13px] font-semibold text-fg-soft">{label}</label>
      <span className={`${box} flex items-center pr-1.5 pl-4 focus-within:border-accent`}>
        <input id={input.name} type={visible ? "text" : "password"} autoComplete={autoComplete} placeholder="Mínimo 8 caracteres" aria-invalid={Boolean(error)} className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-fg-dim" {...input} />
        <button type="button" onClick={() => setVisible(!visible)} aria-pressed={visible} className="h-11 cursor-pointer rounded-xl px-3 text-[13px] font-semibold text-fg-soft">
          {visible ? "Ocultar" : "Mostrar"}
        </button>
      </span>
      {error && <span role="alert" className="text-[13px] text-danger">{error}</span>}
    </div>
  );
}

export function Notice({ children, tone = "info" }: { children: React.ReactNode; tone?: "info" | "error" }) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-2xl border border-line bg-card px-3.5 py-3 text-[13px] leading-[1.4] ${tone === "error" ? "text-danger" : "text-fg-soft"}`}>
      {children}
    </div>
  );
}
