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
export const TRACKING_LABEL: Record<Tracking, string> = {
  weight_reps: "Peso y reps", reps: "Solo reps", time: "Tiempo", distance: "Distancia",
};
export const MEASUREMENT_LABEL: Record<MeasurementType, string> = {
  chest: "Pecho", arm: "Brazo", waist: "Cintura", thigh: "Muslo", shoulders: "Hombros", hips: "Cadera",
};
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
