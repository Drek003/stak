import { describe, expect, it } from "vitest";
import { alternatives, normalize, transform } from "./lib/catalog.mjs";

const record = (over = {}) => ({
  id: "0001", name: "barbell bench press", body_part: "chest", equipment: "barbell", target: "pectorals",
  secondary_muscles: ["triceps", "triceps"], instruction_steps: { es: ["Paso 1"] }, attribution: "© Gym visual",
  ...over,
});

describe("transformación del catálogo", () => {
  it("mapea grupo, equipo y tipo de registro", () => {
    expect(transform(record())).toMatchObject({
      muscle_group: "chest", equipment: "barbell", tracking_type: "weight_reps",
      name_es: null, secondary_muscles: ["triceps"],
    });
    expect(transform(record({ body_part: "waist", equipment: "body weight" })).tracking_type).toBe("reps");
    expect(transform(record({ body_part: "cardio", equipment: "body weight" })).tracking_type).toBe("time");
    expect(transform(record({ body_part: "neck", equipment: "tire" }))).toMatchObject({
      muscle_group: "shoulders", equipment: "other", gear: "other",
    });
    // El equipo para filtrar es más fino que el enum de la base.
    expect(transform(record({ equipment: "smith machine" }))).toMatchObject({ equipment: "machine", gear: "smith" });
    expect(transform(record({ equipment: "ez barbell" }))).toMatchObject({ equipment: "barbell", gear: "ez_barbell" });
    expect(transform(record({ equipment: "resistance band" }))).toMatchObject({ equipment: "other", gear: "band" });
  });
  it("falla ante un body_part desconocido", () => {
    expect(() => transform(record({ body_part: "tail" }))).toThrow(/tail/);
  });
  it("normaliza sin tildes", () => {
    expect(normalize(" Extensión de TRÍCEPS ")).toBe("extension de triceps");
  });
  it("propone alternativas del mismo objetivo, primero con igual equipo", () => {
    const list = [
      record({ id: "a" }),
      record({ id: "b", name: "a cable fly", equipment: "cable" }),
      record({ id: "c", name: "z barbell press" }),
      record({ id: "d", name: "curl", target: "biceps" }),
    ].map(transform);
    expect(alternatives(list).get("a")).toEqual(["c", "b"]);
  });
});
