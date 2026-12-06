import type { Equipment, MuscleGroup, Tracking } from "@/lib/data/types";
import { MUSCLE_OPTIONS, type Gear } from "./labels";

export interface ExerciseInfo {
  key: string;
  name: string;
  nameEn?: string;
  group: MuscleGroup;
  target?: string;
  secondary: string[];
  equipment: Equipment;
  /** Equipo con más detalle (barra Z, máquina Smith…); si falta, es `equipment`. */
  gear?: Gear;
  tracking: Tracking;
  alternatives: string[];
  custom: boolean;
  archived: boolean;
}

/** Minúsculas y sin tildes (RF-M3-02). */
export const normalize = (text: string) => text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

// El dataset solo trae nombres en inglés: se busca en español por equivalencias, además del nombre traducido.
const SYNONYMS: [RegExp, string][] = [
  [/squat/, "sentadilla"], [/bench press/, "press de banca press banca"], [/deadlift/, "peso muerto"],
  [/romanian/, "rumano"], [/pull-?up|chin-?up/, "dominadas"], [/\brow\b/, "remo"], [/lunge/, "zancada estocada desplante"],
  [/raise/, "elevacion elevaciones"], [/fly/, "aperturas"], [/\bdip/, "fondos"], [/push-?up/, "flexiones lagartijas"],
  [/pulldown/, "jalon"], [/extension/, "extension"], [/plank/, "plancha"], [/crunch|sit-?up/, "abdominales encogimiento"],
  [/calf/, "pantorrilla gemelos"], [/shrug/, "encogimiento de hombros"], [/lateral/, "laterales"],
  [/incline/, "inclinado"], [/decline/, "declinado"], [/seated/, "sentado"], [/standing/, "de pie"],
  [/lying/, "acostado tumbado"], [/dumbbell/, "mancuerna mancuernas"], [/barbell/, "barra"], [/cable/, "polea"],
  [/machine|lever|smith|sled/, "maquina"], [/kettlebell/, "pesa rusa"], [/overhead|military|shoulder press/, "press militar hombro"],
  [/leg press/, "prensa de piernas"], [/leg curl/, "curl femoral"], [/hip thrust/, "empuje de cadera"],
  [/kickback/, "patada"], [/pushdown/, "triceps polea"], [/\brun/, "correr carrera"], [/walk/, "caminar"],
  [/bike|cycl/, "bicicleta"], [/jump/, "salto"], [/twist/, "giro"], [/chest/, "pecho"], [/\bback\b/, "espalda"],
  [/shoulder/, "hombro"], [/close.grip/, "agarre cerrado"], [/wide.grip/, "agarre ancho"], [/reverse/, "inverso"],
];

export function searchText(name: string, nameEn = ""): string {
  const extra = SYNONYMS.filter(([pattern]) => pattern.test(nameEn)).map(([, words]) => words);
  return normalize([name, nameEn, ...extra].join(" "));
}

const STOPWORDS = new Set(["de", "con", "en", "el", "la", "al", "a"]);

export interface ExerciseFilter {
  /** `target` del dataset (pectorals, lats…). Vacío o ausente = todos. */
  muscles?: string[];
  /** Equipo (barbell, smith…). Vacío o ausente = todos. */
  gears?: string[];
}

type Searchable = {
  name: string; text: string; group: MuscleGroup; target?: string; equipment: Equipment; gear?: string;
};

export const gearOf = (e: { equipment: Equipment; gear?: Gear }): Gear => e.gear ?? e.equipment;

const GROUP_OF = new Map(MUSCLE_OPTIONS.map((m) => [m.value, m.group]));

/** Los ejercicios propios no tienen músculo concreto: cuentan en los músculos de su grupo. */
export function matchesMuscle(e: { group: MuscleGroup; target?: string }, muscles: string[] | undefined) {
  if (!muscles?.length) return true;
  return muscles.some((m) => (e.target ? e.target === m : GROUP_OF.get(m) === e.group));
}

export const matchesGear = (e: { equipment: Equipment; gear?: string }, gears: string[] | undefined) =>
  !gears?.length || gears.includes(e.gear ?? e.equipment);

/** Todas las palabras buscadas deben aparecer; primero los que empiezan por la búsqueda. */
export function searchExercises<T extends Searchable>(list: T[], query: string, filter: ExerciseFilter = {}): T[] {
  const q = normalize(query);
  const words = q.split(/\s+/).filter((w) => w && !STOPWORDS.has(w));
  const found = list.filter(
    (e) => matchesMuscle(e, filter.muscles) && matchesGear(e, filter.gears) && words.every((w) => e.text.includes(w)),
  );
  if (!q) return found;
  const rank = (e: T) => (normalize(e.name).startsWith(q) ? 0 : 1);
  return found.sort((a, b) => rank(a) - rank(b) || a.name.length - b.name.length);
}
