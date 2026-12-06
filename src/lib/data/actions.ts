"use client";

import { toLocalDate } from "@/lib/domain/dates";
import { programRoutines, programWeekdays } from "@/lib/domain/templates";
import type { ProgramId } from "@/lib/domain/types";
import { newId } from "./id";
import { change, useStore } from "./store";
import type {
  BodyWeight, CustomExercise, Measurement, Profile, Routine, Session, Settings, UserData,
} from "./types";

const upsert = <T extends { id: string }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];

const routineKeys = (routines: Routine[]) => routines.map((r) => `routine:${r.id}`);

export const today = (data: UserData) => toLocalDate(new Date(), data.settings.timezone);

/** Crea las rutinas del programa activo si nunca se han copiado (primer acceso). */
export function ensureProgramRoutines() {
  const data = useStore.getState().data;
  if (!data?.program || data.routines.some((r) => r.programId === data.program!.programId)) return;
  const created = programRoutines(data.program.programId, data.profile);
  change(routineKeys(created), (d) => ({ routines: [...d.routines, ...created] }));
}

/** CA-M4-01: un solo programa activo; las rutinas del anterior se archivan (RN-15). */
export function activateProgram(programId: ProgramId) {
  const data = useStore.getState().data;
  if (!data) return;
  const now = new Date().toISOString();
  const archived = data.routines
    .filter((r) => r.programId && !r.archivedAt)
    .map((r) => ({ ...r, archivedAt: now }));
  const created = programRoutines(programId, data.profile, now);
  change(["program", ...routineKeys([...archived, ...created])], (d) => ({
    program: { id: newId(), programId, startedOn: today(d) },
    routines: [...d.routines.map((r) => archived.find((a) => a.id === r.id) ?? r), ...created],
  }));
}

/** P-07: repetir el programa reinicia la cuenta de semanas y conserva tus rutinas. */
export function restartProgram() {
  change("program", (d) => ({ program: d.program && { id: newId(), programId: d.program.programId, startedOn: today(d) } }));
}

export function saveRoutine(routine: Routine) {
  change(`routine:${routine.id}`, (d) => ({ routines: upsert(d.routines, routine) }));
}

/** Se archiva: los entrenos hechos con ella no cambian (CA-M4-04). */
export function deleteRoutine(id: string) {
  change(`routine:${id}`, (d) => ({
    routines: d.routines.map((r) => (r.id === id ? { ...r, archivedAt: new Date().toISOString() } : r)),
  }));
}

// Una nota vacía desaparece, igual que en el servidor.
const withNote = (notes: Record<string, string>, exercise: string, note: string) => {
  const next = { ...notes, [exercise]: note.trim() };
  if (!next[exercise]) delete next[exercise];
  return next;
};

export function saveExercise(exercise: CustomExercise) {
  change(`exercise:${exercise.id}`, (d) => ({ exercises: upsert(d.exercises, exercise) }));
}

export function saveNote(exercise: string, note: string) {
  if ((useStore.getState().data?.notes[exercise] ?? "") === note.trim()) return;
  change(`note:${exercise}`, (d) => ({ notes: withNote(d.notes, exercise, note) }));
}

export function saveSession(session: Session) {
  change(`session:${session.id}`, (d) => ({
    sessions: upsert(d.sessions, session).sort((a, b) => a.startedAt.localeCompare(b.startedAt)),
  }));
}

export function deleteSession(id: string) {
  change(`session:${id}`, (d) => ({ sessions: d.sessions.filter((s) => s.id !== id) }));
}

const byInstant = (a: BodyWeight, b: BodyWeight) => Date.parse(a.measuredAt) - Date.parse(b.measuredAt);

export function saveWeight(weight: BodyWeight) {
  change(`weight:${weight.id}`, (d) => ({ weights: upsert(d.weights, weight).sort(byInstant) }));
}

export function deleteWeight(id: string) {
  change(`weight:${id}`, (d) => ({ weights: d.weights.filter((w) => w.id !== id) }));
}

export function saveMeasurement(measurement: Measurement) {
  change(`measurement:${measurement.id}`, (d) => ({
    measurements: upsert(d.measurements, measurement).sort((a, b) => a.date.localeCompare(b.date)),
  }));
}

export function deleteMeasurement(id: string) {
  change(`measurement:${id}`, (d) => ({ measurements: d.measurements.filter((m) => m.id !== id) }));
}

export function updateSettings(changes: Partial<Settings>) {
  change("settings", (d) => ({ settings: { ...d.settings, ...changes } }));
}

export function updateProfile(changes: Partial<Profile>) {
  const data = useStore.getState().data;
  if (!data) return;
  const profile = { ...data.profile, ...changes };
  change("profile", () => ({ profile }));
  // Cambiar los días por semana reubica las rutinas del programa activo.
  if (data.program && profile.daysPerWeek !== data.profile.daysPerWeek) {
    const weekdays = programWeekdays(data.program.programId, profile.daysPerWeek);
    const moved = data.routines
      .filter((r) => r.programId === data.program!.programId && !r.archivedAt)
      .map((r) => ({ ...r, weekdays: weekdays[r.name] ?? r.weekdays }));
    change(routineKeys(moved), (d) => ({ routines: d.routines.map((r) => moved.find((m) => m.id === r.id) ?? r) }));
  }
}
