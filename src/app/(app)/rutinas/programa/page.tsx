"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ExerciseThumb } from "@/components/exercise-list";
import { Icon } from "@/components/ui/icon";
import { card, Chips, FormHeader, useBack } from "@/components/ui/kit";
import { ProgramWeek } from "@/components/ui/program-week";
import { buttonStyles, Screen } from "@/components/ui/screen";
import { ConfirmSheet, Sheet } from "@/components/ui/sheet";
import { withParams } from "@/components/with-params";
import { useExercises } from "@/lib/catalog";
import { activateProgram, addRoutinesToProgram, deactivateProgram, deleteProgram, saveProgram } from "@/lib/data/actions";
import { newId } from "@/lib/data/id";
import { customWeek, programOf, routinesOfProgram } from "@/lib/data/selectors";
import { useData } from "@/lib/data/store";
import type { CustomProgram, UserData } from "@/lib/data/types";
import { WEEKDAY_LETTER } from "@/lib/domain/format";

const WEEKS = [4, 6, 8, 10, 12, 16];
const NAME_MAX = 40;

/** Elegir rutinas que ya existen para meterlas en el programa. */
function PickRoutines({ data, programId, onClose }: { data: UserData; programId: string; onClose: () => void }) {
  const { get } = useExercises();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const available = data.routines.filter((r) => !r.archivedAt && r.programId !== programId);
  const own = available.filter((r) => !r.programId);
  const others = available.filter((r) => r.programId);
  const toggle = (id: string) =>
    setSelected((now) => {
      const next = new Set(now);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  const row = (r: UserData["routines"][number], note: string) => {
    const on = selected.has(r.id);
    return (
      <li key={r.id}>
        <button type="button" aria-pressed={on} onClick={() => toggle(r.id)} className={`${card} flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left ${on ? "!border-accent" : ""}`}>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[17px] font-bold">{r.name}</span>
            <span className="block text-xs text-fg-muted">
              {r.exercises.length} {r.exercises.length === 1 ? "ejercicio" : "ejercicios"} · {note}
            </span>
            <span className="mt-1.5 flex gap-1">
              {r.exercises.slice(0, 5).map((e) => <ExerciseThumb key={e.id} exercise={get(e.exercise)} className="size-8" />)}
            </span>
          </span>
          <span aria-hidden className={`flex size-7 flex-none items-center justify-center rounded-full ${on ? "bg-accent text-white" : "border-2 border-dash"}`}>
            {on && <Icon name="check" size={16} strokeWidth={3} />}
          </span>
        </button>
      </li>
    );
  };

  return (
    <Sheet open onClose={onClose} title="Agregar rutinas que ya tienes" description="Las sueltas se mueven al programa y dejan de verse en Mis rutinas mientras no esté activo. Las de otro programa se copian.">
      {own.length > 0 && (
        <>
          <h3 className="px-1 text-xs font-medium text-fg-muted">Mis rutinas</h3>
          <ul className="flex flex-col gap-2">{own.map((r) => row(r, "se mueve"))}</ul>
        </>
      )}
      {others.length > 0 && (
        <>
          <h3 className="px-1 text-xs font-medium text-fg-muted">De otros programas</h3>
          <ul className="flex flex-col gap-2">{others.map((r) => row(r, `de ${programOf(data, r.programId!)?.name ?? "otro programa"} · se copia`))}</ul>
        </>
      )}
      <button
        type="button"
        disabled={selected.size === 0}
        onClick={() => {
          addRoutinesToProgram(programId, [...selected]);
          onClose();
        }}
        className={`${buttonStyles.primary} sticky bottom-0 cursor-pointer`}
      >
        {selected.size ? `Agregar ${selected.size} ${selected.size === 1 ? "rutina" : "rutinas"}` : "Selecciona rutinas"}
      </button>
    </Sheet>
  );
}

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
  const [picking, setPicking] = useState(false);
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
          {data.routines.some((r) => !r.archivedAt && r.programId !== original.id) && (
            <button type="button" onClick={() => setPicking(true)} className={`${buttonStyles.ghost} cursor-pointer bg-surface !text-fg`}>
              Agregar rutinas que ya tengo
            </button>
          )}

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

      {picking && original && <PickRoutines data={data} programId={original.id} onClose={() => setPicking(false)} />}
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
