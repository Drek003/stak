import type { LocalDate, WeekStart } from "./types";

/** Fecha local (YYYY-MM-DD) de un instante en la zona horaria dada (RN-11, CA-M6-02). */
export function toLocalDate(instant: Date, timeZone: string): LocalDate {
  // en-CA formatea como YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(instant);
}

// La aritmética de fechas se hace en UTC para que el horario de verano no la afecte.
const toUtc = (date: LocalDate) => new Date(`${date}T00:00:00Z`);

export function addDays(date: LocalDate, days: number): LocalDate {
  const d = toUtc(date);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Días enteros de `from` a `to` (negativo si `to` es anterior). */
export const daysBetween = (from: LocalDate, to: LocalDate) => Math.round((toUtc(to).getTime() - toUtc(from).getTime()) / 86_400_000);

/** Día de la semana ISO: 1 = lunes … 7 = domingo. */
export function isoWeekday(date: LocalDate): number {
  return toUtc(date).getUTCDay() || 7;
}

export function startOfWeek(date: LocalDate, weekStart: WeekStart = "monday"): LocalDate {
  const iso = isoWeekday(date);
  const offset = weekStart === "monday" ? iso - 1 : iso % 7;
  return addDays(date, -offset);
}
