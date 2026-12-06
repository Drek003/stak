"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { idbStorage } from "@/lib/data/idb-storage";
import type { Goal, Level, Place, ProgramId, SessionMinutes, Sex, Units } from "@/lib/domain/types";
import { lbToKg } from "@/lib/domain/units";

export interface Answers {
  units: Units;
  age: number;
  heightCm: number;
  weightKg: number;
  sex: Sex;
  goal: Goal;
  daysPerWeek: number;
  level: Level;
  place: Place;
  sessionMinutes: SessionMinutes;
  reminderEnabled: boolean;
}

export type OnboardingStep =
  | "/onboarding/datos"
  | "/onboarding/objetivo"
  | "/onboarding/experiencia"
  | "/onboarding/cuenta"
  | "/onboarding/plan";

interface State {
  answers: Answers;
  /** Paso pendiente, para retomar donde se quedó (CA-M1-05). */
  step: OnboardingStep | null;
  legalAcceptedAt: string | null;
  /** Solo en modo local: el onboarding terminado en este dispositivo. */
  completed: { at: string; programId: ProgramId; startedOn: string } | null;
  update: (changes: Partial<Answers>) => void;
  setStep: (step: OnboardingStep | null) => void;
  acceptLegal: () => void;
  complete: (programId: ProgramId, startedOn: string) => void;
  reset: () => void;
}

// Valores iniciales del diseño.
const initial = {
  answers: {
    units: "imperial",
    age: 24,
    heightCm: 175,
    weightKg: lbToKg(155),
    sex: "male",
    goal: "muscle",
    daysPerWeek: 6,
    level: "intermediate",
    place: "gym",
    sessionMinutes: 75,
    reminderEnabled: true,
  } as Answers,
  step: null,
  legalAcceptedAt: null,
  completed: null,
};

export const useOnboarding = create<State>()(
  persist(
    (setState) => ({
      ...initial,
      update: (changes) => setState((s) => ({ answers: { ...s.answers, ...changes } })),
      setStep: (step) => setState({ step }),
      acceptLegal: () => setState((s) => ({ legalAcceptedAt: s.legalAcceptedAt ?? new Date().toISOString() })),
      complete: (programId, startedOn) =>
        setState({ step: null, completed: { at: new Date().toISOString(), programId, startedOn } }),
      reset: () => setState(initial),
    }),
    { name: "stak-onboarding", version: 1, storage: idbStorage<Partial<State>>(), skipHydration: true },
  ),
);

/** true cuando ya se leyó lo guardado en el dispositivo. */
export function useHydrated(): boolean {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => {
    if (useOnboarding.persist.hasHydrated()) {
      setHydrated(true);
      return;
    }
    const unsubscribe = useOnboarding.persist.onFinishHydration(() => setHydrated(true));
    void useOnboarding.persist.rehydrate();
    return unsubscribe;
  }, []);
  return hydrated;
}
