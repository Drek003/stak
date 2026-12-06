"use client";

import Link from "next/link";
import { useState } from "react";
import { initials } from "@/components/exercise-list";
import { Segmented } from "@/components/ui/choices";
import { BarChart } from "@/components/ui/charts";
import { Icon } from "@/components/ui/icon";
import { card, Chips, Delta, Empty, PageHeader, pill } from "@/components/ui/kit";
import { Screen } from "@/components/ui/screen";
import { useExercises } from "@/lib/catalog";
import { GROUP_LABEL, GROUPS } from "@/lib/catalog/labels";
import { useData } from "@/lib/data/store";
import { addDays } from "@/lib/domain/dates";
import { compact, formatNumber, hoursText, shortDate, volumeIn } from "@/lib/domain/format";
import {
  between, percentChange, periodComparison, setsByGroup, topExercisesByVolume, weeklyTotals,
} from "@/lib/domain/stats";
import { weightUnit } from "@/lib/domain/units";
import { useToday } from "@/lib/hooks";

const RANGES = {
  "4w": { label: "4S", weeks: 4, text: "4 semanas" },
  "3m": { label: "3M", weeks: 13, text: "3 meses" },
  "6m": { label: "6M", weeks: 26, text: "6 meses" },
  "1y": { label: "1A", weeks: 52, text: "1 año" },
} as const;
type Range = keyof typeof RANGES;
type Metric = "volume" | "reps" | "sets";

const METRIC_TITLE: Record<Metric, string> = { volume: "Volumen", reps: "Repeticiones", sets: "Series" };
/** Rango ideal de series por músculo y semana (RN-08). */
const IDEAL = { min: 10, max: 20 };
const SCALE = 24;

