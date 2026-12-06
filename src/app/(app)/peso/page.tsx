"use client";

import Link from "next/link";
import { useState } from "react";
import { NumberField } from "@/components/number-field";
import { LineChart } from "@/components/ui/charts";
import { Icon } from "@/components/ui/icon";
import { card, Empty, Meter, PageHeader, pill, Ranges } from "@/components/ui/kit";
import { buttonStyles, Screen } from "@/components/ui/screen";
import { Sheet } from "@/components/ui/sheet";
import { updateProfile } from "@/lib/data/actions";
import { useData } from "@/lib/data/store";
import { goalProgress, weekAverage, weightInRange, WEIGHT_RANGE, weightsSince } from "@/lib/domain/body";
import { addDays, toLocalDate } from "@/lib/domain/dates";
import { localTime, relativeDate, shortDate, signed } from "@/lib/domain/format";
import { displayWeight, toKg, weightUnit } from "@/lib/domain/units";
import { useToday } from "@/lib/hooks";

const RANGES = [
  { value: "30", label: "1M" },
  { value: "91", label: "3M" },
  { value: "183", label: "6M" },
  { value: "365", label: "1A" },
] as const;

export default function Weight() {
  const data = useData();
  const today = useToday();
  const { units, timezone } = data.settings;
  const unit = weightUnit(units);
  const [range, setRange] = useState<(typeof RANGES)[number]["value"]>("91");
  const [editingGoal, setEditingGoal] = useState(false);
  const goalKg = data.profile.weightGoalKg;
  const [goalDraft, setGoalDraft] = useState<number | null>(null);
  const [goalError, setGoalError] = useState(false);

  const show = (kg: number) => displayWeight(kg, units);
  const current = data.weights.at(-1);
  const inRange = weightsSince(data.weights, addDays(today, -Number(range)), timezone);
  const change = inRange.length > 1 ? show(inRange.at(-1)!.weightKg) - show(inRange[0].weightKg) : null;
  const start = data.weights[0];
  const average = weekAverage(data.weights, today, timezone);
  const records = data.weights.map((w, i) => ({ ...w, diff: i ? show(w.weightKg) - show(data.weights[i - 1].weightKg) : null })).reverse();

  const openGoal = () => {
    setGoalDraft(goalKg === null ? null : show(goalKg));
    setGoalError(false);
    setEditingGoal(true);
  };
  const saveGoal = () => {
    if (goalDraft !== null && !weightInRange(goalDraft, units)) return setGoalError(true);
    updateProfile({ weightGoalKg: goalDraft === null ? null : toKg(goalDraft, units) });
    setEditingGoal(false);
  };

  return (
    <Screen className="!gap-3 !px-4 !pb-28">
      <PageHeader title="Peso corporal" back="/perfil" />

      {!current ? (
        <Empty title="Sin registros" text="Registra tu peso para ver tu evolución." />
      ) : (
        <>
          <section className={`${card} flex-none px-4.5 py-4`}>
            <p className="text-sm text-fg-muted">Actual · {relativeDate(toLocalDate(new Date(current.measuredAt), timezone), today).toLowerCase()}</p>
            <p className="mt-1 flex items-baseline gap-2">
              <span className="text-[38px] leading-none font-extrabold">{show(current.weightKg).toFixed(1)}</span>
              <span className="text-sm text-fg-dim">{unit}</span>
              {change !== null && <span className="ml-auto text-sm font-semibold text-fg-soft">{signed(change)} {unit}</span>}
            </p>
            <div className="mt-3 mb-3">
              {inRange.length ? (
                <LineChart values={inRange.map((w) => show(w.weightKg))} goal={goalKg === null ? null : show(goalKg)} label="Peso en el periodo" height={130} />
              ) : (
                <p className="py-8 text-center text-sm text-fg-muted">Sin registros en este periodo.</p>
              )}
            </div>
            <Ranges label="Periodo" value={range} onChange={setRange} options={[...RANGES]} className="bg-surface" />
          </section>

          <section className={`${card} flex-none px-4.5 py-4`}>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold">Progreso a la meta</h2>
              {goalKg !== null && (
                <span className="text-xs text-fg-muted">faltan {Math.abs(show(goalKg) - show(current.weightKg)).toFixed(1)} {unit}</span>
              )}
            </div>
            {goalKg !== null && (
              <div className="mt-3">
                <Meter value={goalProgress(start.weightKg, current.weightKg, goalKg)} label="Progreso a la meta de peso" />
              </div>
            )}
            <dl className="mt-3 grid grid-cols-3 text-center">
              <div>
                <dt className="text-xs text-fg-muted">Inicio</dt>
                <dd className="text-[15px] font-bold">{show(start.weightKg).toFixed(1)}</dd>
              </div>
              <div>
                <dt className="text-xs text-fg-muted">Prom. 7 días</dt>
                <dd className="text-[15px] font-bold">{average === null ? "—" : show(average).toFixed(1)}</dd>
              </div>
              <div>
                <dt className="text-xs text-fg-muted">Meta</dt>
                <dd>
                  <button type="button" onClick={openGoal} className="-mt-0.5 h-8 cursor-pointer text-[15px] font-bold text-accent">
                    {goalKg === null ? "Definir" : show(goalKg).toFixed(1)}
                  </button>
                </dd>
              </div>
            </dl>
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="px-1 text-[13px] font-medium text-fg-muted">Registros</h2>
            <ul className={`${card} divide-y divide-line px-4.5`}>
              {records.map((r) => {
                const date = toLocalDate(new Date(r.measuredAt), timezone);
                return (
                  <li key={r.id}>
                    <Link href={`/peso/registrar?id=${r.id}`} className="flex min-h-14 items-center gap-3">
                      <span className="flex-1">
                        <span className="block text-sm font-semibold">{relativeDate(date, today)}{date < addDays(today, -300) ? ` ${date.slice(0, 4)}` : ""}</span>
                        <span className="block text-xs text-fg-muted">{date >= addDays(today, -1) ? `${shortDate(date)} · ` : ""}{localTime(r.measuredAt, timezone)}{r.fasted ? " · en ayunas" : ""}</span>
                      </span>
                      {r.diff !== null && (
                        <span className={`text-xs font-semibold ${r.diff > 0 ? "text-success" : "text-fg-muted"}`}>{signed(r.diff)}</span>
                      )}
                      <span className="w-14 text-right text-[15px] font-bold">{show(r.weightKg).toFixed(1)}</span>
                      <Icon name="chevron" size={15} />
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}

      <div className="fixed inset-x-0 bottom-0 mx-auto w-full max-w-[430px] bg-bg px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Link href="/peso/registrar" className={buttonStyles.primary}>+ Registrar peso</Link>
      </div>

      <Sheet open={editingGoal} onClose={() => setEditingGoal(false)} title="Meta de peso" description={`En ${unit}. Déjalo vacío para quitar la meta.`}>
        <NumberField label={`Meta de peso en ${unit}`} value={goalDraft} onChange={setGoalDraft} className="!h-14 !text-2xl" />
        {goalError && (
          <p role="alert" className="text-center text-[13px] text-danger">Escribe un valor entre {WEIGHT_RANGE[units][0]} y {WEIGHT_RANGE[units][1]} {unit}.</p>
        )}
        <button type="button" onClick={saveGoal} className={`${pill} flex-none`}>Guardar meta</button>
      </Sheet>
    </Screen>
  );
}
