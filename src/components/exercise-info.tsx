"use client";

import { useEffect, useState } from "react";
import { card } from "@/components/ui/kit";
import { loadSteps, type Exercise } from "@/lib/catalog";
import { saveNote } from "@/lib/data/actions";
import { gifUrl, MEDIA_ATTRIBUTION, MEDIA_ENABLED, MEDIA_SIZE, thumbUrl } from "@/lib/media";
import { useData } from "@/lib/data/store";

/** GIF de demostración (180×180, © Gym visual). Con «reducir movimiento» se muestra la imagen fija. */
export function ExerciseGif({ exercise }: { exercise: Exercise }) {
  const [failed, setFailed] = useState(false);
  if (!MEDIA_ENABLED || exercise.custom || failed) return null;
  return (
    <figure className="flex flex-none flex-col items-center gap-1.5">
      <picture className="overflow-hidden rounded-3xl bg-white">
        <source media="(prefers-reduced-motion: reduce)" srcSet={thumbUrl(exercise.key)} />
        <img src={gifUrl(exercise.key)} alt={`Demostración: ${exercise.name}`} width={MEDIA_SIZE} height={MEDIA_SIZE} decoding="async" onError={() => setFailed(true)} className="block" />
      </picture>
      <figcaption className="text-[11px] text-fg-dim">{MEDIA_ATTRIBUTION}</figcaption>
    </figure>
  );
}

/** Pasos de la técnica en español, del dataset. */
export function Technique({ exercise }: { exercise: Exercise }) {
  const [steps, setSteps] = useState<string[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (exercise.custom) return;
    setSteps(null);
    setFailed(false);
    loadSteps().then((all) => setSteps(all[exercise.key] ?? [])).catch(() => setFailed(true));
  }, [exercise.key, exercise.custom]);

  if (exercise.custom) return null;
  return (
    <section className={`${card} flex-none px-4.5 py-4`}>
      <h2 className="text-sm font-bold">Técnica</h2>
      {failed && <p className="mt-2 text-sm text-fg-muted">No se pudo cargar la técnica sin conexión.</p>}
      {!failed && !steps && <p className="mt-2 text-sm text-fg-muted">Cargando…</p>}
      <ol className="mt-3 flex flex-col gap-3">
        {steps?.map((step, i) => (
          <li key={i} className="flex gap-3 text-sm leading-[1.45] text-fg-soft">
            <span className="flex size-6 flex-none items-center justify-center rounded-full bg-surface text-xs font-bold">{i + 1}</span>
            {step}
          </li>
        ))}
      </ol>
    </section>
  );
}

/** Notas personales (RF-M3-08); se guardan al salir del campo. */
export function Notes({ exercise, autoFocus }: { exercise: string; autoFocus?: boolean }) {
  const stored = useData().notes[exercise] ?? "";
  const [note, setNote] = useState(stored);
  useEffect(() => setNote(stored), [exercise, stored]);

  return (
    <label className={`${card} flex flex-none flex-col gap-2 px-4.5 py-4`}>
      <span className="text-sm font-bold">Mis notas</span>
      <textarea
        value={note}
        rows={3}
        maxLength={1000}
        autoFocus={autoFocus}
        onChange={(e) => setNote(e.target.value)}
        onBlur={() => saveNote(exercise, note)}
        placeholder="Agarre, ángulo del banco, señales..."
        className="rounded-2xl bg-surface px-3.5 py-2.5 text-base outline-none placeholder:text-fg-dim focus:outline-2 focus:outline-accent"
      />
    </label>
  );
}
