"use client";

import Link from "next/link";
import { LineChart } from "@/components/ui/charts";
import { card, IconLink, LinkRow, PageHeader, Rows } from "@/components/ui/kit";
import { Screen } from "@/components/ui/screen";
import { GOAL_LABEL, MEASUREMENT_LABEL } from "@/lib/catalog/labels";
import { weeklyGoal } from "@/lib/data/selectors";
import { useData } from "@/lib/data/store";
import type { MeasurementType } from "@/lib/data/types";
import { measurementChange, measurementsOf, weightsSince } from "@/lib/domain/body";
import { addDays, startOfWeek, toLocalDate } from "@/lib/domain/dates";
import { monthName, signed, time12 } from "@/lib/domain/format";
import { between } from "@/lib/domain/stats";
import { displayLength, displayWeight, weightUnit } from "@/lib/domain/units";
import { useToday } from "@/lib/hooks";

const PREVIEW: MeasurementType[] = ["chest", "waist", "biceps_r", "thigh_r"];

export default function Profile() {
  const data = useData();
  const today = useToday();
  const { units, lengthUnit, timezone, weekStart, reminderEnabled, reminderTime } = data.settings;
  const unit = weightUnit(units);
  const name = data.profile.name?.trim();
  const since = toLocalDate(new Date(data.profile.createdAt), timezone);
  const total = data.sessions.length;

  const current = data.weights.at(-1);
  const recent = weightsSince(data.weights, addDays(today, -56), timezone);
  const goalKg = data.profile.weightGoalKg;
  const change = recent.length > 1 ? displayWeight(recent.at(-1)!.weightKg, units) - displayWeight(recent[0].weightKg, units) : null;

  const weekFrom = startOfWeek(today, weekStart);
  const done = between(data.sessions, weekFrom, addDays(weekFrom, 6)).length;
  const goal = weeklyGoal(data);

  return (
    <Screen className="!gap-3 !px-4 !pb-36">
      <PageHeader title="Perfil">
        <IconLink href="/ajustes" icon="gear" label="Ajustes" />
      </PageHeader>

      <Link href="/perfil/editar?paso=datos" className="flex items-center gap-3.5 px-1">
        <span aria-hidden className="flex size-16 flex-none items-center justify-center rounded-full bg-surface text-xl font-extrabold">
          {name ? name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase() : "S"}
        </span>
        <span>
          <span className="block text-xl font-bold">{name || "Añade tu nombre"}</span>
          <span className="block text-[13px] text-fg-muted">
            {total} {total === 1 ? "entreno" : "entrenos"} · desde {monthName(Number(since.slice(5, 7)) - 1).toLowerCase()} {since.slice(0, 4)}
          </span>
        </span>
      </Link>

      <section className={`${card} flex-none px-4.5 py-4`}>
        <div className="flex items-center gap-2">
          <h2 className="flex-1 text-sm font-medium text-fg-muted">Peso corporal</h2>
          <Link href="/peso/registrar" className="flex h-9 items-center rounded-full bg-fg px-4 text-[13px] font-semibold text-ink">Registrar</Link>
        </div>
        <Link href="/peso" className="mt-1 block">
          <span className="flex items-baseline gap-2">
            <span className="text-[30px] font-extrabold">{current ? displayWeight(current.weightKg, units).toFixed(1) : "—"}</span>
            <span className="text-sm text-fg-dim">{unit}</span>
            {change !== null && <span className="ml-auto text-[13px] text-fg-soft">{signed(change)} en 8 sem</span>}
          </span>
          {data.weights.length > 0 && (
            <LineChart
              values={data.weights.slice(-30).map((w) => displayWeight(w.weightKg, units))}
              goal={goalKg === null ? null : displayWeight(goalKg, units)}
              label="Evolución del peso"
              height={60}
            />
          )}
          <span className="mt-1 block text-xs text-fg-dim">
            {goalKg === null ? "Ver historial y definir meta" : `Meta ${displayWeight(goalKg, units)} ${unit}`}
          </span>
        </Link>
      </section>

      <section className={`${card} flex-none px-4.5 py-4`}>
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-medium text-fg-muted">Meta semanal</h2>
          <span className="text-[15px] font-bold">{done} de {goal} entrenos</span>
        </div>
        <div aria-hidden className="mt-3 flex gap-1.5">
          {Array.from({ length: goal }, (_, i) => (
            <span key={i} className={`h-2 flex-1 rounded-full ${i < done ? "bg-fg" : "bg-track"}`} />
          ))}
        </div>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-medium text-fg-muted">Medidas</h2>
        <ul className="grid grid-cols-2 gap-2.5">
          {PREVIEW.map((type) => {
            const last = measurementsOf(data.measurements, type).at(-1);
            const delta = measurementChange(data.measurements, type, today);
            return (
              <li key={type}>
                <Link href={`/medidas?tipo=${type}`} className={`${card} block px-4 py-3`}>
                  <span className="block text-xs text-fg-muted">{MEASUREMENT_LABEL[type]}</span>
                  <span className="mt-1 flex items-baseline gap-1">
                    <span className="text-xl font-bold">{last ? displayLength(last.valueCm, lengthUnit).toFixed(1) : "—"}</span>
                    <span className="text-xs text-fg-dim">{lengthUnit}</span>
                    {delta !== null && (
                      <span className="ml-auto text-xs text-fg-soft">{signed(lengthUnit === "in" ? displayLength(delta, lengthUnit) : delta)}</span>
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <Rows>
        <LinkRow href="/perfil/editar?paso=objetivo" label="Objetivo" value={GOAL_LABEL[data.profile.goal]} />
        <LinkRow href="/ajustes" label="Unidades" value={`${weightUnit(units)} / ${lengthUnit}`} />
        <LinkRow href="/ajustes" label="Recordatorios" value={reminderEnabled ? time12(reminderTime) : "Apagado"} />
      </Rows>
    </Screen>
  );
}
