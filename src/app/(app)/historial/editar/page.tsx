"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { NumberField } from "@/components/number-field";
import { Icon } from "@/components/ui/icon";
import { card, FormHeader, useBack } from "@/components/ui/kit";
import { buttonStyles, Screen } from "@/components/ui/screen";
import { ConfirmSheet } from "@/components/ui/sheet";
import { withParams } from "@/components/with-params";
import { useExercises } from "@/lib/catalog";
import { deleteSession, saveSession } from "@/lib/data/actions";
import { useData } from "@/lib/data/store";
import type { Session, SessionExercise, Tracking, WorkSet } from "@/lib/data/types";
import { routineMinutes } from "@/lib/domain/rules";
import { durationSec } from "@/lib/domain/stats";
import type { LocalDate, Units } from "@/lib/domain/types";
import { displayDistance, displayWeight, distanceUnit, toKg, toMeters, weightUnit } from "@/lib/domain/units";
import { emptySet, MAX_SETS, startSession } from "@/lib/domain/workout";
import { useToday } from "@/lib/hooks";

/** Mediodía del dispositivo en esa fecha: evita que el día cambie con la zona horaria. */
const noon = (date: LocalDate) => new Date(`${date}T12:00:00`).toISOString();

function ExerciseEditor({ item, name, tracking, units, onChange }: {
  item: SessionExercise;
  name: string;
  tracking: Tracking;
  units: Units;
  onChange: (sets: WorkSet[]) => void;
}) {
  const patch = (id: string, changes: Partial<WorkSet>) => onChange(item.sets.map((s) => (s.id === id ? { ...s, ...changes } : s)));
  const unit = (text: string) => <span aria-hidden className="text-[11px] text-fg-dim">{text}</span>;

  return (
    <li className={`${card} px-3.5 py-3`}>
      <h2 className="text-[15px] font-semibold first-letter:uppercase">{name}</h2>
      <ol className="mt-2 flex flex-col gap-1.5">
        {item.sets.map((set, i) => {
          const n = i + 1;
          return (
            <li key={set.id} className="flex items-center gap-2">
              <span className="w-5 flex-none text-center text-sm font-bold">{n}</span>
              {tracking === "weight_reps" && (
                <>
                  <NumberField label={`${name}: peso de la serie ${n}`} max={2000} value={set.weightKg === null ? null : displayWeight(set.weightKg, units)} onChange={(v) => patch(set.id, { weightKg: v === null ? null : toKg(v, units) })} />
                  {unit(weightUnit(units))}
                </>
              )}
              {(tracking === "weight_reps" || tracking === "reps") && (
                <>
                  <NumberField label={`${name}: repeticiones de la serie ${n}`} integer max={999} value={set.reps} onChange={(reps) => patch(set.id, { reps })} />
                  {unit("reps")}
                </>
              )}
              {tracking === "distance" && (
                <>
                  <NumberField label={`${name}: distancia de la serie ${n}`} max={1000} value={set.distanceM === null ? null : displayDistance(set.distanceM, units)} onChange={(v) => patch(set.id, { distanceM: v === null ? null : toMeters(v, units) })} />
                  {unit(distanceUnit(units))}
                </>
              )}
              {(tracking === "time" || tracking === "distance") && (
                <>
                  <NumberField label={`${name}: tiempo de la serie ${n}`} time max={86400} value={set.durationSec} onChange={(durationSec) => patch(set.id, { durationSec })} />
                  {unit("min")}
                </>
              )}
              <button type="button" aria-label={`Quitar la serie ${n} de ${name}`} onClick={() => onChange(item.sets.filter((s) => s.id !== set.id))} className="flex size-11 flex-none cursor-pointer items-center justify-center text-fg-dim">
                <Icon name="close" size={16} />
              </button>
            </li>
          );
        })}
      </ol>
      <button
        type="button"
        disabled={item.sets.length >= MAX_SETS}
        onClick={() => onChange([...item.sets, { ...(item.sets.at(-1) ?? emptySet()), id: emptySet().id, completed: true }])}
        className="mt-2 h-10 w-full cursor-pointer rounded-2xl border-[1.5px] border-dashed border-dash text-[13px] font-semibold text-fg-soft disabled:opacity-40"
      >
        + Agregar serie
      </button>
    </li>
  );
}

