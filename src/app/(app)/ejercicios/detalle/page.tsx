"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { exerciseSubtitle, equipmentText, initials } from "@/components/exercise-list";
import { Notes, Technique } from "@/components/exercise-info";
import { LineChart } from "@/components/ui/charts";
import { card, Empty, LinkRow, PageHeader, Ranges, roundButton, Rows } from "@/components/ui/kit";
import { buttonStyles, Screen } from "@/components/ui/screen";
import { ConfirmSheet, Sheet } from "@/components/ui/sheet";
import { Icon } from "@/components/ui/icon";
import { withParams } from "@/components/with-params";
import { useExercises } from "@/lib/catalog";
import { GROUP_LABEL, muscleLabel } from "@/lib/catalog/labels";
import { saveExercise } from "@/lib/data/actions";
import { useData } from "@/lib/data/store";
import { addDays } from "@/lib/domain/dates";
import { formatNumber, relativeDate, setText, shortDate, signed, volumeIn } from "@/lib/domain/format";
import { best1RM, exerciseRecords, toEntry } from "@/lib/domain/stats";
import { volumeKg } from "@/lib/domain/rules";
import { displayWeight, weightUnit } from "@/lib/domain/units";
import { useToday } from "@/lib/hooks";

const RANGES = [
  { value: "30", label: "1M" },
  { value: "91", label: "3M" },
  { value: "365", label: "1A" },
  { value: "all", label: "Todo" },
] as const;

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className={`${card} px-4 py-3.5`}>
      <dt className="text-xs text-fg-muted">{label}</dt>
      <dd className="mt-1 text-xl font-bold">{value}</dd>
    </div>
  );
}

