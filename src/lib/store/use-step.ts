"use client";

import { useEffect } from "react";
import { useOnboarding, type OnboardingStep } from "./onboarding";

/** Recuerda el paso actual para retomarlo si se cierra la app (CA-M1-05). */
export function useStep(step: OnboardingStep) {
  const setStep = useOnboarding((s) => s.setStep);
  useEffect(() => {
    setStep(step);
  }, [step, setStep]);
}