export default function Statistics() {
  const data = useData();
  const today = useToday();
  const { get } = useExercises();
  const [range, setRange] = useState<Range>("3m");
  const [metric, setMetric] = useState<Metric>("volume");
  const { units, weekStart } = data.settings;
  const unit = weightUnit(units);

  if (data.sessions.length === 0) {
    return (
      <Screen className="!gap-3 !px-4">
        <PageHeader title="Estadísticas" back="/" />
        <Empty title="Todavía no hay datos" text="Termina tu primer entreno y aquí verás tu volumen, tus series y tus récords.">
          <Link href="/rutinas" className={pill}>Empezar un entreno</Link>
        </Empty>
      </Screen>
    );
  }

  const { weeks, text } = RANGES[range];
  const days = weeks * 7;
  const { current, previous } = periodComparison(data.sessions, today, days);
  const sessions = between(data.sessions, addDays(today, 1 - days), today);
  const weekly = weeklyTotals(data.sessions, today, weeks, weekStart);
  const valueOf = (w: (typeof weekly)[number]) => (metric === "volume" ? volumeIn(w.volumeKg, units) : w[metric]);
  const thisWeek = valueOf(weekly.at(-1)!);

  // El promedio semanal cuenta desde el primer entreno: quien empezó hace poco no sale "bajo".
  const first = sessions.reduce((min, s) => (s.localDate < min ? s.localDate : min), today);
  const activeWeeks = Math.min(weeks, Math.max(1, Math.ceil((Date.parse(today) - Date.parse(first) + 86_400_000) / (7 * 86_400_000))));
  const byGroup = setsByGroup(sessions, (key) => get(key).group);
  const top = topExercisesByVolume(sessions);

  const cards = [
    { label: "Entrenos", value: String(current.workouts), change: percentChange(current.workouts, previous.workouts) },
    { label: `Volumen (${unit})`, value: compact(volumeIn(current.volumeKg, units)), change: percentChange(current.volumeKg, previous.volumeKg) },
    { label: "Tiempo", value: hoursText(current.seconds), change: percentChange(current.seconds, previous.seconds) },
  ];

  return (
    <Screen className="!gap-3 !px-4">
      <PageHeader title="Estadísticas" back="/" />
      <div className="flex justify-center">
        <Segmented
          label="Rango"
          value={range}
          onChange={setRange}
          options={(Object.keys(RANGES) as Range[]).map((r) => ({ value: r, label: RANGES[r].label }))}
        />
      </div>

      <dl className="grid grid-cols-3 gap-2">
        {cards.map((c) => (
          <div key={c.label} className={`${card} px-3 py-3`}>
            <dt className="truncate text-xs text-fg-muted">{c.label}</dt>
            <dd className="mt-1">
              <span className="block text-xl font-bold">{c.value}</span>
              <Delta value={c.change} />
            </dd>
          </div>
        ))}
      </dl>

      <section className={`${card} flex flex-none flex-col gap-3 px-4 py-4`}>
        <Chips
          label="Métrica"
          value={metric}
          onChange={setMetric}
          options={[{ value: "volume", label: "Volumen" }, { value: "reps", label: "Reps" }, { value: "sets", label: "Series" }]}
        />
        <div>
          <h2 className="text-xs text-fg-muted">{METRIC_TITLE[metric]} por semana · {text}</h2>
          <p className="mt-0.5 text-xl font-bold">
            {compact(thisWeek)} <span className="text-xs font-medium text-fg-dim">{metric === "volume" ? `${unit} ` : ""}esta semana</span>
          </p>
        </div>
        <BarChart
          label={`${METRIC_TITLE[metric]} por semana`}
          accent="bg-accent"
          bars={weekly.map((w, i) => ({
            label: weeks <= 13 ? `S${i + 1}` : shortDate(w.from).split(" ")[1],
            value: valueOf(w),
            highlight: i === weekly.length - 1,
          }))}
        />
      </section>

      <section className={`${card} flex flex-none flex-col gap-2.5 px-4 py-4`}>
        <div>
          <h2 className="text-sm font-bold">Series por músculo / semana</h2>
          <p className="text-xs text-fg-muted">Promedio · rango ideal {IDEAL.min}–{IDEAL.max}</p>
        </div>
        {GROUPS.filter((g) => g !== "cardio").map((g) => {
          const value = Math.round(((byGroup[g] ?? 0) / activeWeeks) * 10) / 10;
          const outside = value < IDEAL.min || value > IDEAL.max;
          return (
            <div key={g} className="flex items-center gap-2.5 text-[13px]">
              <span className="w-16 flex-none">{GROUP_LABEL[g]}</span>
              <span className="relative h-3 flex-1 overflow-hidden rounded-full bg-surface">
                <span className="absolute inset-y-0 bg-white/12" style={{ left: `${(IDEAL.min / SCALE) * 100}%`, width: `${((IDEAL.max - IDEAL.min) / SCALE) * 100}%` }} />
                <span className={`absolute inset-y-0 left-0 rounded-full ${outside ? "bg-warning" : "bg-done"}`} style={{ width: `${Math.min(1, value / SCALE) * 100}%` }} />
              </span>
              <span className={`w-9 flex-none text-right font-semibold ${outside ? "text-warning" : ""}`}>
                {formatNumber(value)}
                {outside && <span className="sr-only"> fuera del rango ideal</span>}
              </span>
            </div>
          );
        })}
      </section>

      {top.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-[13px] font-medium text-fg-muted">Ejercicios con más volumen</h2>
          <ul className={`${card} divide-y divide-line px-3.5`}>
            {top.map(({ exercise, volumeKg }) => (
              <li key={exercise}>
                <Link href={`/ejercicios/detalle?id=${exercise}`} className="flex min-h-16 items-center gap-3">
                  <span aria-hidden className="flex size-10 flex-none items-center justify-center rounded-xl bg-surface text-[13px] font-bold text-fg-soft">{initials(get(exercise).name)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold first-letter:uppercase">{get(exercise).name}</span>
                    <span className="block text-xs text-fg-muted">{compact(volumeIn(volumeKg, units))} {unit}</span>
                  </span>
                  <Icon name="chevron" size={16} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Screen>
  );
}
