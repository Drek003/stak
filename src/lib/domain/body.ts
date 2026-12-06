import type { BodyWeight, Measurement, MeasurementType } from "@/lib/data/types";
import { addDays, toLocalDate } from "./dates";
import { shiftMonth } from "./stats";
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

/** Último valor de cada uno de los últimos 6 meses; null si ese mes no se midió. */
export function monthlyMeasurements(list: Measurement[], type: MeasurementType, today: LocalDate) {
  const own = measurementsOf(list, type);
  return Array.from({ length: 6 }, (_, i) => {
    const month = shiftMonth(today.slice(0, 7), i - 5);
    return { month, valueCm: own.filter((m) => m.date.startsWith(month)).at(-1)?.valueCm ?? null };
  });
}

/** Cambio frente a la primera medida de los últimos 6 meses, o null si no hay con qué comparar. */
export function measurementChange(list: Measurement[], type: MeasurementType, today: LocalDate): number | null {
  const recent = measurementsOf(list, type).filter((m) => m.date >= addDays(today, -183));
  return recent.length > 1 ? recent.at(-1)!.valueCm - recent[0].valueCm : null;
}
