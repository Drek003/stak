import { currentMeasurementType } from "@/lib/domain/body";
import type { UserData } from "./types";

// Orden de envío: lo que otros referencian va primero.
const ORDER = ["profile", "settings", "cprogram", "program", "exercise", "note", "routine", "session", "weight", "measurement"];

export const sortKeys = (keys: string[]) =>
  [...keys].sort((a, b) => ORDER.indexOf(a.split(":")[0]) - ORDER.indexOf(b.split(":")[0]));

const LISTS = {
  cprogram: ["programs", null],
  exercise: ["exercises", null],
  routine: ["routines", null],
  session: ["sessions", "deletedSessions"],
  weight: ["weights", "deletedWeights"],
  measurement: ["measurements", "deletedMeasurements"],
} as const;

/** Argumento de `sync_push` con el estado actual de cada clave pendiente. */
export function buildChanges(data: UserData, keys: string[]): Record<string, unknown> {
  const changes: Record<string, unknown> = {};
  const push = (name: string, value: unknown) => ((changes[name] ??= []) as unknown[]).push(value);

  for (const key of sortKeys(keys)) {
    const [kind, ...rest] = key.split(":");
    const id = rest.join(":");
    if (kind === "profile") changes.profile = data.profile;
    else if (kind === "settings") changes.settings = data.settings;
    else if (kind === "program") {
      // null = dejó de seguir el programa: el servidor desactiva el que tenga activo.
      changes.program = data.program;
    } else if (kind === "note") {
      changes.notes = { ...(changes.notes as object), [id]: data.notes[id] ?? "" };
    } else if (kind in LISTS) {
      const [list, deleted] = LISTS[kind as keyof typeof LISTS];
      const item = data[list].find((x) => x.id === id);
      if (item) push(list, item);
      else if (deleted) push(deleted, id);
    }
  }
  return changes;
}

// Postgres devuelve "…+00:00" y la app escribe "…Z". Las fechas se comparan como texto,
// así que todo lo que llega se pasa al formato de la app.
const iso = <T extends string | null>(value: T) => (value ? new Date(value).toISOString() : value) as T;

export function normalizePulled(data: UserData): UserData {
  return {
    ...data,
    settings: { ...data.settings, lengthUnit: data.settings.lengthUnit ?? "cm" },
    measurements: data.measurements.map((m) => ({ ...m, type: currentMeasurementType(m.type) })),
    programs: (data.programs ?? []).map((p) => ({ ...p, createdAt: iso(p.createdAt), archivedAt: iso(p.archivedAt) })),
    profile: { ...data.profile, createdAt: iso(data.profile.createdAt) },
    exercises: data.exercises.map((e) => ({ ...e, archivedAt: iso(e.archivedAt) })),
    routines: data.routines.map((r) => ({ ...r, createdAt: iso(r.createdAt), archivedAt: iso(r.archivedAt) })),
    sessions: data.sessions.map((s) => ({ ...s, startedAt: iso(s.startedAt), endedAt: iso(s.endedAt) })),
    weights: data.weights.map((w) => ({ ...w, measuredAt: iso(w.measuredAt) })),
  };
}
