"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { equipmentText, ExerciseThumb } from "@/components/exercise-list";
import { PreviewThumb } from "@/components/exercise-preview";
import { ExerciseOptions } from "@/components/exercise-options";
import { NumberField } from "@/components/number-field";
import { Icon } from "@/components/ui/icon";
import { card, roundButton, useBack } from "@/components/ui/kit";
import { buttonStyles, Screen } from "@/components/ui/screen";
import { Sheet } from "@/components/ui/sheet";
import { useExercises } from "@/lib/catalog";
import { GROUP_LABEL, muscleLabel } from "@/lib/catalog/labels";
import { useData, useStore, type Rest } from "@/lib/data/store";
import type { SessionExercise, Tracking, WorkSet } from "@/lib/data/types";
import {
  adjustRest, discardWorkout, finishWorkout, goToExercise, stopRest, toggleSet, updateExercise,
} from "@/lib/data/workout";
import { clock, formatNumber, setText } from "@/lib/domain/format";
import { best1RM, previousSets } from "@/lib/domain/stats";
import type { Units } from "@/lib/domain/types";
import { displayDistance, displayWeight, distanceUnit, toKg, toMeters, weightUnit } from "@/lib/domain/units";
import { emptySet, MAX_SETS, setCounts } from "@/lib/domain/workout";
import { useNow } from "@/lib/hooks";
import { alertRestEnd, unlockSound, useWakeLock } from "@/lib/hooks/rest-alert";

/** ¿La serie tiene lo mínimo para darla por hecha? */
const filled = (s: WorkSet, tracking: Tracking) =>
  tracking === "time" ? Boolean(s.durationSec) : tracking === "distance" ? Boolean(s.distanceM) : Boolean(s.reps);

const COLUMNS: Record<Tracking, string> = {
  weight_reps: "grid-cols-[1.75rem_1fr_4.5rem_3.5rem_2.75rem]",
  reps: "grid-cols-[1.75rem_1fr_4.5rem_2.75rem]",
  time: "grid-cols-[1.75rem_1fr_4.5rem_2.75rem]",
  distance: "grid-cols-[1.75rem_1fr_3.75rem_4rem_2.75rem]",
};