function ExerciseDetail() {
  const router = useRouter();
  const key = useSearchParams().get("id") ?? "";
  const data = useData();
  const today = useToday();
  const { get, loading } = useExercises();
  const exercise = get(key);
  const [range, setRange] = useState<(typeof RANGES)[number]["value"]>("91");
  const [menu, setMenu] = useState<"options" | "delete" | null>(null);

  if (loading) return <Screen className="!px-4"><p role="status" className="text-sm text-fg-muted">Cargando…</p></Screen>;

  const { units } = data.settings;
  const unit = weightUnit(units);
  const { history, maxWeight, bestSet, mostReps, best1RM: record } = exerciseRecords(data.sessions, key);
  const weighted = exercise.tracking === "weight_reps";
  const from = range === "all" ? "" : addDays(today, -Number(range));
  const points = history.flatMap((h) => {
    const value = best1RM(h.sets);
    return h.session.localDate >= from && value !== null ? [displayWeight(value, units)] : [];
  });
  const recent = history.slice(-3).reverse();
  const custom = data.exercises.find((e) => e.id === key);
  const alternatives = exercise.alternatives.map(get).filter((e) => !e.archived);
  const w = (kg: number | null | undefined) => (kg ? formatNumber(displayWeight(kg, units)) : "—");

  const remove = () => {
    if (!custom) return;
    // Se archiva: el historial no cambia (CA-M3-04).
    saveExercise({ ...custom, archivedAt: new Date().toISOString() });
    router.replace("/ejercicios");
  };

  return (
    <Screen className="!gap-3 !px-4">
      <PageHeader title="" back="/ejercicios">
        {custom && !custom.archivedAt && (
          <button type="button" aria-label="Opciones del ejercicio" onClick={() => setMenu("options")} className={`${roundButton} bg-card`}>
            <Icon name="more" strokeWidth={3} />
          </button>
        )}
      </PageHeader>
      <div className="px-1">
        <h1 className="text-[28px] leading-[1.15] font-extrabold tracking-[-0.02em] first-letter:uppercase">{exercise.name}</h1>
        <ul className="mt-2.5 flex flex-wrap gap-1.5">
          {[GROUP_LABEL[exercise.group], equipmentText(exercise), ...(exercise.custom ? ["Propio"] : [])].map((t) => (
            <li key={t} className="rounded-full bg-card px-3 py-1.5 text-xs font-semibold text-fg-soft">{t}</li>
          ))}
        </ul>
        {exercise.target && (
          <p className="mt-2.5 text-[13px] text-fg-muted">
            Objetivo: <span className="text-fg">{muscleLabel(exercise.target)}</span>
            {exercise.secondary.length > 0 && <> · Secundarios: {[...new Set(exercise.secondary.map(muscleLabel))].join(", ")}</>}
          </p>
        )}
      </div>

      {history.length === 0 ? (
        <Empty title="Sin registros todavía" text="Cuando lo hagas en un entreno verás aquí tu progreso y tus récords." />
      ) : (
        <>
          {weighted && (
            <section className={`${card} flex-none px-4.5 py-4`}>
              <h2 className="text-sm font-medium text-fg-muted">1RM estimado</h2>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-[34px] font-extrabold">{points.length ? formatNumber(points.at(-1)!) : "—"}</span>
                <span className="text-sm text-fg-dim">{unit}</span>
                {points.length > 1 && (
                  <span className={`ml-auto text-sm font-semibold ${points.at(-1)! >= points[0] ? "text-success" : "text-fg-muted"}`}>
                    {signed(points.at(-1)! - points[0])} {unit}
                  </span>
                )}
              </div>
              <div className="mt-2 mb-3">
                {points.length ? <LineChart values={points} label="Evolución del 1RM estimado" height={100} /> : <p className="py-6 text-center text-sm text-fg-muted">Sin series de 1 a 12 reps en este periodo.</p>}
              </div>
              <Ranges label="Periodo" value={range} onChange={setRange} options={[...RANGES]} className="bg-surface" />
              {record !== null && <p className="mt-2.5 text-xs text-fg-dim">Récord: {w(record)} {unit} (fórmula de Epley)</p>}
            </section>
          )}
          <dl className="grid grid-cols-2 gap-2.5">
            {weighted && <Stat label="Mayor peso" value={`${w(maxWeight?.weightKg)} ${unit}`} />}
            {weighted && <Stat label="Mejor serie" value={bestSet ? setText(bestSet, units, "weight_reps") : "—"} />}
            {(weighted || exercise.tracking === "reps") && (
              <Stat label="Más reps" value={mostReps ? `${mostReps.reps}${weighted && mostReps.weightKg ? ` @ ${w(mostReps.weightKg)}` : ""}` : "—"} />
            )}
            <Stat label="Sesiones" value={String(history.length)} />
          </dl>
          <section className="flex flex-col gap-2">
            <h2 className="px-1 text-[13px] font-medium text-fg-muted">Historial reciente</h2>
            <ul className={`${card} divide-y divide-line px-4.5`}>
              {recent.map(({ session, sets }) => (
                <li key={session.id}>
                  <Link href={`/entreno/resumen?id=${session.id}`} className="flex min-h-16 items-center gap-3 py-2.5">
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">{relativeDate(session.localDate, today)}{session.localDate >= addDays(today, -1) ? ` · ${shortDate(session.localDate)}` : ""}</span>
                      <span className="block text-xs text-fg-muted">{sets.map((s) => setText(s, units, exercise.tracking)).join(" · ")}</span>
                    </span>
                    {weighted && <span className="text-sm text-fg-soft">{formatNumber(Math.round(volumeIn(volumeKg(sets.map(toEntry)), units)))} {unit}</span>}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </>
      )}

      <Technique exercise={exercise} />
      <Notes exercise={key} />

      {alternatives.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-[13px] font-medium text-fg-muted">Alternativas</h2>
          <ul className={`${card} divide-y divide-line px-3.5`}>
            {alternatives.map((e) => (
              <li key={e.key}>
                <Link href={`/ejercicios/detalle?id=${e.key}`} className="flex min-h-16 items-center gap-3">
                  <span aria-hidden className="flex size-10 flex-none items-center justify-center rounded-xl bg-surface text-[13px] font-bold text-fg-soft">{initials(e.name)}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold first-letter:uppercase">{e.name}</span>
                    <span className="block text-xs text-fg-muted">{exerciseSubtitle(e)}</span>
                  </span>
                  <Icon name="chevron" size={16} />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Sheet open={menu === "options"} onClose={() => setMenu(null)} title="Ejercicio propio">
        <Rows>
          <LinkRow href={`/ejercicios/nuevo?id=${key}`} label="Editar ejercicio" />
          <LinkRow label="Borrar ejercicio" onClick={() => setMenu("delete")} />
        </Rows>
        <button type="button" onClick={() => setMenu(null)} className={`${buttonStyles.ghost} cursor-pointer`}>Cerrar</button>
      </Sheet>
      <ConfirmSheet
        open={menu === "delete"}
        onClose={() => setMenu(null)}
        title="¿Borrar ejercicio?"
        description="Deja de aparecer en la biblioteca. Tus entrenos anteriores no cambian."
        confirm="Borrar ejercicio"
        onConfirm={remove}
      />
    </Screen>
  );
}

export default withParams(ExerciseDetail);
