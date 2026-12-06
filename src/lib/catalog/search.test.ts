import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TEMPLATES, programRoutines } from "@/lib/domain/templates";
import { PROGRAMS } from "@/lib/domain/programs";
import type { MuscleGroup } from "@/lib/data/types";
import { searchExercises, searchText } from "./search";

const catalog: { key: string; name: string; nameEn?: string; group: MuscleGroup }[] = JSON.parse(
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

  it("filtra por grupo", () => {
    const cardio = searchExercises(list, "", "cardio");
    expect(cardio.length).toBeGreaterThan(5);
    expect(cardio.every((e) => e.group === "cardio")).toBe(true);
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
