import type { Equipment, MeasurementType, MuscleGroup, Tracking } from "@/lib/data/types";
import type { Goal } from "@/lib/domain/types";

export const GROUPS: MuscleGroup[] = ["chest", "back", "legs", "shoulders", "arms", "core", "cardio"];
export const GROUP_LABEL: Record<MuscleGroup, string> = {
  chest: "Pecho", back: "Espalda", legs: "Piernas", shoulders: "Hombros", arms: "Brazos", core: "Core", cardio: "Cardio",
};
export const EQUIPMENT_LABEL: Record<Equipment, string> = {
  barbell: "Barra", dumbbell: "Mancuernas", cable: "Polea", machine: "Máquina", body_weight: "Peso corporal",
  band: "Banda", kettlebell: "Kettlebell", weighted: "Con lastre", stability_ball: "Fitball", other: "Otro",
};
export const EQUIPMENT = Object.keys(EQUIPMENT_LABEL) as Equipment[];

/** Equipo del catálogo con más detalle que `Equipment`: sirve para mostrar y para filtrar. */
export type Gear = Equipment | "ez_barbell" | "smith" | "sled" | "medicine_ball" | "assisted" | "rope" | "roller" | "bosu";
export const GEAR_LABEL: Record<Gear, string> = {
  ...EQUIPMENT_LABEL, ez_barbell: "Barra Z", smith: "Máquina Smith", sled: "Trineo", medicine_ball: "Balón medicinal",
  assisted: "Asistido", rope: "Cuerda", roller: "Rodillo", bosu: "Bosu",
};
/** Orden en el filtro: lo más habitual primero y «Otro» al final. */
export const GEARS: Gear[] = [
  "body_weight", "dumbbell", "barbell", "ez_barbell", "cable", "machine", "smith", "kettlebell", "band", "weighted",
  "stability_ball", "medicine_ball", "bosu", "assisted", "sled", "rope", "roller", "other",
];

export interface MuscleOption { value: string; label: string; group: MuscleGroup }
/** Músculos del filtro: el `target` del dataset, agrupados como en la biblioteca de otras apps. */
export const MUSCLE_SECTIONS: { title: string; items: MuscleOption[] }[] = [
  {
    title: "Tren superior",
    items: [
      { value: "abs", label: "Abdominales", group: "core" },
      { value: "forearms", label: "Antebrazos", group: "arms" },
      { value: "biceps", label: "Bíceps", group: "arms" },
      { value: "lats", label: "Dorsales", group: "back" },
      { value: "spine", label: "Espalda baja", group: "back" },
      { value: "upper back", label: "Espalda alta", group: "back" },
      { value: "delts", label: "Hombros", group: "shoulders" },
      { value: "pectorals", label: "Pecho", group: "chest" },
      { value: "traps", label: "Trapecio", group: "back" },
      { value: "triceps", label: "Tríceps", group: "arms" },
      { value: "serratus anterior", label: "Serrato anterior", group: "chest" },
      { value: "levator scapulae", label: "Elevador de la escápula", group: "shoulders" },
    ],
  },
  {
    title: "Tren inferior",
    items: [
      { value: "abductors", label: "Abductores", group: "legs" },
      { value: "adductors", label: "Aductores", group: "legs" },
      { value: "quads", label: "Cuádriceps", group: "legs" },
      { value: "glutes", label: "Glúteos", group: "legs" },
      { value: "hamstrings", label: "Isquiotibiales", group: "legs" },
      { value: "calves", label: "Pantorrillas", group: "legs" },
    ],
  },
  { title: "Otros", items: [{ value: "cardiovascular system", label: "Cardio", group: "cardio" }] },
];
export const MUSCLE_OPTIONS = MUSCLE_SECTIONS.flatMap((s) => s.items);
export const TRACKING_LABEL: Record<Tracking, string> = {
  weight_reps: "Peso y reps", reps: "Solo reps", time: "Tiempo", distance: "Distancia",
};
export const MEASUREMENT_LABEL: Record<MeasurementType, string> = {
  neck: "Cuello", chest: "Pecho", shoulders: "Hombros", waist: "Cintura", hips: "Cadera",
  biceps_l: "Bíceps izquierdo", biceps_r: "Bíceps derecho", forearm_l: "Antebrazo izquierdo", forearm_r: "Antebrazo derecho",
  thigh_l: "Muslo izquierdo", thigh_r: "Muslo derecho", calf_l: "Pantorrilla izquierda", calf_r: "Pantorrilla derecha",
};
/** Zonas del cuerpo; las extremidades se registran por separado, izquierda y derecha (en ese orden). */
export const MEASUREMENT_PARTS: { id: string; label: string; types: [MeasurementType] | [MeasurementType, MeasurementType] }[] = [
  { id: "neck", label: "Cuello", types: ["neck"] },
  { id: "shoulders", label: "Hombros", types: ["shoulders"] },
  { id: "chest", label: "Pecho", types: ["chest"] },
  { id: "waist", label: "Cintura", types: ["waist"] },
  { id: "hips", label: "Cadera", types: ["hips"] },
  { id: "biceps", label: "Bíceps", types: ["biceps_l", "biceps_r"] },
  { id: "forearm", label: "Antebrazo", types: ["forearm_l", "forearm_r"] },
  { id: "thigh", label: "Muslo", types: ["thigh_l", "thigh_r"] },
  { id: "calf", label: "Pantorrilla", types: ["calf_l", "calf_r"] },
];
export const GOAL_LABEL: Record<Goal, string> = {
  muscle: "Ganar músculo", strength: "Ganar fuerza", fat_loss: "Perder grasa", maintain: "Mantenerme en forma",
};
export const EFFORT_LABEL = ["Fácil", "Bien", "Duro", "Muy duro", "Máx"];

// Nombres de músculos del dataset (target y secundarios).
const MUSCLE: Record<string, string> = {
  abductors: "Abductores", abs: "Abdomen", abdominals: "Abdomen", "lower abs": "Abdomen inferior",
  adductors: "Aductores", "inner thighs": "Aductores", groin: "Ingle", biceps: "Bíceps", brachialis: "Braquial",
  calves: "Pantorrillas", soleus: "Sóleo", "cardiovascular system": "Cardiovascular", delts: "Hombros",
  deltoids: "Hombros", shoulders: "Hombros", "rear deltoids": "Hombro posterior", forearms: "Antebrazos",
  "wrist extensors": "Antebrazos", "wrist flexors": "Antebrazos", wrists: "Muñecas", "grip muscles": "Agarre",
  hands: "Manos", glutes: "Glúteos", hamstrings: "Isquiotibiales", lats: "Dorsales", "latissimus dorsi": "Dorsales",
  "levator scapulae": "Elevador de la escápula", pectorals: "Pecho", chest: "Pecho", "upper chest": "Pecho superior",
  quads: "Cuádriceps", quadriceps: "Cuádriceps", "serratus anterior": "Serrato", spine: "Espalda baja",
  "lower back": "Espalda baja", back: "Espalda", "upper back": "Espalda alta", traps: "Trapecio",
  trapezius: "Trapecio", rhomboids: "Romboides", triceps: "Tríceps", core: "Core", obliques: "Oblicuos",
  "hip flexors": "Flexores de cadera", ankles: "Tobillos", "ankle stabilizers": "Tobillos", feet: "Pies",
  shins: "Tibiales", sternocleidomastoid: "Cuello", "rotator cuff": "Manguito rotador",
};
export const muscleLabel = (muscle: string) => MUSCLE[muscle] ?? muscle.charAt(0).toUpperCase() + muscle.slice(1);
