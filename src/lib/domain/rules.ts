import { addDays, isoWeekday, startOfWeek } from "./dates";
import type { LocalDate, SetEntry, WeekStart } from "./types";

/** RN-02: suma de peso × reps de las series completadas. */
export function volumeKg(sets: SetEntry[]): number {
  return sets.reduce((sum, s) => (s.completed ? sum + s.weightKg * s.reps : sum), 0);
}

/** RN-04: 1RM estimado (Epley), solo para series de 1 a 12 reps. */
export function estimate1RM(weightKg: number, reps: number): number | null {
  if (weightKg <= 0 || reps < 1 || reps > 12) return null;
  return weightKg * (1 + reps / 30);
}

/** RN-05: 45 s de trabajo más el descanso por serie, redondeado a múltiplos de 5 min. */
export function routineMinutes(exercises: { sets: number; restSec: number }[]): number {
  const seconds = exercises.reduce((sum, e) => sum + e.sets * (45 + e.restSec), 0);
  if (seconds === 0) return 0;
  return Math.max(5, Math.round(seconds / 300) * 5);
}

export type RecordType = "max_weight" | "best_set" | "max_reps_at_weight" | "best_1rm";

export interface NewRecord {
  type: RecordType;
  value: number;
  weightKg: number;
}

/**
 * RN-03 y CA-M5-05: un récord solo cuenta si supera el mejor valor previo del
 * ejercicio. La primera vez que se hace un ejercicio no genera récords.
 */
export function findRecords(session: SetEntry[], history: SetEntry[]): NewRecord[] {
  const done = session.filter((s) => s.completed && s.reps > 0);
  const past = history.filter((s) => s.completed && s.reps > 0);
  if (done.length === 0 || past.length === 0) return [];

  const records: NewRecord[] = [];
  const check = (type: RecordType, metric: (s: SetEntry) => number | null) => {
    const best = (sets: SetEntry[]) =>
      sets.reduce<{ value: number; weightKg: number } | null>((acc, s) => {
        const value = metric(s);
        if (value === null || value <= 0 || (acc && value <= acc.value)) return acc;
        return { value, weightKg: s.weightKg };
      }, null);
    const now = best(done);
    const before = best(past);
    if (now && before && now.value > before.value) records.push({ type, ...now });
  };

  check("max_weight", (s) => s.weightKg);
  check("best_set", (s) => s.weightKg * s.reps);
  check("best_1rm", (s) => estimate1RM(s.weightKg, s.reps));

  // Más reps con un mismo peso: solo se compara con pesos ya usados antes.
  for (const weightKg of new Set(done.map((s) => s.weightKg))) {
    const reps = (sets: SetEntry[]) =>
      Math.max(0, ...sets.filter((s) => s.weightKg === weightKg).map((s) => s.reps));
    if (reps(past) > 0 && reps(done) > reps(past)) {
      records.push({ type: "max_reps_at_weight", value: reps(done), weightKg });
    }
  }
  return records;
}

export type DayStatus = "trained" | "missed" | "rest" | "today";

/**
 * RN-07: estado de cada uno de los últimos `count` días, del más antiguo a hoy.
 * Los días anteriores al inicio del programa se muestran como descanso.
 */
export function lastDays(options: {
  today: LocalDate;
  trained: Set<LocalDate>;
  /** Días de entreno ISO (1 = lunes … 7 = domingo). */
  trainingWeekdays: Set<number>;
  programStart: LocalDate;
  count?: number;
}): { date: LocalDate; status: DayStatus }[] {
  const { today, trained, trainingWeekdays, programStart, count = 30 } = options;
  return Array.from({ length: count }, (_, i) => {
    const date = addDays(today, i - count + 1);
    let status: DayStatus;
    if (trained.has(date)) status = "trained";
    else if (date === today) status = "today";
    else if (date >= programStart && trainingWeekdays.has(isoWeekday(date))) status = "missed";
    else status = "rest";
    return { date, status };
  });
}

/**
 * RN-06 (P-18: hay que cumplir la meta semanal). La semana en curso suma si ya se
 * cumplió, pero no rompe la racha mientras siga abierta.
 */
export function streakWeeks(options: {
  /** Una fecha local por sesión completada. */
  sessionDates: LocalDate[];
  weeklyGoal: number;
  today: LocalDate;
  weekStart?: WeekStart;
}): number {
  const { sessionDates, weeklyGoal, today, weekStart = "monday" } = options;
  if (weeklyGoal < 1) return 0;
  const perWeek = new Map<LocalDate, number>();
  for (const date of sessionDates) {
    const week = startOfWeek(date, weekStart);
    perWeek.set(week, (perWeek.get(week) ?? 0) + 1);
  }
  const met = (week: LocalDate) => (perWeek.get(week) ?? 0) >= weeklyGoal;

  let week = startOfWeek(today, weekStart);
  let streak = met(week) ? 1 : 0;
  for (week = addDays(week, -7); met(week); week = addDays(week, -7)) streak++;
  return streak;
}
