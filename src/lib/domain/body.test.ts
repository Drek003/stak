import { describe, expect, it } from "vitest";
import type { UserData } from "@/lib/data/types";
import { daysBetween } from "./dates";
import { currentMeasurementType, goalProgress, measurementChange, measurementsInRange, measurementsOf, weekAverage, weightInRange } from "./body";
import { exportCsv } from "./export";
import { monthGrid } from "./stats";
import { displayLength, displayWeight, toCm, toKg } from "./units";

const weight = (measuredAt: string, weightKg: number) => ({ id: measuredAt, weightKg, measuredAt, fasted: false });

describe("peso corporal (M8)", () => {
  it("el promedio de 7 días usa solo los últimos 7 días naturales (CA-M8-04)", () => {
    const list = [
      weight("2026-11-28T12:00:00Z", 100), // hace 7 días: queda fuera
      weight("2026-11-29T12:00:00Z", 70),
      weight("2026-12-05T03:00:00Z", 72), // 4 de diciembre en Panamá
    ];
    expect(weekAverage(list, "2026-12-05", "America/Panama")).toBe(71);
    expect(weekAverage([], "2026-12-05", "America/Panama")).toBeNull();
  });

  it("mide el avance hacia la meta, subiendo o bajando", () => {
    expect(goalProgress(70, 73, 76)).toBe(0.5);
    expect(goalProgress(90, 85, 80)).toBe(0.5);
    expect(goalProgress(70, 69, 76)).toBe(0);
    expect(goalProgress(70, 80, 76)).toBe(1);
  });

  it("limita el rango (CA-M8-01) y conserva el decimal escrito", () => {
    expect([50, 700, 49.9, 700.1].map((v) => weightInRange(v, "imperial"))).toEqual([true, true, false, false]);
    expect([23, 318, 22.9].map((v) => weightInRange(v, "metric"))).toEqual([true, true, false]);
    for (let lbs = 50; lbs <= 700; lbs += 0.1) {
      const value = Math.round(lbs * 10) / 10;
      expect(displayWeight(toKg(value, "imperial"), "imperial")).toBe(value);
    }
  });
});

describe("medidas", () => {
  const list = [
    { id: "a", type: "chest" as const, valueCm: 100, date: "2026-07-10" },
    { id: "b", type: "chest" as const, valueCm: 101, date: "2026-12-01" },
    { id: "c", type: "chest" as const, valueCm: 102, date: "2026-12-03" },
    { id: "d", type: "biceps_r" as const, valueCm: 35, date: "2026-12-03" },
    { id: "e", type: "biceps_l" as const, valueCm: 34, date: "2026-12-03" },
  ];
  it("cuenta los días entre fechas", () => {
    expect([daysBetween("2026-12-01", "2026-12-06"), daysBetween("2026-12-06", "2026-12-06"), daysBetween("2026-12-06", "2026-12-01")]).toEqual([5, 0, -5]);
  });
  it("filtra los registros por periodo", () => {
    expect(measurementsInRange(list, "chest", "2026-12-05", 91).map((m) => m.valueCm)).toEqual([101, 102]);
    expect(measurementsInRange(list, "chest", "2026-12-05", null).map((m) => m.valueCm)).toEqual([100, 101, 102]);
  });
  it("calcula el cambio en 6 meses", () => {
    expect(measurementChange(list, "chest", "2026-12-05")).toBe(2);
    expect(measurementChange(list, "biceps_r", "2026-12-05")).toBeNull();
    expect(measurementChange(list, "chest", "2026-12-05", 91)).toBe(1);
    expect(measurementChange(list, "chest", "2026-12-05", null)).toBe(2);
  });
  it("cada lado de una extremidad se registra por separado", () => {
    expect(measurementsOf(list, "biceps_r").map((m) => m.valueCm)).toEqual([35]);
    expect(measurementsOf(list, "biceps_l").map((m) => m.valueCm)).toEqual([34]);
  });
  it("las medidas antiguas de brazo y muslo pasan al lado derecho", () => {
    expect([currentMeasurementType("arm"), currentMeasurementType("thigh"), currentMeasurementType("neck")]).toEqual(["biceps_r", "thigh_r", "neck"]);
  });
  it("convierte entre cm y pulgadas sin perder precisión al guardar", () => {
    expect(displayLength(38, "cm")).toBe(38);
    expect(displayLength(38.1, "in")).toBe(15);
    expect(toCm(15, "in")).toBe(38.1);
    expect(toCm(38.5, "cm")).toBe(38.5);
  });
});

describe("calendario de 6 filas (CA-M6-03)", () => {
  it("un mes de 31 días que empieza en sábado ocupa 6 semanas", () => {
    const grid = monthGrid("2026-08", "monday");
    expect(grid.indexOf("2026-08-01")).toBe(5);
    expect(grid).toHaveLength(42);
    expect(grid).toContain("2026-08-31");
  });
});

describe("exportar (CA-M2-04)", () => {
  const data = {
    settings: { units: "imperial", lengthUnit: "in", timezone: "America/Panama" },
    sessions: [
      {
        id: "s", routineName: "=Push, A", startedAt: "2026-12-04T11:00:00.000Z", endedAt: "2026-12-04T12:00:00.000Z",
        localDate: "2026-12-04", effort: 3,
        exercises: [{ id: "e", exercise: "0025", sets: [
          { id: "1", weightKg: toKg(185, "imperial"), reps: 8, durationSec: null, distanceM: null, completed: true },
          { id: "2", weightKg: 100, reps: 8, durationSec: null, distanceM: null, completed: false },
        ] }],
      },
    ],
    weights: [weight("2026-12-05T11:12:00.000Z", toKg(155, "imperial"))],
    measurements: [{ id: "m", type: "chest", valueCm: 102.87, date: "2026-12-05" }],
  } as unknown as UserData;

  it("lleva las cuatro secciones con encabezados en español", () => {
    const csv = exportCsv(data, () => 'Press de "banca"');
    expect(csv).toContain("Entrenos\r\nFecha,Hora,Rutina,Duración (min),Series,Repeticiones,Volumen (lbs),Esfuerzo");
    expect(csv).toContain(`2026-12-04,6:00 a. m.,"'=Push, A",60,1,8,1480,Duro`);
    expect(csv).toContain(`"Press de ""banca""",1,185,8,,`);
    expect(csv).toContain("Peso corporal\r\nFecha,Hora,Peso (lbs),En ayunas\r\n2026-12-05,6:12 a. m.,155,No");
    expect(csv).toContain("Medidas\r\nFecha,Medida,Valor (in)\r\n2026-12-05,Pecho,40.5");
  });
});
