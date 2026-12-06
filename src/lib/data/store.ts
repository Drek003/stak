"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { idbStorage } from "./idb-storage";
import { currentMeasurementType } from "@/lib/domain/body";
import type { Session, UserData } from "./types";

export interface Rest {
  /** Marca de tiempo en ms: así el descanso sigue contando con la app en segundo plano. */
  endsAt: number;
  totalSec: number;
}

export interface Workout {
  /** El entreno en curso vive solo en el dispositivo hasta terminarlo. */
  session: Session;
  index: number;
  rest: Rest | null;
}

interface State {
  /** "local" o el id del usuario de Supabase dueño de los datos guardados. */
  owner: string | null;
  data: UserData | null;
  /** Cambios por enviar: clave ("routine:<id>") → número de revisión. */
  dirty: Record<string, number>;
  workout: Workout | null;
  syncError: string | null;
}

export const emptyState: State = { owner: null, data: null, dirty: {}, workout: null, syncError: null };

export const useStore = create<State>()(
  persist(() => emptyState, {
    name: "stak-data",
    version: 3,
    // v2: programas propios. v3: unidad de medidas (cm) y medidas por lado. Las copias guardadas antes no lo tienen.
    migrate: (state, version) => {
      const old = state as State;
      if (!old.data) return old;
      let data = old.data;
      if (version < 2) data = { ...data, programs: data.programs ?? [] };
      if (version < 3) {
        data = {
          ...data,
          settings: { ...data.settings, lengthUnit: data.settings.lengthUnit ?? "cm" },
          measurements: data.measurements.map((m) => ({ ...m, type: currentMeasurementType(m.type) })),
        };
      }
      return { ...old, data };
    },
    storage: idbStorage<State>(),
    skipHydration: true,
  }),
);

let revision = Date.now();

/** Aplica un cambio a los datos del usuario y lo marca para sincronizar. */
export function change(keys: string | string[], recipe: (data: UserData) => Partial<UserData>) {
  useStore.setState((state) => {
    if (!state.data) return state;
    const dirty = { ...state.dirty };
    for (const key of [keys].flat()) dirty[key] = ++revision;
    return { data: { ...state.data, ...recipe(state.data) }, dirty };
  });
}

/** Para las pantallas de la zona privada, que solo se pintan con datos cargados. */
export function useData(): UserData {
  const data = useStore((s) => s.data);
  if (!data) throw new Error("useData fuera de la zona privada");
  return data;
}