function SessionEditor() {
  const router = useRouter();
  const params = useSearchParams();
  const data = useData();
  const today = useToday();
  const back = useBack("/historial");
  const { get, loading } = useExercises();
  const original = data.sessions.find((s) => s.id === params.get("id"));
  const routine = data.routines.find((r) => r.id === params.get("rutina"));
  const date = params.get("fecha") ?? today;

  const [draft, setDraft] = useState<Session | null>(() => {
    if (original) return original;
    if (!routine) return null;
    const startedAt = noon(date);
    const session = startSession({ routine, history: data.sessions, trackingOf: () => "weight_reps", now: startedAt, localDate: date });
    // Se registra lo hecho: las series llegan marcadas y se quitan las que sobren.
    return { ...session, exercises: session.exercises.map((e) => ({ ...e, sets: e.sets.map((s) => ({ ...s, completed: true })) })) };
  });
  const [minutes, setMinutes] = useState<number | null>(() =>
    original ? Math.round(durationSec(original) / 60) : routine ? routineMinutes(routine.exercises) : 60,
  );
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  if (loading) return null;
  if (!draft) {
    return (
      <Screen className="justify-center">
        <p className="text-center text-fg-muted">No se encontró el entreno.</p>
        <button type="button" onClick={back} className={`${buttonStyles.primary} cursor-pointer`}>Volver</button>
      </Screen>
    );
  }

  const save = () => {
    if (!minutes) return setError("Indica cuánto duró.");
    if (draft.localDate > today) return setError("La fecha no puede ser futura.");
    const exercises = draft.exercises
      .map((e) => {
        const tracking = get(e.exercise).tracking;
        const done = (s: WorkSet) => (tracking === "time" ? s.durationSec : tracking === "distance" ? s.distanceM : s.reps);
        return { ...e, sets: e.sets.filter((s) => done(s)).map((s) => ({ ...s, completed: true })) };
      })
      .filter((e) => e.sets.length > 0);
    if (!exercises.length) return setError("Deja al menos una serie con sus datos.");
    const endedAt = new Date(Date.parse(draft.startedAt) + minutes * 60_000).toISOString();
    saveSession({ ...draft, exercises, endedAt });
    if (original) back();
    else router.replace("/historial");
  };

  const move = (next: LocalDate) => {
    if (!next) return;
    // Cambia el día conservando la hora.
    const time = new Date(draft.startedAt);
    const moved = new Date(`${next}T00:00:00`);
    moved.setHours(time.getHours(), time.getMinutes(), time.getSeconds(), 0);
    setDraft({ ...draft, localDate: next, startedAt: moved.toISOString() });
    setError(null);
  };

  return (
    <Screen className="!gap-3 !px-4">
      <FormHeader title={original ? "Editar entreno" : "Registrar entreno"} onCancel={back} onSave={save} />
      {error && <p role="alert" className="text-center text-[13px] text-danger">{error}</p>}
      <section className={`${card} flex flex-none flex-col gap-3 px-4.5 py-4`}>
        <h1 className="text-[22px] font-extrabold">{draft.routineName}</h1>
        <label className="flex items-center gap-3 text-sm">
          <span className="flex-1 text-fg-muted">Fecha</span>
          <input type="date" value={draft.localDate} max={today} onChange={(e) => move(e.target.value)} className="h-11 rounded-xl bg-surface px-3 text-base" />
        </label>
        <label className="flex items-center gap-3 text-sm">
          <span className="flex-1 text-fg-muted">Duración (minutos)</span>
          <span className="w-24">
            <NumberField label="Duración en minutos" integer max={600} value={minutes} onChange={setMinutes} />
          </span>
        </label>
      </section>

      <ul className="flex flex-col gap-2.5">
        {draft.exercises.map((item) => (
          <ExerciseEditor
            key={item.id}
            item={item}
            name={get(item.exercise).name}
            tracking={get(item.exercise).tracking}
            units={data.settings.units}
            onChange={(sets) => {
              setError(null);
              setDraft({ ...draft, exercises: draft.exercises.map((e) => (e.id === item.id ? { ...e, sets } : e)) });
            }}
          />
        ))}
      </ul>

      {original && (
        <button type="button" onClick={() => setDeleting(true)} className={`${buttonStyles.ghost} cursor-pointer !text-danger`}>Eliminar entreno</button>
      )}
      <ConfirmSheet
        open={deleting}
        onClose={() => setDeleting(false)}
        title="¿Eliminar este entreno?"
        description="Se borra del historial y de las estadísticas. No se puede deshacer."
        confirm="Eliminar entreno"
        onConfirm={() => {
          deleteSession(draft.id);
          router.replace("/historial");
        }}
      />
    </Screen>
  );
}

export default withParams(SessionEditor);
