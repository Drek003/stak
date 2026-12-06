import type { Session, SessionExercise, WorkSet } from "@/lib/data/types";
import { addDays, isoWeekday, startOfWeek } from "./dates";
import { estimate1RM, findRecords, volumeKg, type NewRecord } from "./rules";
import type { LocalDate, SetEntry, WeekStart } from "./types";

// Todas las cifras de Inicio, Historial, Estadísticas y Resumen salen de aquí.

export const completedSets = (e: SessionExercise): WorkSet[] => e.sets.filter((s) => s.completed);

/** Serie en la forma que usan las reglas RN-02 a RN-04. El peso corporal cuenta 0 (P-13). */
export const toEntry = (s: WorkSet): SetEntry => ({ weightKg: s.weightKg ?? 0, reps: s.reps ?? 0, completed: s.completed });

export const exerciseVolume = (e: SessionExercise) => volumeKg(e.sets.map(toEntry));

export interface Totals {
  workouts: number;
  sets: number;
  reps: number;
  volumeKg: number;
  seconds: number;
}

export function durationSec(session: Session): number {
  if (!session.endedAt) return 0;
  return Math.max(0, Math.round((Date.parse(session.endedAt) - Date.parse(session.startedAt)) / 1000));
}

export function totals(sessions: Session[]): Totals {
  const result: Totals = { workouts: sessions.length, sets: 0, reps: 0, volumeKg: 0, seconds: 0 };
  for (const session of sessions) {
    result.seconds += durationSec(session);
    for (const exercise of session.exercises) {
      const done = completedSets(exercise);
      result.sets += done.length;
      result.reps += done.reduce((sum, s) => sum + (s.reps ?? 0), 0);
      result.volumeKg += exerciseVolume(exercise);
    }
  }
  return result;
}

export const between = (sessions: Session[], from: LocalDate, to: LocalDate) =>
  sessions.filter((s) => s.localDate >= from && s.localDate <= to);

/** Totales de los últimos `days` días y de los `days` anteriores (P-12). */
export function periodComparison(sessions: Session[], today: LocalDate, days: number) {
  const from = addDays(today, 1 - days);
  return {
    current: totals(between(sessions, from, today)),
    previous: totals(between(sessions, addDays(from, -days), addDays(from, -1))),
  };
}

/** Variación en %, o null si no hay con qué comparar. */
export const percentChange = (now: number, before: number) =>
  before > 0 ? Math.round(((now - before) / before) * 100) : null;

/** Totales de las últimas `count` semanas, de la más antigua a la actual. */
export function weeklyTotals(sessions: Session[], today: LocalDate, count: number, weekStart: WeekStart) {
  const current = startOfWeek(today, weekStart);
  return Array.from({ length: count }, (_, i) => {
    const from = addDays(current, (i - count + 1) * 7);
    return { from, ...totals(between(sessions, from, addDays(from, 6))) };
  });
}

/** Repeticiones por día de la semana en curso. */
export function weekDays(sessions: Session[], today: LocalDate, weekStart: WeekStart) {
  const from = startOfWeek(today, weekStart);
  return Array.from({ length: 7 }, (_, i) => {
    const date = addDays(from, i);
    return { date, weekday: isoWeekday(date), ...totals(sessions.filter((s) => s.localDate === date)) };
  });
}

/** Series completadas por grupo según el músculo principal (RN-08). */
export function setsByGroup<G extends string>(sessions: Session[], groupOf: (exercise: string) => G): Partial<Record<G, number>> {
  const result: Partial<Record<G, number>> = {};
  for (const session of sessions) {
    for (const exercise of session.exercises) {
      const count = completedSets(exercise).length;
      if (!count) continue;
      const group = groupOf(exercise.exercise);
      result[group] = (result[group] ?? 0) + count;
    }
  }
  return result;
}

export function topExercisesByVolume(sessions: Session[], limit = 3) {
  const volume = new Map<string, number>();
  for (const session of sessions) {
    for (const e of session.exercises) volume.set(e.exercise, (volume.get(e.exercise) ?? 0) + exerciseVolume(e));
  }
  return [...volume]
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([exercise, volumeKg]) => ({ exercise, volumeKg }));
}

/** Sesiones que incluyen el ejercicio con al menos una serie hecha, de la más antigua a la más nueva. */
export function exerciseHistory(sessions: Session[], exercise: string) {
  return [...sessions]
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
    .flatMap((session) => {
      const sets = session.exercises.filter((e) => e.exercise === exercise).flatMap(completedSets);
      return sets.length ? [{ session, sets }] : [];
    });
}

export const best1RM = (sets: WorkSet[]) =>
  sets.reduce<number | null>((best, s) => {
    const value = estimate1RM(s.weightKg ?? 0, s.reps ?? 0);
    return value !== null && (best === null || value > best) ? value : best;
  }, null);

