import { PROGRAMS } from "@/lib/domain/programs";
import { addDays, isoWeekday } from "@/lib/domain/dates";
import type { LocalDate } from "@/lib/domain/types";
import type { Routine, UserData } from "./types";

export const activeRoutines = (data: UserData) =>
  data.routines
    .filter((r) => !r.archivedAt)
    .sort((a, b) => Number(!a.programId) - Number(!b.programId) || a.position - b.position || a.createdAt.localeCompare(b.createdAt));

/** La rutina que toca ese día: primero las del programa activo. null = descanso (CA-M4-05). */
export function routineFor(data: UserData, date: LocalDate): Routine | null {
  const weekday = isoWeekday(date);
  return activeRoutines(data).find((r) => r.weekdays.includes(weekday)) ?? null;
}

/** Días de la semana (1 = lunes) con entreno planificado. */
export const trainingWeekdays = (data: UserData) => new Set(activeRoutines(data).flatMap((r) => r.weekdays));

/** RN-12. */
export function weeklyGoal(data: UserData): number {
  const programDays = new Set(
    activeRoutines(data).filter((r) => r.programId === data.program?.programId).flatMap((r) => r.weekdays),
  );
  return programDays.size || data.profile.daysPerWeek;
}

/** RF-M4-04 y P-07: semana actual del programa y si ya terminó. */
export function programProgress(data: UserData, today: LocalDate) {
  if (!data.program) return null;
  const program = PROGRAMS[data.program.programId];
  let week = 1;
  while (addDays(data.program.startedOn, week * 7) <= today) week++;
  return { program, week: Math.min(week, program.weeks), completed: week > program.weeks };
}
