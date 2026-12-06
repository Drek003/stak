import type { Goal, Level, LengthUnit, LocalDate, Place, ProgramId, SessionMinutes, Sex, Units, WeekStart } from "@/lib/domain/types";

// Forma de los datos del usuario. Es la misma que devuelve `sync_pull` y acepta `sync_push`.
// Pesos en kg y medidas en cm (RN-10).

export type MuscleGroup = "chest" | "back" | "legs" | "shoulders" | "arms" | "core" | "cardio";
export type Equipment =
  | "barbell" | "dumbbell" | "cable" | "machine" | "body_weight"
  | "band" | "kettlebell" | "weighted" | "stability_ball" | "other";
export type Tracking = "weight_reps" | "reps" | "time" | "distance";
export type MeasurementType =
  | "neck" | "chest" | "shoulders" | "waist" | "hips"
  | "biceps_l" | "biceps_r" | "forearm_l" | "forearm_r" | "thigh_l" | "thigh_r" | "calf_l" | "calf_r";

export interface Profile {
  name: string | null;
  sex: Sex;
  birthDate: LocalDate | null;
  heightCm: number;
  goal: Goal;
  level: Level;
  place: Place;
  daysPerWeek: number;
  sessionMinutes: SessionMinutes;
  weightGoalKg: number | null;
  createdAt: string;
}

export interface Settings {
  units: Units;
  /** Medidas corporales: cm de forma predeterminada. */
  lengthUnit: LengthUnit;
  weekStart: WeekStart;
  defaultRestSec: number;
  reminderEnabled: boolean;
  /** HH:MM */
  reminderTime: string;
  timezone: string;
}

/** Programa del catálogo (ProgramId) o programa propio (id de CustomProgram). */
export type ProgramRef = ProgramId | (string & {});

export interface ActiveProgram {
  id: string;
  programId: ProgramRef;
  startedOn: LocalDate;
}

/** Programa creado por la persona: un nombre, una duración y sus rutinas (routine.programId). */
export interface CustomProgram {
  id: string;
  name: string;
  weeks: number;
  createdAt: string;
  archivedAt: string | null;
}

export interface RoutineExercise {
  id: string;
  /** source_id del catálogo o id del ejercicio propio. */
  exercise: string;
  sets: number;
  repsMin: number;
  repsMax: number;
  restSec: number;
}

export interface Routine {
  id: string;
  name: string;
  programId: ProgramRef | null;
  /** 1 = lunes … 7 = domingo. */
  weekdays: number[];
  position: number;
  createdAt: string;
  archivedAt: string | null;
  exercises: RoutineExercise[];
}

export interface WorkSet {
  id: string;
  weightKg: number | null;
  reps: number | null;
  durationSec: number | null;
  distanceM: number | null;
  completed: boolean;
}

export interface SessionExercise {
  id: string;
  exercise: string;
  restSec: number;
  notes: string | null;
  sets: WorkSet[];
}

export interface Session {
  id: string;
  routineId: string | null;
  routineName: string;
  startedAt: string;
  endedAt: string | null;
  /** Día local en que empezó (CA-M6-02). */
  localDate: LocalDate;
  /** 1 (fácil) a 5 (máximo). */
  effort: number | null;
  exercises: SessionExercise[];
}

export interface BodyWeight {
  id: string;
  weightKg: number;
  measuredAt: string;
  fasted: boolean;
}

export interface Measurement {
  id: string;
  type: MeasurementType;
  valueCm: number;
  date: LocalDate;
}

export interface CustomExercise {
  id: string;
  name: string;
  group: MuscleGroup;
  equipment: Equipment;
  tracking: Tracking;
  archivedAt: string | null;
}

export interface UserData {
  profile: Profile;
  settings: Settings;
  program: ActiveProgram | null;
  /** Programas propios (los del catálogo viven en el código). */
  programs: CustomProgram[];
  exercises: CustomExercise[];
  notes: Record<string, string>;
  routines: Routine[];
  sessions: Session[];
  weights: BodyWeight[];
  measurements: Measurement[];
}
