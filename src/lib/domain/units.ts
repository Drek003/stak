import type { Units } from "./types";

// RN-10: se guarda siempre en kg y cm; solo se convierte al mostrar.
export const LB_PER_KG = 2.20462;
export const CM_PER_IN = 2.54;

export const kgToLb = (kg: number) => kg * LB_PER_KG;
export const lbToKg = (lb: number) => lb / LB_PER_KG;
export const cmToIn = (cm: number) => cm / CM_PER_IN;
export const inToCm = (inches: number) => inches * CM_PER_IN;

export const round1 = (n: number) => Math.round(n * 10) / 10;

export const weightUnit = (units: Units) => (units === "imperial" ? "lbs" : "kg");

// La base guarda 3 decimales en kg y 2 en cm. Se redondea al escribir para que lo del
// dispositivo y lo del servidor sean idénticos (los récords comparan pesos exactos).
const decimals = (n: number, places: number) => Math.round(n * 10 ** places) / 10 ** places;
export const toKg = (value: number, units: Units) => decimals(units === "imperial" ? lbToKg(value) : value, 3);
export const toCm = (value: number, units: Units) => decimals(units === "imperial" ? inToCm(value) : value, 2);
export const displayLength = (cm: number, units: Units) => round1(units === "imperial" ? cmToIn(cm) : cm);
export const lengthUnit = (units: Units) => (units === "imperial" ? "in" : "cm");

/** Peso en la unidad elegida, con un decimal como máximo. */
export function displayWeight(kg: number, units: Units): number {
  return round1(units === "imperial" ? kgToLb(kg) : kg);
}

export function formatHeight(cm: number, units: Units): string {
  if (units === "metric") return `${Math.round(cm)} cm`;
  const inches = Math.round(cmToIn(cm));
  return `${Math.floor(inches / 12)}′ ${inches % 12}″`;
}

const M_PER_MILE = 1609.344;
export const toMeters = (value: number, units: Units) => decimals(value * (units === "imperial" ? M_PER_MILE : 1000), 2);
export const displayDistance = (meters: number, units: Units) => decimals(meters / (units === "imperial" ? M_PER_MILE : 1000), 2);
export const distanceUnit = (units: Units) => (units === "imperial" ? "mi" : "km");
