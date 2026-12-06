export type Units = "imperial" | "metric";
export type Sex = "male" | "female" | "other";
export type Goal = "muscle" | "strength" | "fat_loss" | "maintain";
export type Level = "beginner" | "intermediate" | "advanced";
export type Place = "gym" | "basic_gym" | "home";
export type SessionMinutes = 45 | 60 | 75 | 90;
export type WeekStart = "monday" | "sunday";
/** Unidad de las medidas corporales; es independiente de la del peso. */
export type LengthUnit = "cm" | "in";
export type ProgramId = "ppl" | "upper-lower" | "full-body" | "fuerza-5x5";

export interface SetEntry {
  weightKg: number;
  reps: number;
  completed: boolean;
}

/** Fecha local del usuario en formato YYYY-MM-DD (RN-11). */
export type LocalDate = string;
