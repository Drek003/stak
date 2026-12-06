import { newId } from "@/lib/data/id";
import type { Routine, Session, SessionExercise, Tracking, WorkSet } from "@/lib/data/types";
import { previousSets } from "./stats";
import type { LocalDate } from "./types";

export const MAX_SETS = 10;

export const emptySet = (): WorkSet => ({
  id: newId(), weightKg: null, reps: null, durationSec: null, distanceM: null, completed: false,
});

/** Series precargadas con lo de la última vez (RF-M5-04, RN-13). */
export function prefillSets(count: number, previous: WorkSet[], reps: number | null, tracking: Tracking): WorkSet[] {
  return Array.from({ length: count }, (_, i) => {
    const before = previous[i] ?? previous.at(-1);
    const set = emptySet();
    if (tracking === "weight_reps") set.weightKg = before?.weightKg ?? null;
    if (tracking === "weight_reps" || tracking === "reps") set.reps = before?.reps ?? reps;
    if (tracking === "time" || tracking === "distance") set.durationSec = before?.durationSec ?? null;
    if (tracking === "distance") set.distanceM = before?.distanceM ?? null;
    return set;
  });
}

/** RF-M5-01: sesión nueva a partir de una rutina. */
export function startSession(options: {
  routine: Routine;
  history: Session[];
  trackingOf: (exercise: string) => Tracking;
  now: string;
  localDate: LocalDate;
}): Session {
  const { routine, history, trackingOf, now, localDate } = options;
  return {
    id: newId(),
    routineId: routine.id,
    routineName: routine.name,
    startedAt: now,
    endedAt: null,
    localDate,
    effort: null,
    exercises: routine.exercises.map((e): SessionExercise => ({
      id: newId(),
      exercise: e.exercise,
      restSec: e.restSec,
      notes: null,
      sets: prefillSets(e.sets, previousSets(history, e.exercise, now), e.repsMin, trackingOf(e.exercise)),
    })),
  };
}

export const setCounts = (session: Session) => {
  const sets = session.exercises.flatMap((e) => e.sets);
  return { done: sets.filter((s) => s.completed).length, planned: sets.length };
};
