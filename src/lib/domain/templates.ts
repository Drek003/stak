import { newId } from "@/lib/data/id";
import type { Routine, RoutineExercise } from "@/lib/data/types";
import { planWeek, PROGRAMS } from "./programs";
import type { Goal, Level, ProgramId } from "./types";

type Kind = "main" | "accessory";
/** [source_id del catálogo, tipo, series fijas, reps fijas] */
type Item = [string, Kind, number?, number?];

// Contenido de cada rutina de programa. Pendiente de validar por un entrenador (P-02).
export const TEMPLATES: Record<ProgramId, Record<string, Item[]>> = {
  ppl: {
    Push: [["0025", "main"], ["0314", "main"], ["0091", "main"], ["0334", "accessory"], ["0201", "accessory"], ["0188", "accessory"]],
    Pull: [["0032", "main"], ["0652", "main"], ["0027", "main"], ["2330", "accessory"], ["0203", "accessory"], ["0031", "accessory"]],
    Legs: [["0043", "main"], ["0739", "main"], ["0085", "main"], ["0586", "accessory"], ["0605", "accessory"]],
  },
  "upper-lower": {
    Upper: [["0025", "main"], ["0027", "main"], ["0091", "main"], ["2330", "accessory"], ["0031", "accessory"], ["0201", "accessory"]],
    Lower: [["0043", "main"], ["0085", "main"], ["0739", "accessory"], ["0586", "accessory"], ["0605", "accessory"]],
  },
  "full-body": {
    Full: [["0043", "main"], ["0025", "main"], ["0027", "main"], ["0405", "accessory"], ["0085", "accessory"], ["0472", "accessory"]],
  },
  "fuerza-5x5": {
    A: [["0043", "main", 5, 5], ["0025", "main", 5, 5], ["0027", "main", 5, 5]],
    B: [["0043", "main", 5, 5], ["0091", "main", 5, 5], ["0032", "main", 1, 5]],
  },
};

const REPS: Record<Goal, Record<Kind, [number, number]>> = {
  muscle: { main: [6, 10], accessory: [10, 15] },
  strength: { main: [3, 6], accessory: [6, 10] },
  fat_loss: { main: [10, 12], accessory: [12, 15] },
  maintain: { main: [8, 12], accessory: [10, 15] },
};
const SETS: Record<Level, Record<Kind, number>> = {
  beginner: { main: 3, accessory: 2 },
  intermediate: { main: 4, accessory: 3 },
  advanced: { main: 5, accessory: 4 },
};
const REST: Record<Kind, number> = { main: 150, accessory: 90 };

const ALIASES: [RegExp, string[]][] = [
  [/push|empuje|pecho/i, ["Push"]],
  [/pull|tir[oó]n|espalda/i, ["Pull"]],
  [/leg|pierna|lower|gl[uú]teo/i, ["Legs", "Lower"]],
  [/upper|torso|superior/i, ["Upper", "Push", "Pull"]],
  [/full|todo/i, ["Full", "A", "B"]],
];

/** RF-M4-08: sugerencias al agregar, según el nombre de la rutina. */
export function suggestedExercises(routineName: string): string[] {
  const names = ALIASES.find(([pattern]) => pattern.test(routineName))?.[1] ?? ["Full"];
  const items = Object.values(TEMPLATES).flatMap((program) => names.flatMap((n) => program[n] ?? []));
  return [...new Set(items.map(([exercise]) => exercise))];
}

/** Series y reps por defecto de un ejercicio que agrega la persona. */
export const defaultPrescription = (goal: Goal, level: Level) => ({
  sets: SETS[level].accessory,
  repsMin: REPS[goal].main[0],
  repsMax: REPS[goal].main[1],
});

/** Días de la semana (1 = lunes) en que toca cada rutina del programa. */
export function programWeekdays(programId: ProgramId, daysPerWeek: number): Record<string, number[]> {
  const days: Record<string, number[]> = {};
  planWeek(PROGRAMS[programId], daysPerWeek).forEach((name, i) => {
    if (name) (days[name] ??= []).push(i + 1);
  });
  return days;
}

/** Copia las rutinas de un programa para que la persona pueda editarlas (P-06). */
export function programRoutines(
  programId: ProgramId,
  options: { goal: Goal; level: Level; daysPerWeek: number },
  now = new Date().toISOString(),
): Routine[] {
  const weekdays = programWeekdays(programId, options.daysPerWeek);
  return Object.entries(TEMPLATES[programId]).map(([name, items], position) => ({
    id: newId(),
    name,
    programId,
    weekdays: weekdays[name] ?? [],
    position,
    createdAt: now,
    archivedAt: null,
    exercises: items.map(([exercise, kind, sets, reps]): RoutineExercise => {
      const [repsMin, repsMax] = reps ? [reps, reps] : REPS[options.goal][kind];
      return { id: newId(), exercise, sets: sets ?? SETS[options.level][kind], repsMin, repsMax, restSec: REST[kind] };
    }),
  }));
}
