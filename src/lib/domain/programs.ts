import type { Goal, ProgramId } from "./types";

export interface Program {
  id: string;
  name: string;
  level: string;
  daysPerWeek: number;
  weeks: number;
  description: string;
  /** Semana tipo de lunes (índice 0) a domingo; null = descanso. */
  week: (string | null)[];
}

/** Programa del catálogo: su id es uno de ProgramId. */
export type CatalogProgram = Program & { id: ProgramId };

// Debe coincidir con la semilla de supabase/migrations (lo comprueba una prueba).
export const PROGRAMS: Record<ProgramId, CatalogProgram> = {
  ppl: {
    id: "ppl",
    name: "Push · Pull · Legs",
    level: "Intermedio",
    daysPerWeek: 6,
    weeks: 8,
    description: "Cada grupo muscular dos veces por semana con alto volumen. Ideal para hipertrofia.",
    week: ["Push", "Pull", "Legs", "Push", "Pull", "Legs", null],
  },
  "upper-lower": {
    id: "upper-lower",
    name: "Upper / Lower",
    level: "Intermedio",
    daysPerWeek: 4,
    weeks: 10,
    description: "Torso y pierna alternados, con un día pesado y uno de volumen para cada uno.",
    week: ["Upper", "Lower", null, "Upper", "Lower", null, null],
  },
  "full-body": {
    id: "full-body",
    name: "Full Body",
    level: "Principiante",
    daysPerWeek: 3,
    weeks: 6,
    description: "Todo el cuerpo en cada sesión con los básicos. El mejor punto de partida.",
    week: ["Full", null, "Full", null, "Full", null, null],
  },
  "fuerza-5x5": {
    id: "fuerza-5x5",
    name: "Fuerza 5×5",
    level: "Todos los niveles",
    daysPerWeek: 3,
    weeks: 12,
    description: "Sentadilla, banca, peso muerto y press con progresión lineal de carga.",
    week: ["A", null, "B", null, "A", null, null],
  },
};

export const isCatalogProgram = (id: string): id is ProgramId => Object.hasOwn(PROGRAMS, id);

/** RN-01 (supuesto pendiente de validar por un entrenador, P-02). */
export function suggestProgram(goal: Goal, daysPerWeek: number): CatalogProgram {
  if (goal === "strength") return PROGRAMS["fuerza-5x5"];
  if (daysPerWeek <= 3) return PROGRAMS["full-body"];
  if (daysPerWeek === 4) return PROGRAMS["upper-lower"];
  return PROGRAMS.ppl;
}

export const REP_RANGE: Record<Goal, string> = {
  muscle: "8–12",
  strength: "3–6",
  fat_loss: "10–15",
  maintain: "8–12",
};

/**
 * Semana tipo ajustada a los días elegidos: si la persona puede menos días que el
 * programa (p. ej. 5 en Push · Pull · Legs), los últimos entrenos pasan a descanso.
 * Nunca se inventan días extra.
 */
export function planWeek(program: Program, daysChosen: number): (string | null)[] {
  let left = Math.min(daysChosen, program.daysPerWeek);
  return program.week.map((name) => (name && left-- > 0 ? name : null));
}