export function exerciseRecords(sessions: Session[], exercise: string) {
  const history = exerciseHistory(sessions, exercise);
  const sets = history.flatMap((h) => h.sets);
  const maxBy = (metric: (s: WorkSet) => number) =>
    sets.reduce<WorkSet | null>((best, s) => (metric(s) > (best ? metric(best) : 0) ? s : best), null);
  return {
    history,
    maxWeight: maxBy((s) => s.weightKg ?? 0),
    bestSet: maxBy((s) => (s.weightKg ?? 0) * (s.reps ?? 0)),
    mostReps: maxBy((s) => s.reps ?? 0),
    best1RM: best1RM(sets),
  };
}

/** RN-13: la última sesión completada que incluyó el ejercicio, antes de `before`. */
export function previousSets(sessions: Session[], exercise: string, before: string): WorkSet[] {
  return exerciseHistory(sessions.filter((s) => s.startedAt < before), exercise).at(-1)?.sets ?? [];
}

export interface ExerciseRecord extends NewRecord {
  exercise: string;
}

/** RN-03: récords de una sesión frente a todo el historial anterior. Se calculan, no se guardan. */
export function sessionRecords(sessions: Session[], session: Session): ExerciseRecord[] {
  const earlier = sessions.filter((s) => s.id !== session.id && s.startedAt < session.startedAt);
  const keys = [...new Set(session.exercises.map((e) => e.exercise))];
  return keys.flatMap((exercise) => {
    const sets = session.exercises.filter((e) => e.exercise === exercise).flatMap((e) => e.sets.map(toEntry));
    const history = exerciseHistory(earlier, exercise).flatMap((h) => h.sets.map(toEntry));
    return findRecords(sets, history).map((r) => ({ ...r, exercise }));
  });
}

export interface RecordHighlight {
  exercise: string;
  /** La serie que logró el récord. */
  set: WorkSet;
  estimate: number | null;
  /** Mejora frente al mejor valor anterior: peso o 1RM en kg, reps, o volumen de la serie en kg. */
  improvement: { kind: "weight" | "reps" | "1rm" | "volume"; delta: number };
}

/** Un renglón por ejercicio con récord en la sesión, con la mejora más visible. */
export function recordHighlights(sessions: Session[], session: Session): RecordHighlight[] {
  const records = sessionRecords(sessions, session);
  const earlier = sessions.filter((s) => s.id !== session.id && s.startedAt < session.startedAt);
  return [...new Set(records.map((r) => r.exercise))].map((exercise) => {
    const own = records.filter((r) => r.exercise === exercise);
    const past = exerciseRecords(earlier, exercise);
    const sets = session.exercises.filter((e) => e.exercise === exercise).flatMap(completedSets);
    const find = (type: ExerciseRecord["type"]) => own.find((r) => r.type === type);
    const volume = (s: WorkSet) => (s.weightKg ?? 0) * (s.reps ?? 0);
    const topAt = (weightKg: number) =>
      sets.filter((s) => (s.weightKg ?? 0) === weightKg).sort((a, b) => (b.reps ?? 0) - (a.reps ?? 0))[0];

    const weight = find("max_weight");
    const reps = find("max_reps_at_weight");
    const oneRm = find("best_1rm");
    let set: WorkSet;
    let improvement: RecordHighlight["improvement"];
    if (weight) {
      set = topAt(weight.weightKg);
      improvement = { kind: "weight", delta: weight.value - (past.maxWeight?.weightKg ?? 0) };
    } else if (reps) {
      set = topAt(reps.weightKg);
      const before = past.history
        .flatMap((h) => h.sets)
        .filter((s) => (s.weightKg ?? 0) === reps.weightKg)
        .reduce((max, s) => Math.max(max, s.reps ?? 0), 0);
      improvement = { kind: "reps", delta: reps.value - before };
    } else if (oneRm) {
      set = sets.reduce((best, s) => ((best1RM([s]) ?? 0) > (best1RM([best]) ?? 0) ? s : best));
      improvement = { kind: "1rm", delta: oneRm.value - (past.best1RM ?? 0) };
    } else {
      set = sets.reduce((best, s) => (volume(s) > volume(best) ? s : best));
      improvement = { kind: "volume", delta: volume(set) - (past.bestSet ? volume(past.bestSet) : 0) };
    }
    return { exercise, set, estimate: best1RM([set]), improvement };
  });
}

/** Días de un mes en semanas completas; null = hueco antes o después del mes (CA-M6-03). */
export function monthGrid(month: string, weekStart: WeekStart): (LocalDate | null)[] {
  const first = `${month}-01`;
  const lead = (weekStart === "monday" ? isoWeekday(first) - 1 : isoWeekday(first) % 7);
  const cells: (LocalDate | null)[] = Array(lead).fill(null);
  for (let date = first; date.startsWith(month); date = addDays(date, 1)) cells.push(date);
  while (cells.length % 7) cells.push(null);
  return cells;
}

/** Mes anterior o siguiente en formato YYYY-MM. */
export function shiftMonth(month: string, delta: number): string {
  const [year, m] = month.split("-").map(Number);
  return new Date(Date.UTC(year, m - 1 + delta, 1)).toISOString().slice(0, 7);
}
