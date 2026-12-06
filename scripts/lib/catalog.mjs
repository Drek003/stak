// Mapeos de M3 ("Fuente del catálogo") del documento de requerimientos.
const GROUPS = {
  "upper arms": "arms", "lower arms": "arms",
  "upper legs": "legs", "lower legs": "legs",
  back: "back", waist: "core", chest: "chest",
  shoulders: "shoulders", neck: "shoulders", cardio: "cardio",
};

const EQUIPMENT = {
  "body weight": "body_weight", dumbbell: "dumbbell", cable: "cable",
  barbell: "barbell", "ez barbell": "barbell",
  "leverage machine": "machine", "smith machine": "machine",
  band: "band", kettlebell: "kettlebell", weighted: "weighted",
  "stability ball": "stability_ball",
};

// Equipo para filtrar en la app: más fino que `equipment`, que debe coincidir con el enum de la base.
const GEAR = {
  "body weight": "body_weight", dumbbell: "dumbbell", cable: "cable", barbell: "barbell", "olympic barbell": "barbell",
  "ez barbell": "ez_barbell", "leverage machine": "machine", "smith machine": "smith", "sled machine": "sled",
  band: "band", "resistance band": "band", kettlebell: "kettlebell", weighted: "weighted",
  "stability ball": "stability_ball", "medicine ball": "medicine_ball", "bosu ball": "bosu", assisted: "assisted",
  rope: "rope", roller: "roller", "wheel roller": "roller",
};

/** Minúsculas y sin tildes, para buscar (RF-M3-02). */
export const normalize = (text) =>
  text.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase().trim();

export function transform(record) {
  const muscle_group = GROUPS[record.body_part];
  if (!muscle_group) throw new Error(`body_part desconocido: ${record.body_part} (${record.id})`);
  const equipment = EQUIPMENT[record.equipment] ?? "other";

  return {
    source_id: record.id,
    name_en: record.name,
    name_es: null, // El dataset solo trae nombres en inglés (P-24).
    muscle_group,
    target: record.target,
    equipment,
    equipment_detail: record.equipment,
    gear: GEAR[record.equipment] ?? "other",
    // Supuesto del documento; los isométricos se corrigen a mano.
    tracking_type: muscle_group === "cardio" ? "time" : equipment === "body_weight" ? "reps" : "weight_reps",
    attribution: record.attribution,
    search_text: normalize(record.name),
    secondary_muscles: [...new Set(record.secondary_muscles)],
    steps_es: record.instruction_steps.es,
  };
}

/** Hasta 5 ejercicios con el mismo músculo objetivo, primero los de igual equipo (RF-M3-07). */
export function alternatives(exercises, limit = 5) {
  const byTarget = Map.groupBy(exercises, (e) => e.target);
  return new Map(
    exercises.map((e) => [
      e.source_id,
      byTarget
        .get(e.target)
        .filter((o) => o.source_id !== e.source_id)
        .sort(
          (a, b) =>
            Number(b.equipment === e.equipment) - Number(a.equipment === e.equipment) ||
            a.name_en.localeCompare(b.name_en),
        )
        .slice(0, limit)
        .map((o) => o.source_id),
    ]),
  );
}

/** Archivos que viajan con la app: la lista (ligera) y los pasos de técnica (se cargan al abrirla). */
export function staticCatalog(exercises, alts, namesEs = {}) {
  const list = exercises.map((e) => ({
    key: e.source_id,
    name: namesEs[e.source_id] ?? e.name_en.charAt(0).toUpperCase() + e.name_en.slice(1),
    nameEn: e.name_en,
    group: e.muscle_group,
    target: e.target,
    secondary: e.secondary_muscles,
    equipment: e.equipment,
    // Solo si difiere de `equipment`, para que el archivo no crezca.
    ...(e.gear !== e.equipment && { gear: e.gear }),
    tracking: e.tracking_type,
    alternatives: alts.get(e.source_id),
  }));
  const steps = Object.fromEntries(exercises.map((e) => [e.source_id, e.steps_es]));
  return { list, steps };
}
