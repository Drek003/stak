import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TEMPLATES, programRoutines } from "@/lib/domain/templates";
import { PROGRAMS } from "@/lib/domain/programs";
import type { Equipment, MuscleGroup } from "@/lib/data/types";
import { GEARS, MUSCLE_OPTIONS } from "./labels";
import { searchExercises, searchText } from "./search";

const catalog: { key: string; name: string; nameEn?: string; group: MuscleGroup; target?: string; equipment: Equipment; gear?: string }[] = JSON.parse(
  readFileSync(new URL("../../../public/data/catalog.json", import.meta.url), "utf8"),
);
const list = catalog.map((e) => ({ ...e, text: searchText(e.name, e.nameEn) }));
const keys = (query: string) => searchExercises(list, query).map((e) => e.key).sort();

describe("catálogo incluido en la app", () => {
  it("«sentadilla» y «squat» encuentran lo mismo, sin importar tildes (RF-M3-02)", () => {
    const squats = keys("squat");
    expect(squats.length).toBeGreaterThan(20);
    expect(keys("sentadilla")).toEqual(expect.arrayContaining(squats));
    expect(keys("Séntadílla")).toEqual(keys("sentadilla"));
    expect(keys("press de banca").length).toBeGreaterThan(5);
  });

  it("filtra por músculo concreto y por equipo, y combina ambos", () => {
    const cardio = searchExercises(list, "", { muscles: ["cardiovascular system"] });
    expect(cardio.length).toBeGreaterThan(5);
    expect(cardio.every((e) => e.group === "cardio")).toBe(true);

    const biceps = searchExercises(list, "", { muscles: ["biceps"] });
    expect(biceps.length).toBeGreaterThan(50);
    expect(biceps.every((e) => e.target === "biceps")).toBe(true);
    expect(searchExercises(list, "", { muscles: ["biceps", "triceps"] }).length).toBeGreaterThan(biceps.length);

    const smith = searchExercises(list, "", { gears: ["smith"] });
    expect(smith.length).toBeGreaterThan(20);
    expect(smith.every((e) => e.gear === "smith")).toBe(true);
    const both = searchExercises(list, "", { muscles: ["biceps"], gears: ["ez_barbell"] });
    expect(both.length).toBeGreaterThan(0);
    expect(both.every((e) => e.target === "biceps" && e.gear === "ez_barbell")).toBe(true);
    expect(searchExercises(list, "curl", { gears: ["dumbbell"] }).every((e) => e.equipment === "dumbbell")).toBe(true);
  });

  it("los ejercicios propios, sin músculo concreto, cuentan en los de su grupo", () => {
    const own = { key: "x", name: "Mío", text: "mio", group: "arms" as const, equipment: "dumbbell" as const };
    expect(searchExercises([own], "", { muscles: ["biceps"] })).toHaveLength(1);
    expect(searchExercises([own], "", { muscles: ["pectorals"] })).toHaveLength(0);
    expect(searchExercises([own], "", { gears: ["dumbbell"] })).toHaveLength(1);
  });

  it("todo músculo y todo equipo del catálogo está en las opciones del filtro", () => {
    const muscles = new Set(MUSCLE_OPTIONS.map((m) => m.value));
    const gears = new Set<string>(GEARS);
    expect(catalog.filter((e) => !muscles.has(e.target ?? ""))).toEqual([]);
    expect(catalog.filter((e) => !gears.has(e.gear ?? e.equipment))).toEqual([]);
  });

  it("todos los nombres están traducidos al español", () => {
    const sameAsEnglish = catalog.filter((e) => e.name.toLowerCase() === e.nameEn);
    // Unos pocos nombres coinciden en ambos idiomas (burpee, muscle up…).
    expect(sameAsEnglish.length).toBeLessThan(15);
  });

  it("tiene todos los ejercicios que usan los programas", () => {
    const known = new Set(catalog.map((e) => e.key));
    const used = Object.values(TEMPLATES).flatMap((p) => Object.values(p).flat().map((item) => item[0]));
    expect(used.filter((key) => !known.has(key))).toEqual([]);
  });

  it("cada programa genera rutinas para todos sus días de entreno", () => {
    for (const program of Object.values(PROGRAMS)) {
      const routines = programRoutines(program.id, { goal: "muscle", level: "advanced", daysPerWeek: program.daysPerWeek });
      expect(routines.flatMap((r) => r.weekdays)).toHaveLength(program.daysPerWeek);
      for (const r of routines) {
        expect(r.weekdays.length).toBeGreaterThan(0);
        expect(r.exercises.every((e) => e.sets >= 1 && e.sets <= 10 && e.repsMax >= e.repsMin)).toBe(true);
        expect(r.exercises.every((e) => e.restSec >= 45 && e.restSec <= 180)).toBe(true);
      }
    }
  });
});
