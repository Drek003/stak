import type { UserData } from "@/lib/data/types";
import { MEASUREMENT_LABEL, EFFORT_LABEL } from "@/lib/catalog/labels";
import { localTime } from "./format";
import { durationSec, totals } from "./stats";
import { toLocalDate } from "./dates";
import { displayDistance, displayLength, displayWeight, distanceUnit, weightUnit } from "./units";

type Cell = string | number | null;

const cell = (value: Cell) => {
  if (value === null) return "";
  if (typeof value === "number") return String(value);
  // Un texto que empiece así lo ejecutaría la hoja de cálculo como fórmula.
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\n\r]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
};

const section = (title: string, header: string[], rows: Cell[][]) =>
  [title, header.map(cell).join(","), ...rows.map((r) => r.map(cell).join(","))].join("\r\n");

/** RF-M2-08 y CA-M2-04: entrenos, series, pesos y medidas en la unidad elegida. */
export function exportCsv(data: UserData, nameOf: (exercise: string) => string): string {
  const { units, timezone } = data.settings;
  const length = data.settings.lengthUnit ?? "cm";
  const weight = (kg: number | null) => (kg === null ? null : displayWeight(kg, units));
  const w = weightUnit(units);

  const workouts = data.sessions.map((s) => {
    const sum = totals([s]);
    return [
      s.localDate, localTime(s.startedAt, timezone), s.routineName, Math.round(durationSec(s) / 60),
      sum.sets, sum.reps, Math.round(displayWeight(sum.volumeKg, units)), s.effort ? EFFORT_LABEL[s.effort - 1] : null,
    ];
  });
  const sets = data.sessions.flatMap((s) =>
    s.exercises.flatMap((e) =>
      e.sets.filter((set) => set.completed).map((set, i) => [
        s.localDate, s.routineName, nameOf(e.exercise), i + 1, weight(set.weightKg), set.reps, set.durationSec,
        set.distanceM === null ? null : displayDistance(set.distanceM, units),
      ]),
    ),
  );
  const weights = data.weights.map((x) => [
    toLocalDate(new Date(x.measuredAt), timezone), localTime(x.measuredAt, timezone), weight(x.weightKg), x.fasted ? "Sí" : "No",
  ]);
  const measurements = data.measurements.map((m) => [m.date, MEASUREMENT_LABEL[m.type], displayLength(m.valueCm, length)]);

  return [
    section("Entrenos", ["Fecha", "Hora", "Rutina", "Duración (min)", "Series", "Repeticiones", `Volumen (${w})`, "Esfuerzo"], workouts),
    section("Series", ["Fecha", "Rutina", "Ejercicio", "Serie", `Peso (${w})`, "Repeticiones", "Tiempo (s)", `Distancia (${distanceUnit(units)})`], sets),
    section("Peso corporal", ["Fecha", "Hora", `Peso (${w})`, "En ayunas"], weights),
    section("Medidas", ["Fecha", "Medida", `Valor (${length})`], measurements),
  ].join("\r\n\r\n");
}
