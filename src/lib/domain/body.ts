import type { BodyWeight, Measurement, MeasurementType } from "@/lib/data/types";
import { addDays, toLocalDate } from "./dates";
import type { LocalDate, Units } from "./types";

// Peso y medidas (M8). Las listas llegan ordenadas de lo más antiguo a lo más nuevo.

/** CA-M8-01: 50–700 lbs o 23–318 kg. */
export const WEIGHT_RANGE: Record<Units, [number, number]> = { imperial: [50, 700], metric: [23, 318] };

export const weightInRange = (value: number, units: Units) => value >= WEIGHT_RANGE[units][0] && value <= WEIGHT_RANGE[units][1];

export const weightsSince = (weights: BodyWeight[], from: LocalDate, timeZone: string) =>
  weights.filter((w) => toLocalDate(new Date(w.measuredAt), timeZone) >= from);

/** CA-M8-04: solo los registros de los últimos 7 días naturales, contando hoy. */
export function weekAverage(weights: BodyWeight[], today: LocalDate, timeZone: string): number | null {
  const recent = weightsSince(weights, addDays(today, -6), timeZone);
  return recent.length ? recent.reduce((sum, w) => sum + w.weightKg, 0) / recent.length : null;
}

/** Avance de 0 a 1 entre el primer registro y la meta, hacia arriba o hacia abajo. */
export function goalProgress(startKg: number, currentKg: number, goalKg: number): number {
  if (startKg === goalKg) return currentKg === goalKg ? 1 : 0;
  return Math.min(1, Math.max(0, (currentKg - startKg) / (goalKg - startKg)));
}

/** Antes había un solo "brazo" y un solo "muslo": pasan al lado derecho. */
const LEGACY_MEASUREMENT: Record<string, MeasurementType> = { arm: "biceps_r", thigh: "thigh_r" };
export const currentMeasurementType = (type: string) => (LEGACY_MEASUREMENT[type] ?? type) as MeasurementType;

export const measurementsOf = (list: Measurement[], type: MeasurementType) =>
  list.filter((m) => m.type === type).sort((a, b) => a.date.localeCompare(b.date));

/** Periodos de la gráfica de medidas: días hacia atrás desde hoy, o null para todo el historial. */
export const MEASUREMENT_RANGES = [
  { value: "91", label: "3M" },
  { value: "183", label: "6M" },
  { value: "365", label: "1A" },
  { value: "all", label: "Todo" },
] as const;
export type MeasurementRange = (typeof MEASUREMENT_RANGES)[number]["value"];
export const rangeDays = (range: MeasurementRange): number | null => (range === "all" ? null : Number(range));

/** Registros de una medida dentro del periodo (días hacia atrás desde hoy; null = todos). */
export const measurementsInRange = (list: Measurement[], type: MeasurementType, today: LocalDate, days: number | null) =>
  measurementsOf(list, type).filter((m) => days === null || m.date >= addDays(today, -days));

/** Cambio entre el primer y el último registro del periodo, o null si no hay con qué comparar. */
export function measurementChange(list: Measurement[], type: MeasurementType, today: LocalDate, days: number | null = 183): number | null {
  const recent = measurementsInRange(list, type, today, days);
  return recent.length > 1 ? recent.at(-1)!.valueCm - recent[0].valueCm : null;
}
