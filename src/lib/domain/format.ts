import { addDays } from "./dates";
import type { LocalDate, Units } from "./types";
import { displayDistance, displayWeight, distanceUnit, kgToLb, round1, weightUnit } from "./units";

const number = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });
export const formatNumber = (n: number) => number.format(n);

/** 950 · 21.4k · 1.3M */
export function compact(n: number): string {
  if (Math.abs(n) >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (Math.abs(n) >= 10_000) return `${(n / 1000).toFixed(1)}k`;
  return number.format(Math.round(n));
}

/** Volumen total en la unidad elegida (sin redondear cada serie). */
export const volumeIn = (kg: number, units: Units) => (units === "imperial" ? kgToLb(kg) : kg);

export const weightText = (kg: number, units: Units) => `${formatNumber(displayWeight(kg, units))} ${weightUnit(units)}`;

export const signed = (n: number, digits = 1) => {
  const value = round1(n);
  return `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value).toFixed(digits)}`;
};

const two = (n: number) => String(n).padStart(2, "0");

/** 1:02 · 32:14 · 1:18:22 */
export function clock(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`;
}

/** 1:18 h · 45 min */
export function hoursText(seconds: number): string {
  const minutes = Math.round(seconds / 60);
  return minutes >= 60 ? `${Math.floor(minutes / 60)}:${two(minutes % 60)} h` : `${minutes} min`;
}

const MONTHS = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
const DAYS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
export const WEEKDAY_LETTER = ["L", "M", "X", "J", "V", "S", "D"];
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const parts = (date: LocalDate) => {
  const d = new Date(`${date}T00:00:00Z`);
  return { day: d.getUTCDate(), month: d.getUTCMonth(), weekday: d.getUTCDay() };
};

export const monthName = (month: number) => capital(MONTHS[month]);
export const dayName = (date: LocalDate) => DAYS[parts(date).weekday];
export const shortWeekday = (date: LocalDate) => capital(DAYS[parts(date).weekday].slice(0, 3));
export const dayOfMonth = (date: LocalDate) => parts(date).day;
/** "4 dic" */
export const shortDate = (date: LocalDate) => `${parts(date).day} ${MONTHS[parts(date).month].slice(0, 3)}`;
/** "Viernes 4 dic" */
export const longDate = (date: LocalDate) => `${capital(dayName(date))} ${shortDate(date)}`;
/** "Hoy" · "Ayer" · "Jue 3 dic" */
export function relativeDate(date: LocalDate, today: LocalDate): string {
  if (date === today) return "Hoy";
  if (date === addDays(today, -1)) return "Ayer";
  return `${shortWeekday(date)} ${shortDate(date)}`;
}
/** "Noviembre 2026" a partir de YYYY-MM. */
export const monthTitle = (month: string) => `${monthName(Number(month.slice(5, 7)) - 1)} ${month.slice(0, 4)}`;

/** "6:00 a. m." a partir de HH:MM. */
export function time12(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  return `${h % 12 || 12}:${two(m)} ${h < 12 ? "a. m." : "p. m."}`;
}

export const localTime = (instant: string, timeZone: string) =>
  time12(new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit" }).format(new Date(instant)));

/** Una serie en corto: "185×8", "12 reps", "1:30", "2.5 km · 12:00". */
export function setText(
  set: { weightKg: number | null; reps: number | null; durationSec: number | null; distanceM: number | null },
  units: Units,
  tracking: "weight_reps" | "reps" | "time" | "distance",
): string {
  if (tracking === "reps") return `${set.reps ?? 0} reps`;
  if (tracking === "time") return clock(set.durationSec ?? 0);
  if (tracking === "distance") {
    return `${displayDistance(set.distanceM ?? 0, units)} ${distanceUnit(units)} · ${clock(set.durationSec ?? 0)}`;
  }
  // Sin peso anotado no se muestra "0×8": no se levantó cero, no se escribió.
  if (set.weightKg === null) return `${set.reps ?? 0} reps`;
  return `${formatNumber(displayWeight(set.weightKg, units))}×${set.reps ?? 0}`;
}
