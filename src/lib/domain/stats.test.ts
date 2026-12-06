import { describe, expect, it } from "vitest";
import type { Session, WorkSet } from "@/lib/data/types";
import { toKg } from "./units";
import {
  exerciseRecords, monthGrid, percentChange, periodComparison, previousSets, recordHighlights, sessionRecords,
  setsByGroup, shiftMonth, topExercisesByVolume, totals, weekDays, weeklyTotals,
} from "./stats";

let ids = 0;
const set = (weightKg: number, reps: number, completed = true): WorkSet => ({
  id: `s${++ids}`, weightKg, reps, durationSec: null, distanceM: null, completed,
});
const session = (localDate: string, exercises: Record<string, WorkSet[]>, minutes = 60): Session => ({
  id: `w${++ids}`,
  routineId: null,
  routineName: "Push",
  startedAt: `${localDate}T12:00:00.000Z`,
  endedAt: new Date(Date.parse(`${localDate}T12:00:00.000Z`) + minutes * 60000).toISOString(),
  localDate,
  effort: null,
  exercises: Object.entries(exercises).map(([exercise, sets]) => ({ id: `e${++ids}`, exercise, restSec: 90, notes: null, sets })),
});

// Historia fija: hoy es sábado 2026-12-05.
const old = session("2026-10-20", { bench: [set(80, 8), set(80, 8)] });
const last = session("2026-11-30", { bench: [set(85, 6), set(85, 5, false)], squat: [set(100, 5)] }, 45);
const now = session("2026-12-04", { bench: [set(87.5, 6), set(85, 8)] }, 75);
const all = [old, last, now];

describe("totales (CA-M7-02)", () => {
  it("solo cuentan las series completadas", () => {
    expect(totals([last])).toEqual({ workouts: 1, sets: 2, reps: 11, volumeKg: 85 * 6 + 100 * 5, seconds: 2700 });
  });

  it("compara los últimos 30 días con los 30 anteriores (P-12)", () => {
    const { current, previous } = periodComparison(all, "2026-12-05", 30);
    expect([current.workouts, previous.workouts]).toEqual([2, 1]);
    expect(percentChange(current.workouts, previous.workouts)).toBe(100);
    expect(percentChange(5, 0)).toBeNull();
  });

  it("agrupa por semana, de la más antigua a la actual", () => {
    expect(weeklyTotals(all, "2026-12-05", 2, "monday").map((w) => [w.from, w.workouts])).toEqual([
      ["2026-11-23", 0],
      ["2026-11-30", 2],
    ]);
    expect(weeklyTotals(all, "2026-12-05", 1, "sunday")[0].from).toBe("2026-11-29");
    expect(weekDays(all, "2026-12-05", "monday").map((d) => d.reps)).toEqual([11, 0, 0, 0, 14, 0, 0]);
  });

  it("cuenta series por grupo y ordena ejercicios por volumen (RN-08)", () => {
    expect(setsByGroup(all, (e) => (e === "bench" ? "chest" : "legs"))).toEqual({ chest: 5, legs: 1 });
    expect(topExercisesByVolume(all, 1).map((e) => e.exercise)).toEqual(["bench"]);
  });
});

describe("historial de un ejercicio", () => {
  it("toma las series de la última vez (RN-13)", () => {
    expect(previousSets(all, "bench", now.startedAt).map((s) => s.reps)).toEqual([6]);
    expect(previousSets(all, "deadlift", now.startedAt)).toEqual([]);
  });

  it("encuentra los récords de todo el historial", () => {
    const r = exerciseRecords(all, "bench");
    expect(r.maxWeight?.weightKg).toBe(87.5);
    expect(r.bestSet).toMatchObject({ weightKg: 85, reps: 8 });
    expect(r.best1RM).toBeCloseTo(85 * (1 + 8 / 30), 5);
    expect(r.history).toHaveLength(3);
  });

  it("una sesión solo tiene récords frente a lo anterior (RN-03, CA-M5-05)", () => {
    expect(sessionRecords(all, old)).toEqual([]);
    expect(sessionRecords(all, now).map((r) => r.type).sort()).toEqual(["best_1rm", "best_set", "max_reps_at_weight", "max_weight"]);
  });

  it("resume cada récord con su mejora", () => {
    expect(recordHighlights(all, now)).toMatchObject([
      { exercise: "bench", set: { weightKg: 87.5, reps: 6 }, improvement: { kind: "weight", delta: 2.5 } },
    ]);
    const more = session("2026-12-05", { bench: [set(87.5, 8)] });
    expect(recordHighlights([...all, more], more)[0].improvement).toEqual({ kind: "reps", delta: 2 });
  });

  it("un peso escrito igual que el guardado no cuenta como récord", () => {
    const typed = toKg(185, "imperial");
    const before = session("2026-11-01", { row: [set(Number(typed.toFixed(3)), 8)] });
    const again = session("2026-11-08", { row: [set(toKg(185, "imperial"), 8)] });
    expect(sessionRecords([before, again], again)).toEqual([]);
  });
});

describe("calendario (CA-M6-03)", () => {
  it("rellena semanas completas según el primer día", () => {
    const grid = monthGrid("2026-11", "monday");
    expect(grid).toHaveLength(42);
    expect(grid.indexOf("2026-11-01")).toBe(6);
    expect(monthGrid("2026-11", "sunday").indexOf("2026-11-01")).toBe(0);
    expect(monthGrid("2027-02", "monday").filter(Boolean)).toHaveLength(28);
  });
  it("cambia de mes cruzando el año", () => {
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });
});
