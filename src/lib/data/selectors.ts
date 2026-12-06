import { addDays, isoWeekday } from "@/lib/domain/dates";
import { isCatalogProgram, planWeek, PROGRAMS, type Program } from "@/lib/domain/programs";
import type { LocalDate } from "@/lib/domain/types";
import type { Routine, UserData } from "./types";

const byPosition = (a: Routine, b: Routine) => a.position - b.position || a.createdAt.localeCompare(b.createdAt);

/** Rutinas que cuentan hoy: las propias y las del programa activo. Las de un programa propio
 *  que no está activo se guardan, pero no entran en la agenda. */
export const activeRoutines = (data: UserData) =>
  data.routines
    .filter((r) => !r.archivedAt && (!r.programId || r.programId === data.program?.programId))
    .sort((a, b) => Number(!a.programId) - Number(!b.programId) || byPosition(a, b));

/** Rutinas de un programa, activo o no. */
export const routinesOfProgram = (data: UserData, programId: string) =>
  data.routines.filter((r) => !r.archivedAt && r.programId === programId).sort(byPosition);

/** Semana tipo de un programa propio, a partir de los días de sus rutinas. */
export function customWeek(routines: Routine[]): (string | null)[] {
  return Array.from({ length: 7 }, (_, i) => routines.find((r) => r.weekdays.includes(i + 1))?.name ?? null);
}

export const customPrograms = (data: UserData) =>
  data.programs.filter((p) => !p.archivedAt).sort((a, b) => a.createdAt.localeCompare(b.createdAt));

/** Un programa del catálogo o uno propio, con la misma forma. */
export function programOf(data: UserData, id: string): Program | null {
  if (isCatalogProgram(id)) return PROGRAMS[id];
  const own = data.programs.find((p) => p.id === id);
  if (!own) return null;
  const week = customWeek(routinesOfProgram(data, id));
  return {
    id,
    name: own.name,
    level: "Personalizado",
    daysPerWeek: week.filter(Boolean).length,
    weeks: own.weeks,
    description: "",
    week,
  };
}

/** Semana tipo tal como se mostrará: la del catálogo se ajusta a los días de la persona. */
export const weekOf = (data: UserData, program: Program) =>
  isCatalogProgram(program.id) ? planWeek(program, data.profile.daysPerWeek) : program.week;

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
  const program = programOf(data, data.program.programId);
  if (!program) return null;
  let week = 1;
  while (addDays(data.program.startedOn, week * 7) <= today) week++;
  return { program, week: Math.min(week, program.weeks), completed: week > program.weeks };
}
