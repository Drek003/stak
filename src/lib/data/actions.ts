"use client";

import { toLocalDate } from "@/lib/domain/dates";
import { isCatalogProgram } from "@/lib/domain/programs";
import { programRoutines, programWeekdays } from "@/lib/domain/templates";
import { newId } from "./id";
import { change, useStore } from "./store";
import type {
  BodyWeight, CustomExercise, CustomProgram, Measurement, Profile, Routine, Session, Settings, UserData,
} from "./types";

const upsert = <T extends { id: string }>(list: T[], item: T) =>
  list.some((x) => x.id === item.id) ? list.map((x) => (x.id === item.id ? item : x)) : [...list, item];

const routineKeys = (routines: Routine[]) => routines.map((r) => `routine:${r.id}`);

export const today = (data: UserData) => toLocalDate(new Date(), data.settings.timezone);

/** Crea las rutinas del programa activo si nunca se han copiado (primer acceso). */
export function ensureProgramRoutines() {
  const data = useStore.getState().data;
  const programId = data?.program?.programId;
  // Un programa propio ya trae sus rutinas: no hay nada que copiar.
  if (!data || !programId || !isCatalogProgram(programId) || data.routines.some((r) => r.programId === programId)) return;
  const created = programRoutines(programId, data.profile);
  change(routineKeys(created), (d) => ({ routines: [...d.routines, ...created] }));
}

/**
 * CA-M4-01: un solo programa activo. Las rutinas copiadas del programa anterior se archivan
 * (RN-15); las de un programa propio se conservan en él, listas para volver a activarlo.
 */
export function activateProgram(programId: string) {
  const data = useStore.getState().data;
  if (!data) return;
  const now = new Date().toISOString();
  const archived = data.routines
    .filter((r) => r.programId && isCatalogProgram(r.programId) && !r.archivedAt)
    .map((r) => ({ ...r, archivedAt: now }));
  const created = isCatalogProgram(programId) ? programRoutines(programId, data.profile, now) : [];
  change(["program", ...routineKeys([...archived, ...created])], (d) => ({
    program: { id: newId(), programId, startedOn: today(d) },
    routines: [...d.routines.map((r) => archived.find((a) => a.id === r.id) ?? r), ...created],
  }));
}

/**
 * Dejar de seguir el programa sin activar otro. Las rutinas copiadas de un programa del
 * catálogo pasan a ser tuyas; las de un programa propio se quedan dentro de él.
 */
export function deactivateProgram() {
  const data = useStore.getState().data;
  if (!data?.program) return;
  const id = data.program.programId;
  const detached = isCatalogProgram(id)
    ? data.routines.filter((r) => r.programId === id && !r.archivedAt).map((r) => ({ ...r, programId: null }))
    : [];
  change(["program", ...routineKeys(detached)], (d) => ({
    program: null,
    routines: d.routines.map((r) => detached.find((x) => x.id === r.id) ?? r),
  }));
}

/**
 * Mete rutinas que ya existen en un programa propio. Las sueltas se mueven (dejan de ser
 * sueltas); las que pertenecen a otro programa se copian, para no desarmarlo.
 */
export function addRoutinesToProgram(programId: string, routineIds: string[]) {
  const data = useStore.getState().data;
  if (!data) return;
  const first = Math.max(-1, ...data.routines.filter((r) => r.programId === programId && !r.archivedAt).map((r) => r.position)) + 1;
  const picked = routineIds
    .map((id) => data.routines.find((r) => r.id === id && !r.archivedAt && r.programId !== programId))
    .filter((r): r is Routine => Boolean(r));
  const moved = picked.filter((r) => !r.programId);
  const copies = picked
    .filter((r) => r.programId)
    .map((r) => ({ ...r, id: newId(), exercises: r.exercises.map((e) => ({ ...e, id: newId() })), createdAt: new Date().toISOString() }));
  const next = [...moved, ...copies].map((r, i) => ({ ...r, programId, position: first + i }));
  if (!next.length) return;
  change(routineKeys(next), (d) => ({
    routines: [...d.routines.map((r) => next.find((x) => x.id === r.id) ?? r), ...next.filter((x) => !d.routines.some((r) => r.id === x.id))],
  }));
}

export function saveProgram(program: CustomProgram) {
  change(`cprogram:${program.id}`, (d) => ({ programs: upsert(d.programs, program) }));
}

/** Se archiva con sus rutinas; los entrenos hechos con ellas no cambian. */
export function deleteProgram(id: string) {
  const data = useStore.getState().data;
  if (!data) return;
  const now = new Date().toISOString();
  const routines = data.routines.filter((r) => r.programId === id && !r.archivedAt).map((r) => ({ ...r, archivedAt: now }));
  const active = data.program?.programId === id;
  change([`cprogram:${id}`, ...routineKeys(routines), ...(active ? ["program"] : [])], (d) => ({
    programs: d.programs.map((p) => (p.id === id ? { ...p, archivedAt: now } : p)),
    routines: d.routines.map((r) => routines.find((x) => x.id === r.id) ?? r),
    ...(active && { program: null }),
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
  const programId = data.program?.programId;
  if (programId && isCatalogProgram(programId) && profile.daysPerWeek !== data.profile.daysPerWeek) {
    const weekdays = programWeekdays(programId, profile.daysPerWeek);
    const moved = data.routines
      .filter((r) => r.programId === programId && !r.archivedAt)
      .map((r) => ({ ...r, weekdays: weekdays[r.name] ?? r.weekdays }));
    change(routineKeys(moved), (d) => ({ routines: d.routines.map((r) => moved.find((m) => m.id === r.id) ?? r) }));
  }
}
