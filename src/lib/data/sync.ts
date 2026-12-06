"use client";

import { supabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { useStore } from "./store";
import { buildChanges, normalizePulled, sortKeys } from "./sync-payload";
import type { UserData } from "./types";

// supabase-js devuelve los fallos de red sin código de error de la base de datos.
const isOffline = (error: { code?: string }) => !error.code;

function acknowledge(sent: Record<string, number>, keys: string[]) {
  useStore.setState((s) => {
    const dirty = { ...s.dirty };
    for (const key of keys) if (dirty[key] === sent[key]) delete dirty[key];
    return { dirty };
  });
}

/** Nunca se envían los datos de una persona con la sesión de otra. */
async function checkOwner() {
  const { data } = await supabase().auth.getSession();
  if (!data.session || data.session.user.id !== useStore.getState().owner) throw new Error("Sin sesión");
}

async function push() {
  const { data, dirty } = useStore.getState();
  const keys = sortKeys(Object.keys(dirty));
  if (!data || keys.length === 0) return;
  const sent = { ...dirty };
  const send = (list: string[]) => supabase().rpc("sync_push", { changes: buildChanges(data, list) });

  const { error } = await send(keys);
  if (!error) return acknowledge(sent, keys);
  if (isOffline(error)) throw error;

  // Un cambio rechazado no debe bloquear a los demás: se envían de uno en uno.
  let rejected: string | null = null;
  for (const key of keys) {
    const result = await send([key]);
    if (!result.error) acknowledge(sent, [key]);
    else if (isOffline(result.error)) throw result.error;
    else rejected = result.error.message;
  }
  if (rejected) throw new Error(rejected);
}

async function pull() {
  const { data, error } = await supabase().rpc("sync_pull");
  if (error) throw error;
  const remote = data ? normalizePulled(data as UserData) : null;
  // Con cambios sin enviar, lo local manda.
  if (remote && Object.keys(useStore.getState().dirty).length === 0) useStore.setState({ data: remote });
  return remote;
}

let running: Promise<UserData | null> | null = null;

/** Envía lo pendiente y trae lo del servidor. En modo local no hace nada. */
export function syncNow(): Promise<UserData | null> {
  if (!isSupabaseConfigured) return Promise.resolve(useStore.getState().data);
  running ??= checkOwner()
    .then(push)
    .then(pull)
    .then((data) => {
      useStore.setState({ syncError: null });
      return data;
    })
    .catch((error: { message?: string; code?: string }) => {
      useStore.setState({ syncError: error.message ?? "Sin conexión" });
      throw error;
    })
    .finally(() => {
      running = null;
    });
  return running;
}

/** Sincroniza al haber cambios, al volver la red y al regresar a la app. */
export function startAutoSync(): () => void {
  if (!isSupabaseConfigured) return () => {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  const run = () => void syncNow().catch(() => {});
  const unsubscribe = useStore.subscribe((state, previous) => {
    // Solo ante cambios nuevos: confirmar envíos no debe volver a disparar el ciclo.
    if (!Object.entries(state.dirty).some(([key, rev]) => previous.dirty[key] !== rev)) return;
    clearTimeout(timer);
    timer = setTimeout(run, 800);
  });
  const onVisible = () => document.visibilityState === "visible" && run();
  window.addEventListener("online", run);
  document.addEventListener("visibilitychange", onVisible);
  return () => {
    clearTimeout(timer);
    unsubscribe();
    window.removeEventListener("online", run);
    document.removeEventListener("visibilitychange", onVisible);
  };
}
