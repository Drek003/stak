import type { ProgramId } from "@/lib/domain/types";
import { LEGAL_VERSION } from "@/lib/legal";
import type { Answers } from "./onboarding";

/** Argumento de la función `complete_onboarding` de la base de datos. */
export function onboardingPayload(answers: Answers, programId: ProgramId, legalAcceptedAt: string | null, timezone: string) {
  return {
    units: answers.units,
    age: answers.age,
    height_cm: Math.round(answers.heightCm * 100) / 100,
    weight_kg: Math.round(answers.weightKg * 1000) / 1000,
    sex: answers.sex,
    goal: answers.goal,
    days_per_week: answers.daysPerWeek,
    level: answers.level,
    place: answers.place,
    session_minutes: answers.sessionMinutes,
    reminder_enabled: answers.reminderEnabled,
    timezone,
    program_id: programId,
    legal_version: LEGAL_VERSION,
    legal_accepted_at: legalAcceptedAt,
  };
}
