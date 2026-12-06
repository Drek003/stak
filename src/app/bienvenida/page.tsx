"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Icon } from "@/components/ui/icon";
import { buttonStyles, Screen } from "@/components/ui/screen";
import { useHydrated, useOnboarding } from "@/lib/store/onboarding";
import { isSupabaseConfigured } from "@/lib/supabase/env";

// Mosaico decorativo: D entrenado, _ perdido, R descanso, T hoy.
const PILLS = "DD_DDRDD_DDRD_DDDRDDD_DRDDDD_DDRDDT";
const PILL_STYLE: Record<string, string> = {
  D: "bg-done",
  _: "border border-track bg-[#0F0F11]",
  R: "border-[1.5px] border-dashed border-dash",
  T: "border-[3px] border-accent",
};

export default function Welcome() {
  const router = useRouter();
  const hydrated = useHydrated();
  const { step, completed, acceptLegal } = useOnboarding();

  // Retoma el onboarding a medias; en modo local, quien ya terminó va a Inicio.
  useEffect(() => {
    if (!hydrated) return;
    if (!isSupabaseConfigured && completed) router.replace("/");
    else if (step) router.replace(step);
  }, [hydrated, step, completed, router]);

  return (
    <Screen className="!gap-5 !pt-[max(4.5rem,calc(env(safe-area-inset-top)+1rem))]">
      <div className="flex items-center gap-2.5">
        <span className="flex size-9 items-center justify-center rounded-[11px] bg-fg text-ink">
          <Icon name="dumbbell" size={22} strokeWidth={2.4} />
        </span>
        <span className="text-xl font-extrabold tracking-[-0.02em]">Stak</span>
      </div>
      <div className="mt-9 grid grid-cols-7 gap-[9px]" aria-hidden="true">
        {PILLS.split("").map((p, i) => (
          <span key={i} className={`h-7.5 rounded-xl ${PILL_STYLE[p]}`} />
        ))}
      </div>
      <div className="mt-auto">
        <h1 className="text-[38px] leading-[1.08] font-extrabold tracking-[-0.03em]">
          Entrena con un plan.<br />Mide cada serie.
        </h1>
        <p className="mt-3.5 text-base leading-[1.45] text-fg-muted">
          Rutinas, récords y progreso en un solo lugar. Configúralo en menos de un minuto.
        </p>
      </div>
      <div className="flex flex-col gap-2.5">
        <Link href="/onboarding/datos" onClick={acceptLegal} className={buttonStyles.primary}>Empezar</Link>
        <Link href="/iniciar-sesion" className={buttonStyles.ghost}>Ya tengo cuenta · Iniciar sesión</Link>
      </div>
      <p className="text-center text-xs leading-[1.4] text-fg-dim">
        Al continuar aceptas los <Link href="/legal" className="text-fg-soft underline">Términos</Link> y la{" "}
        <Link href="/legal?doc=privacidad" className="text-fg-soft underline">Política de privacidad</Link>.
      </p>
    </Screen>
  );
}
