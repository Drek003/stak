"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useHydrated, useOnboarding } from "@/lib/store/onboarding";
import { isSupabaseConfigured } from "@/lib/supabase/env";

export default function OnboardingLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const hydrated = useHydrated();
  const [ready, setReady] = useState(false);

  // Solo al entrar: si ya estaba terminado, a Inicio. Al terminar aquí mismo,
  // decide el destino la pantalla del plan.
  useEffect(() => {
    if (!hydrated) return;
    if (!isSupabaseConfigured && useOnboarding.getState().completed) router.replace("/");
    else setReady(true);
  }, [hydrated, router]);

  // Hasta leer lo guardado no se pinta nada, para no mostrar valores por defecto.
  return ready ? children : null;
}
