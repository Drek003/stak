import { describe, expect, it } from "vitest";
import { addDays, isoWeekday, startOfWeek, toLocalDate } from "./dates";
import { planWeek, suggestProgram, PROGRAMS } from "./programs";
import { estimate1RM, findRecords, lastDays, routineMinutes, streakWeeks, volumeKg } from "./rules";
import { displayWeight, formatHeight, kgToLb, lbToKg } from "./units";

const set = (weightKg: number, reps: number, completed = true) => ({ weightKg, reps, completed });

describe("unidades (RN-10)", () => {
  it("convierte ida y vuelta sin perder precisión (CA-M1-03)", () => {
    expect(lbToKg(kgToLb(70.3))).toBeCloseTo(70.3, 10);
    expect(displayWeight(lbToKg(155), "imperial")).toBe(155);
  });
  it("formatea la altura", () => {
    expect(formatHeight(175, "imperial")).toBe("5′ 9″");
    expect(formatHeight(182.88, "imperial")).toBe("6′ 0″");
    expect(formatHeight(175.4, "metric")).toBe("175 cm");
  });
});

describe("fechas (RN-11)", () => {
  it("usa la zona horaria del usuario", () => {
    const instant = new Date("2026-12-05T02:30:00Z");
    expect(toLocalDate(instant, "America/Panama")).toBe("2026-12-04");
    expect(toLocalDate(instant, "Europe/Madrid")).toBe("2026-12-05");
  });
  it("calcula semana con inicio en lunes o domingo", () => {
    expect(isoWeekday("2026-12-06")).toBe(7);
    expect(startOfWeek("2026-12-06", "monday")).toBe("2026-11-30");
    expect(startOfWeek("2026-12-06", "sunday")).toBe("2026-12-06");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
});

describe("volumen y 1RM", () => {
  it("solo suma series completadas (RN-02)", () => {
    expect(volumeKg([set(100, 5), set(100, 5, false), set(80, 10)])).toBe(1300);
  });
  it("aplica Epley solo entre 1 y 12 reps (RN-04)", () => {
    expect(estimate1RM(100, 6)).toBeCloseTo(120);
    expect(estimate1RM(100, 12)).toBeCloseTo(140);
    expect(estimate1RM(100, 13)).toBeNull();
    expect(estimate1RM(100, 0)).toBeNull();
    expect(estimate1RM(0, 5)).toBeNull();
  });
});

describe("duración de rutina (RN-05)", () => {
  it("redondea a múltiplos de 5 min", () => {
    // 6 ejercicios × 4 series × (45 + 90) s = 54 min → 55
    expect(routineMinutes(Array(6).fill({ sets: 4, restSec: 90 }))).toBe(55);
    expect(routineMinutes([])).toBe(0);
    expect(routineMinutes([{ sets: 1, restSec: 45 }])).toBe(5);
  });
});

describe("récords (RN-03, CA-M5-05)", () => {
  it("no hay récords sin historial", () => {
    expect(findRecords([set(100, 5)], [])).toEqual([]);
  });
  it("igualar no es récord", () => {
    expect(findRecords([set(100, 5)], [set(100, 5)])).toEqual([]);
  });
  it("detecta los cuatro tipos", () => {
    const types = findRecords([set(105, 5), set(100, 7)], [set(100, 5)]).map((r) => r.type);
    expect(types.sort()).toEqual(["best_1rm", "best_set", "max_reps_at_weight", "max_weight"]);
  });
  it("ignora series no completadas", () => {
    expect(findRecords([set(200, 5, false)], [set(100, 5)])).toEqual([]);
  });
});

describe("últimos 30 días (RN-07)", () => {
  const days = lastDays({
    today: "2026-12-04", // viernes
    trained: new Set(["2026-12-02"]),
    trainingWeekdays: new Set([1, 3, 5]),
    programStart: "2026-11-30",
  });
  const status = (date: string) => days.find((d) => d.date === date)?.status;

  it("clasifica cada día", () => {
    expect(days).toHaveLength(30);
    expect(status("2026-12-02")).toBe("trained");
    expect(status("2026-11-30")).toBe("missed");
    expect(status("2026-12-01")).toBe("rest");
    expect(status("2026-12-04")).toBe("today");
    expect(status("2026-11-27")).toBe("rest"); // antes del programa
  });
});

describe("racha (RN-06)", () => {
  const week = (monday: string, n: number) => Array.from({ length: n }, (_, i) => addDays(monday, i));
  const base = { weeklyGoal: 3, today: "2026-12-04" };

  it("cuenta semanas consecutivas que cumplen la meta", () => {
    const sessionDates = [...week("2026-11-16", 3), ...week("2026-11-23", 4), ...week("2026-11-30", 3)];
    expect(streakWeeks({ ...base, sessionDates })).toBe(3);
  });
  it("la semana en curso incompleta no rompe la racha", () => {
    const sessionDates = [...week("2026-11-23", 3), ...week("2026-11-30", 1)];
    expect(streakWeeks({ ...base, sessionDates })).toBe(1);
  });
  it("una semana fallida la corta", () => {
    const sessionDates = [...week("2026-11-09", 3), ...week("2026-11-23", 2)];
    expect(streakWeeks({ ...base, sessionDates })).toBe(0);
  });
});

describe("sugerencia de programa (RN-01)", () => {
  it("sigue la regla", () => {
    expect(suggestProgram("strength", 6).id).toBe("fuerza-5x5");
    expect(suggestProgram("muscle", 3).id).toBe("full-body");
    expect(suggestProgram("fat_loss", 4).id).toBe("upper-lower");
    for (const days of [5, 6, 7]) expect(suggestProgram("muscle", days).id).toBe("ppl");
  });
  it("la semana tipo coincide con los días por semana", () => {
    for (const p of Object.values(PROGRAMS)) {
      expect(p.week).toHaveLength(7);
      expect(p.week.filter(Boolean)).toHaveLength(p.daysPerWeek);
    }
  });
});

describe("semana ajustada a los días elegidos", () => {
  it("recorta pero nunca añade días", () => {
    expect(planWeek(PROGRAMS.ppl, 5)).toEqual(["Push", "Pull", "Legs", "Push", "Pull", null, null]);
    expect(planWeek(PROGRAMS.ppl, 7)).toEqual(PROGRAMS.ppl.week);
    expect(planWeek(PROGRAMS["fuerza-5x5"], 6)).toEqual(PROGRAMS["fuerza-5x5"].week);
  });
});
