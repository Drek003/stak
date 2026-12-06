"use client";

// El entreno en curso: se guarda en el dispositivo a cada toque (CA-M5-02).

import { previousSets } from "@/lib/domain/stats";
import { prefillSets, startSession } from "@/lib/domain/workout";
import { saveSession, today } from "./actions";
import { newId } from "./id";
import { useStore, type Workout } from "./store";
import type { Routine, Session, SessionExercise, Tracking } from "./types";

export function beginWorkout(routine: Routine, trackingOf: (exercise: string) => Tracking) {
  const { data } = useStore.getState();
  if (!data) return;
  const session = startSession({
    routine,
    history: data.sessions,
    trackingOf,
    now: new Date().toISOString(),
    localDate: today(data),
  });
  useStore.setState({ workout: { session, index: 0, rest: null } });
}

export function updateWorkout(recipe: (workout: Workout) => Partial<Workout>) {
  useStore.setState((s) => (s.workout ? { workout: { ...s.workout, ...recipe(s.workout) } } : s));
}

export function updateExercise(id: string, recipe: (exercise: SessionExercise) => SessionExercise) {
  updateWorkout(({ session }) => ({
    session: { ...session, exercises: session.exercises.map((e) => (e.id === id ? recipe(e) : e)) },
  }));
}

const REST_STEP = 15;

/** RF-M5-05 y RF-M5-07: marcar arranca el descanso; desmarcar no lo toca. */
export function toggleSet(exerciseId: string, setId: string) {
  const exercise = useStore.getState().workout?.session.exercises.find((e) => e.id === exerciseId);
  if (!exercise) return;
  const completed = !exercise.sets.find((s) => s.id === setId)?.completed;
  updateExercise(exerciseId, (e) => ({ ...e, sets: e.sets.map((s) => (s.id === setId ? { ...s, completed } : s)) }));
  if (completed) updateWorkout(() => ({ rest: { endsAt: Date.now() + exercise.restSec * 1000, totalSec: exercise.restSec } }));
}

export function adjustRest(direction: 1 | -1) {
  updateWorkout(({ rest }) => {
    if (!rest) return {};
    const delta = direction * REST_STEP;
    return { rest: { endsAt: rest.endsAt + delta * 1000, totalSec: Math.max(REST_STEP, rest.totalSec + delta) } };
  });
}

export const stopRest = () => updateWorkout(() => ({ rest: null }));

export const goToExercise = (index: number) => updateWorkout(() => ({ index }));

export function removeExercise(id: string) {
  updateWorkout(({ session, index }) => {
    const exercises = session.exercises.filter((e) => e.id !== id);
    return { session: { ...session, exercises }, index: Math.min(index, Math.max(0, exercises.length - 1)) };
  });
}

/**
 * Cambia el ejercicio sin perder lo hecho: las series marcadas se quedan con el ejercicio
 * anterior y las que faltan pasan al nuevo.
 */
export function swapExercise(id: string, exercise: string, tracking: Tracking) {
  const history = useStore.getState().data?.sessions ?? [];
  updateWorkout(({ session, index }) => {
    const at = session.exercises.findIndex((e) => e.id === id);
    const old = session.exercises[at];
    if (!old) return {};
    const done = old.sets.filter((s) => s.completed);
    const next: SessionExercise = {
      id: newId(),
      exercise,
      restSec: old.restSec,
      notes: null,
      sets: prefillSets(
        Math.max(1, old.sets.length - done.length),
        previousSets(history, exercise, session.startedAt),
        old.sets[0]?.reps ?? null,
        tracking,
      ),
    };
    const exercises = [...session.exercises];
    exercises.splice(at, 1, ...(done.length ? [{ ...old, sets: done }, next] : [next]));
    return { session: { ...session, exercises }, index: done.length && at === index ? at + 1 : index };
  });
}

export const discardWorkout = () => useStore.setState({ workout: null });

/** Guarda solo lo hecho: las series sin marcar y los ejercicios sin ninguna se quedan fuera. */
export function finishWorkout(): Session | null {
  const { workout } = useStore.getState();
  if (!workout) return null;
  const session: Session = {
    ...workout.session,
    endedAt: new Date().toISOString(),
    exercises: workout.session.exercises
      .map((e) => ({ ...e, sets: e.sets.filter((s) => s.completed) }))
      .filter((e) => e.sets.length > 0),
  };
  saveSession(session);
  useStore.setState({ workout: null });
  return session;
}
