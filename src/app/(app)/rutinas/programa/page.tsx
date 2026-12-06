"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ExerciseThumb } from "@/components/exercise-list";
import { card, Chips, FormHeader, useBack } from "@/components/ui/kit";
import { ProgramWeek } from "@/components/ui/program-week";
import { buttonStyles, Screen } from "@/components/ui/screen";
import { ConfirmSheet } from "@/components/ui/sheet";
import { withParams } from "@/components/with-params";
import { useExercises } from "@/lib/catalog";
import { activateProgram, deactivateProgram, deleteProgram, saveProgram } from "@/lib/data/actions";
import { newId } from "@/lib/data/id";
import { customWeek, routinesOfProgram } from "@/lib/data/selectors";
import { useData } from "@/lib/data/store";
import type { CustomProgram } from "@/lib/data/types";
import { WEEKDAY_LETTER } from "@/lib/domain/format";

const WEEKS = [4, 6, 8, 10, 12, 16];
const NAME_MAX = 40;

function ProgramEditor() {
  const id = useSearchParams().get("id");
  const data = useData();
  const router = useRouter();
  const back = useBack("/rutinas?tab=programas");
  const { get } = useExercises();
  const original = data.programs.find((p) => p.id === id && !p.archivedAt);

  const [draft, setDraft] = useState<CustomProgram>(
    () => original ?? { id: newId(), name: "", weeks: 8, createdAt: new Date().toISOString(), archivedAt: null },
  );
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState<"activate" | "deactivate" | "delete" | null>(null);

  const routines = original ? routinesOfProgram(data, original.id) : [];
  const active = Boolean(original && data.program?.programId === original.id);
  const weeks = WEEKS.includes(draft.weeks) ? WEEKS : [...WEEKS, draft.weeks].sort((a, b) => a - b);

  /** Guarda nombre y duración; false si falta el nombre. */
  const commit = () => {
    const name = draft.name.trim();
    if (!name) {
      setError("Ponle un nombre al programa.");
      return false;
    }
    saveProgram({ ...draft, name });
    return true;
  };
  const save = () => {
    if (!commit()) return;
    // Un programa nuevo se completa en seguida con sus rutinas.
    if (original) back();
    else router.replace(`/rutinas/programa?id=${draft.id}`);
  };
  const go = (href: string) => {
    if (commit()) router.push(href);
  };

  return (
    <Screen className="!gap-3 !px-4 !pb-12">
      <FormHeader title={original ? "Editar programa" : "Nuevo programa"} onCancel={back} onSave={save} />
      {error && <p role="alert" className="text-center text-[13px] text-danger">{error}</p>}

      <section className={`${card} flex-none px-4.5 py-4`}>
        <label className="block">
          <span className="text-xs font-medium text-fg-muted">Nombre</span>
          <input
            value={draft.name}
            maxLength={NAME_MAX}
            onChange={(e) => {
              setDraft({ ...draft, name: e.target.value });
              setError(null);
            }}
            placeholder="Ej. Mi bloque de fuerza"
            className="mt-1 w-full bg-transparent text-[28px] font-extrabold outline-none placeholder:text-dash focus-visible:underline"
          />
        </label>
        <div className="mt-4">
          <span className="text-xs font-medium text-fg-muted">Duración</span>
          <div className="mt-1.5">
            <Chips label="Duración en semanas" value={draft.weeks} onChange={(w) => setDraft({ ...draft, weeks: w })} options={weeks.map((w) => ({ value: w, label: `${w} semanas` }))} />
          </div>
        </div>
      </section>

      {!original ? (
        <p className="px-2 text-center text-[13px] leading-[1.45] text-fg-muted">
          Ponle nombre y duración, y guárdalo. Después agregas las rutinas, cada una con sus días de la semana.
        </p>
      ) : (
        <>
          <div className="flex items-baseline justify-between px-1">
            <h2 className="text-lg font-bold">Rutinas</h2>
            <span className="text-xs text-fg-muted">{routines.length} {routines.length === 1 ? "rutina" : "rutinas"}</span>
          </div>
          {routines.length > 0 && <ProgramWeek week={customWeek(routines)} />}

          <ul className="flex flex-col gap-2.5">
            {routines.map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => go(`/rutinas/editar?id=${r.id}`)} className={`${card} block w-full cursor-pointer px-4.5 py-4 text-left`}>
                  <span className="block truncate text-lg font-bold">{r.name}</span>
                  <span className="mt-1 block text-[13px] text-fg-muted">
                    {r.weekdays.length ? r.weekdays.map((d) => WEEKDAY_LETTER[d - 1]).join(" · ") : "Sin días asignados"} · {r.exercises.length} {r.exercises.length === 1 ? "ejercicio" : "ejercicios"}
                  </span>
                  <span className="mt-2 flex gap-1.5">
                    {r.exercises.slice(0, 6).map((e) => <ExerciseThumb key={e.id} exercise={get(e.exercise)} className="size-9" />)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => go(`/rutinas/editar?programa=${draft.id}`)} className="h-14 flex-none cursor-pointer rounded-3xl border-[1.5px] border-dashed border-dash text-[15px] font-semibold text-fg-soft">
            + Agregar rutina
          </button>
          <p className="px-2 text-center text-xs text-fg-dim">Las rutinas sueltas que ya tienes también se pueden mover aquí desde su pantalla de edición.</p>

          {active ? (
            <button type="button" onClick={() => setConfirm("deactivate")} className={`${buttonStyles.ghost} cursor-pointer bg-surface !text-fg`}>Desactivar programa</button>
          ) : (
            <button type="button" disabled={routines.length === 0} onClick={() => setConfirm("activate")} className={`${buttonStyles.primary} cursor-pointer`}>
              {routines.length ? "Activar programa" : "Agrega una rutina para activarlo"}
            </button>
          )}
          <button type="button" onClick={() => setConfirm("delete")} className={`${buttonStyles.ghost} cursor-pointer !text-danger`}>Eliminar programa</button>
        </>
      )}

      <ConfirmSheet
        open={confirm === "activate"}
        onClose={() => setConfirm(null)}
        title={`¿Activar ${draft.name}?`}
        description="Sustituye al programa actual. Tus rutinas propias y tu historial se conservan."
        confirm="Activar programa"
        onConfirm={() => {
          if (commit()) {
            activateProgram(draft.id);
            router.replace("/rutinas");
          }
          setConfirm(null);
        }}
      />
      <ConfirmSheet
        open={confirm === "deactivate"}
        onClose={() => setConfirm(null)}
        title={`¿Desactivar ${draft.name}?`}
        description="Dejas de seguirlo, sin elegir otro. Sus rutinas se quedan guardadas aquí y tu historial no cambia."
        confirm="Desactivar programa"
        onConfirm={() => {
          deactivateProgram();
          setConfirm(null);
        }}
      />
      <ConfirmSheet
        open={confirm === "delete"}
        onClose={() => setConfirm(null)}
        title="¿Eliminar programa?"
        description="Se eliminan el programa y sus rutinas. Los entrenos que ya hiciste se conservan en tu historial."
        confirm="Eliminar programa"
        onConfirm={() => {
          deleteProgram(draft.id);
          router.replace("/rutinas?tab=programas");
        }}
      />
    </Screen>
  );
}

export default withParams(ProgramEditor);