function SetTable({ item, tracking, units, previous }: {
  item: SessionExercise;
  tracking: Tracking;
  units: Units;
  previous: WorkSet[];
}) {
  const [missing, setMissing] = useState(false);
  const current = item.sets.find((s) => !s.completed)?.id;
  const patch = (id: string, changes: Partial<WorkSet>) => {
    setMissing(false);
    updateExercise(item.id, (e) => ({ ...e, sets: e.sets.map((s) => (s.id === id ? { ...s, ...changes } : s)) }));
  };
  const check = (set: WorkSet) => {
    unlockSound();
    if (!set.completed && !filled(set, tracking)) return setMissing(true);
    toggleSet(item.id, set.id);
  };
  const addSet = () =>
    updateExercise(item.id, (e) => ({
      ...e,
      sets: [...e.sets, { ...(e.sets.at(-1) ?? emptySet()), id: emptySet().id, completed: false }],
    }));
  const heads = {
    weight_reps: [weightUnit(units), "reps"],
    reps: ["reps"],
    time: ["tiempo"],
    distance: [distanceUnit(units), "tiempo"],
  }[tracking];

  return (
    <div className="flex flex-col gap-1">
      <div aria-hidden className={`grid ${COLUMNS[tracking]} items-center gap-2 px-1.5 text-[10px] font-semibold tracking-wide text-fg-dim uppercase`}>
        <span className="text-center">Serie</span>
        <span>Anterior</span>
        {heads.map((h) => <span key={h} className="text-center">{h}</span>)}
        <span />
      </div>
      <ol className="flex flex-col gap-1">
        {item.sets.map((set, i) => {
          const n = i + 1;
          const tone = set.completed ? "bg-success/12" : set.id === current ? "bg-selected" : "";
          return (
            <li key={set.id} className={`grid ${COLUMNS[tracking]} items-center gap-2 rounded-2xl px-1.5 py-1 ${tone}`}>
              <span className="text-center text-sm font-bold">{n}</span>
              <span className="truncate text-xs text-fg-muted">{previous[i] ? setText(previous[i], units, tracking) : "—"}</span>
              {tracking === "weight_reps" && (
                <NumberField
                  label={`Peso de la serie ${n}`}
                  value={set.weightKg === null ? null : displayWeight(set.weightKg, units)}
                  max={2000}
                  onChange={(v) => patch(set.id, { weightKg: v === null ? null : toKg(v, units) })}
                />
              )}
              {(tracking === "weight_reps" || tracking === "reps") && (
                <NumberField label={`Repeticiones de la serie ${n}`} integer max={999} value={set.reps} onChange={(reps) => patch(set.id, { reps })} />
              )}
              {tracking === "distance" && (
                <NumberField
                  label={`Distancia de la serie ${n}`}
                  value={set.distanceM === null ? null : displayDistance(set.distanceM, units)}
                  max={1000}
                  onChange={(v) => patch(set.id, { distanceM: v === null ? null : toMeters(v, units) })}
                />
              )}
              {(tracking === "time" || tracking === "distance") && (
                <NumberField label={`Tiempo de la serie ${n}`} time max={86400} value={set.durationSec} onChange={(durationSec) => patch(set.id, { durationSec })} />
              )}
              <button
                type="button"
                aria-pressed={set.completed}
                aria-label={`Serie ${n} completada`}
                onClick={() => check(set)}
                className={`flex size-11 cursor-pointer items-center justify-center rounded-full ${set.completed ? "bg-success text-ink" : "bg-surface text-fg-dim"}`}
              >
                <Icon name="check" size={18} strokeWidth={3} />
              </button>
            </li>
          );
        })}
      </ol>
      {missing && <p role="alert" className="px-1.5 text-xs text-danger">Completa los datos de la serie antes de marcarla.</p>}
      <div className="mt-1 flex gap-2">
        <button
          type="button"
          disabled={item.sets.length >= MAX_SETS}
          onClick={addSet}
          className="h-11 flex-1 cursor-pointer rounded-2xl border-[1.5px] border-dashed border-dash text-sm font-semibold text-fg-soft disabled:opacity-40"
        >
          + Agregar serie
        </button>
        {item.sets.length > 1 && !item.sets.at(-1)!.completed && (
          <button
            type="button"
            onClick={() => updateExercise(item.id, (e) => ({ ...e, sets: e.sets.slice(0, -1) }))}
            className="h-11 cursor-pointer rounded-2xl px-3 text-sm font-semibold text-fg-muted"
          >
            Quitar serie
          </button>
        )}
      </div>
    </div>
  );
}

function RestCard({ rest }: { rest: Rest }) {
  const now = useNow(250);
  const left = Math.ceil((rest.endsAt - now) / 1000);

  useEffect(() => {
    // Con la hora real: `now` puede ir atrasado justo al arrancar un descanso.
    if (left > 0 || rest.endsAt > Date.now()) return;
    // Si se volvió mucho después, no tiene sentido avisar.
    if (Date.now() - rest.endsAt < 3000) alertRestEnd();
    stopRest();
  }, [left, rest.endsAt]);

  const shown = Math.max(0, left);
  const length = 2 * Math.PI * 22;
  return (
    <section className={`${card} flex flex-none items-center gap-3 px-4 py-3`}>
      <svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true">
        <circle cx="26" cy="26" r="22" fill="none" stroke="#2c2c30" strokeWidth="5" />
        <circle
          cx="26" cy="26" r="22" fill="none" stroke="#0a84ff" strokeWidth="5" strokeLinecap="round"
          strokeDasharray={length}
          strokeDashoffset={length * (1 - Math.min(1, shown / rest.totalSec))}
          transform="rotate(-90 26 26)"
        />
      </svg>
      <button type="button" onClick={stopRest} className="flex-1 cursor-pointer text-left" aria-label="Saltar descanso">
        <span className="block text-xs text-fg-muted">Descanso · toca para saltar</span>
        <span role="timer" className="block text-2xl font-bold tabular-nums">{clock(shown)}</span>
      </button>
      <button type="button" onClick={() => adjustRest(-1)} aria-label="Quitar 15 segundos" className={`${roundButton} bg-surface text-sm font-bold`}>−15</button>
      <button type="button" onClick={() => adjustRest(1)} aria-label="Sumar 15 segundos" className={`${roundButton} bg-surface text-sm font-bold`}>+15</button>
    </section>
  );
}

