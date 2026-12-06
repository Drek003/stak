import { addDays } from "@/lib/domain/dates";
import type { LocalDate, ProgramId } from "@/lib/domain/types";
import type { Answers } from "@/lib/store/onboarding";
import { newId } from "./id";
import type { UserData } from "./types";

/** Datos iniciales del modo local, equivalentes a lo que crea `complete_onboarding`. */
export function newLocalData(
  answers: Answers,
  completed: { at: string; programId: ProgramId; startedOn: LocalDate },
  timezone: string,
): UserData {
  return {
    profile: {
      name: null,
      sex: answers.sex,
      birthDate: addDays(completed.startedOn, -Math.round(answers.age * 365.25)),
      heightCm: answers.heightCm,
      goal: answers.goal,
      level: answers.level,
      place: answers.place,
      daysPerWeek: answers.daysPerWeek,
      sessionMinutes: answers.sessionMinutes,
      weightGoalKg: null,
      createdAt: completed.at,
    },
    settings: {
      units: answers.units,
      lengthUnit: "cm",
      weekStart: "monday",
      defaultRestSec: 90,
      reminderEnabled: answers.reminderEnabled,
      reminderTime: "06:00",
      timezone,
    },
    program: { id: newId(), programId: completed.programId, startedOn: completed.startedOn },
    programs: [],
    exercises: [],
    notes: {},
    routines: [],
    sessions: [],
    weights: [{ id: newId(), weightKg: answers.weightKg, measuredAt: completed.at, fasted: false }],
    measurements: [],
  };
}
