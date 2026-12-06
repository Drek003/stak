"use client";

import { isAuthRetryableFetchError } from "@supabase/supabase-js";
import { useOnboarding } from "@/lib/store/onboarding";
import { supabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { ensureProgramRoutines } from "./actions";
import { newLocalData } from "./new-local";
import { sessionState } from "./session-state";
import { emptyState, useStore } from "./store";
import { syncNow } from "./sync";

export async function hydrateStore() {
  if (!useStore.persist.hasHydrated()) await useStore.persist.rehydrate();
  if (!useOnboarding.persist.hasHydrated()) await useOnboarding.persist.rehydrate();
}

/**
 * Deja listos los datos de la zona privada. Devuelve la ruta a la que hay que ir si
 * falta sesión u onboarding, o null si se puede pintar.
 */
export async function bootstrap(): Promise<string | null> {
  await hydrateStore();
  const onboarding = useOnboarding.getState();

  if (!isSupabaseConfigured) {
    if (!useStore.getState().data) {
      if (!onboarding.completed) return onboarding.step ?? "/bienvenida";
      const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
      useStore.setState({ owner: "local", data: newLocalData(onboarding.answers, onboarding.completed, timezone) });
    }
    ensureProgramRoutines();
    return null;
  }

  const { owner, data } = useStore.getState();
  const session = await sessionState(() => supabase().auth.getSession(), {
    hasCopy: Boolean(data && owner && owner !== "local"),
    online: navigator.onLine,
    isNetworkError: isAuthRetryableFetchError,
  });
  if (session === "signed-out") return "/bienvenida";
  if (session !== "device-copy" && owner !== session.userId) useStore.setState({ ...emptyState, owner: session.userId });

  if (useStore.getState().data) {
    // Hay copia en el dispositivo: se pinta ya y se actualiza por detrás.
    void syncNow().then(ensureProgramRoutines).catch(() => {});
    return null;
  }
  const remote = await syncNow();
  if (!remote) return onboarding.step ?? "/onboarding/datos";
  ensureProgramRoutines();
  return null;
}

/** Borra la copia del dispositivo (cerrar sesión o eliminar cuenta). */
export function clearDevice() {
  useStore.setState(emptyState);
  useOnboarding.getState().reset();
}