function Elapsed({ since }: { since: string }) {
  const now = useNow(1000);
  return <span className="tabular-nums">{clock((now - Date.parse(since)) / 1000)}</span>;
}

export default function WorkoutScreen() {
  const router = useRouter();
  const back = useBack("/");
  const workout = useStore((s) => s.workout);
  const data = useData();
  const { get, loading } = useExercises();
  const [options, setOptions] = useState<number | null>(null);
  const [finishing, setFinishing] = useState(false);
  const [discarding, setDiscarding] = useState(false);
  const leaving = useRef(false);
  useWakeLock();

  useEffect(() => {
    if (!workout && !leaving.current) router.replace("/");
  }, [workout, router]);

  if (!workout || loading) return null;
  const { session, index, rest } = workout;
  const item = session.exercises[index];
  const exercise = item && get(item.exercise);
  const { units } = data.settings;
  const { done, planned } = setCounts(session);
  const previous = item ? previousSets(data.sessions, item.exercise, session.startedAt) : [];
  const doneSets = item?.sets.filter((s) => s.completed) ?? [];
  const estimate = exercise?.tracking === "weight_reps" ? best1RM(doneSets.length ? doneSets : previous) : null;
  const upcoming = session.exercises.slice(index + 1);
  const allDone = item?.sets.every((s) => s.completed);
  const last = index === session.exercises.length - 1;

  const finish = () => {
    leaving.current = true;
    const saved = finishWorkout();
    router.replace(saved ? `/entreno/resumen?id=${saved.id}&nuevo=1` : "/");
  };
  const discard = () => {
    leaving.current = true;
    discardWorkout();
    router.replace("/");
  };
  const closeFinish = () => {
    setFinishing(false);
    setDiscarding(false);
  };

  return (
    <Screen className="!gap-3 !px-4">
      <header className="flex items-center gap-3">
        <button type="button" aria-label="Volver" onClick={back} className={`${roundButton} bg-card`}>
          <Icon name="back" strokeWidth={2.2} />
        </button>
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-lg font-extrabold">{session.routineName}</h1>
          <p className="text-xs text-fg-muted">
            <Elapsed since={session.startedAt} /> · {session.exercises.length ? index + 1 : 0} de {session.exercises.length}
          </p>
        </div>
        <button type="button" onClick={() => setFinishing(true)} className="h-10 cursor-pointer rounded-full bg-fg px-4.5 text-[15px] font-semibold text-ink">
          Terminar
        </button>
      </header>

      <nav aria-label="Ejercicios del entreno" className="flex gap-1.5">
        {session.exercises.map((e, i) => (
          <button
            key={e.id}
            type="button"
            aria-label={`Ejercicio ${i + 1}: ${get(e.exercise).name}`}
            aria-current={i === index ? "step" : undefined}
            onClick={() => goToExercise(i)}
            className="flex h-6 flex-1 cursor-pointer items-center"
          >
            <span className={`h-1 w-full rounded ${i === index ? "bg-accent" : e.sets.every((s) => s.completed) ? "bg-fg" : "bg-track"}`} />
          </button>
        ))}
      </nav>

      {item && exercise ? (
        <section className={`${card} flex flex-none flex-col gap-3 px-2.5 py-3.5`}>
          <div className="flex items-start gap-3 px-2">
            <PreviewThumb exercise={exercise} className="size-16" />
            <button type="button" onClick={() => setOptions(index)} className="min-w-0 flex-1 cursor-pointer text-left">
              <span className="block text-[22px] leading-[1.2] font-extrabold first-letter:uppercase">{exercise.name}</span>
              <span className="mt-1 block text-xs text-fg-muted">
                {GROUP_LABEL[exercise.group]}
                {exercise.secondary[0] ? ` · ${muscleLabel(exercise.secondary[0])}` : ""} · {equipmentText(exercise)} · <u>Opciones</u>
              </span>
            </button>
            {estimate !== null && (
              <span className="flex-none rounded-full bg-surface px-3 py-1.5 text-xs font-bold">
                RM {formatNumber(Math.round(displayWeight(estimate, units)))}
              </span>
            )}
          </div>
          {data.notes[item.exercise] && <p className="px-2 text-xs whitespace-pre-line text-fg-soft">{data.notes[item.exercise]}</p>}
          <SetTable key={item.id} item={item} tracking={exercise.tracking} units={units} previous={previous} />
        </section>
      ) : (
        <p className="px-1 text-sm text-fg-muted">Quitaste todos los ejercicios. Toca Terminar para descartar el entreno.</p>
      )}

      {rest && <RestCard rest={rest} />}

      {allDone && (
        <button type="button" onClick={() => (last ? setFinishing(true) : goToExercise(index + 1))} className={`${buttonStyles.primary} cursor-pointer`}>
          {last ? "Terminar entreno" : "Siguiente ejercicio"}
        </button>
      )}

      {upcoming.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-[13px] font-medium text-fg-muted">Siguiente</h2>
          <ul className={`${card} divide-y divide-line px-4`}>
            {upcoming.map((e, i) => (
              <li key={e.id}>
                <button type="button" onClick={() => setOptions(index + 1 + i)} className="flex min-h-14 w-full cursor-pointer items-center gap-3 py-2 text-left">
                  <ExerciseThumb exercise={get(e.exercise)} className="size-10" />
                  <span className="min-w-0 flex-1 truncate text-[15px] font-semibold first-letter:uppercase">{get(e.exercise).name}</span>
                  <span className="text-xs text-fg-muted">{e.sets.length} × {e.sets[0]?.reps ?? "—"}</span>
                  <Icon name="chevron" size={16} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {options !== null && session.exercises[options] && (
        <ExerciseOptions
          key={session.exercises[options].id}
          item={session.exercises[options]}
          index={options}
          current={index}
          subtitle={`${options === index ? "Actual" : options === index + 1 ? "Siguiente" : "Después"} · ${session.exercises[options].sets.length} series`}
          onClose={() => setOptions(null)}
        />
      )}

      <Sheet
        open={finishing}
        onClose={closeFinish}
        title="¿Terminar el entreno?"
        description={done ? `Llevas ${done} de ${planned} series.` : "No has marcado ninguna serie, así que no hay nada que guardar."}
      >
        {done > 0 && <button type="button" onClick={finish} className={`${buttonStyles.primary} cursor-pointer`}>Terminar y guardar</button>}
        <button type="button" onClick={closeFinish} className={`${buttonStyles.ghost} cursor-pointer bg-surface !text-fg`}>Seguir entrenando</button>
        <button
          type="button"
          onClick={() => (discarding || !done ? discard() : setDiscarding(true))}
          className={`${buttonStyles.ghost} cursor-pointer !text-danger`}
        >
          {discarding ? "Toca otra vez para descartar" : "Descartar entreno"}
        </button>
      </Sheet>
    </Screen>
  );
}
