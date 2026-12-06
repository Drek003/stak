"use client";

import {
  closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent,
} from "@dnd-kit/core";
import { arrayMove, SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { PreviewThumb } from "@/components/exercise-preview";
import { ExerciseFilters, ExerciseRows, exerciseSubtitle, isFiltering, noFilters, type Filters } from "@/components/exercise-list";
import { Icon } from "@/components/ui/icon";
import { card, Chips, FormHeader, roundButton, useBack } from "@/components/ui/kit";
import { buttonStyles, Screen } from "@/components/ui/screen";
import { ConfirmSheet, Sheet } from "@/components/ui/sheet";
import { withParams } from "@/components/with-params";
import { useExercises, type Exercise } from "@/lib/catalog";
import { searchExercises } from "@/lib/catalog/search";
import { deleteRoutine, saveRoutine } from "@/lib/data/actions";
import { newId } from "@/lib/data/id";
import { customPrograms } from "@/lib/data/selectors";
import { useData } from "@/lib/data/store";
import type { Routine, RoutineExercise } from "@/lib/data/types";
import { clock, WEEKDAY_LETTER } from "@/lib/domain/format";
import { isCatalogProgram } from "@/lib/domain/programs";
import { routineMinutes } from "@/lib/domain/rules";
import { defaultPrescription, suggestedExercises } from "@/lib/domain/templates";
import { MAX_SETS } from "@/lib/domain/workout";

const REP_RANGES: [number, number][] = [[3, 5], [3, 6], [5, 5], [4, 6], [6, 8], [6, 10], [8, 10], [8, 12], [10, 12], [10, 15], [12, 15], [15, 20]];
const RESTS = [45, 60, 75, 90, 120, 150, 180];
const DAY_NAMES = ["lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];
const repsText = (min: number, max: number) => (min === max ? String(min) : `${min}–${max}`);

function Row({ item, exercise, onChange, onRemove, onPick }: {
  item: RoutineExercise;
  exercise: Exercise;
  onChange: (changes: Partial<RoutineExercise>) => void;
  onRemove: () => void;
  onPick: (what: "reps" | "rest") => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const box = "flex h-13 flex-col items-center justify-center rounded-2xl bg-surface";
  const step = "flex h-full w-10 cursor-pointer items-center justify-center text-fg-soft disabled:opacity-30";

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={`${card} px-3.5 pt-3 pb-3.5 ${isDragging ? "relative z-10 !bg-selected shadow-xl" : ""}`}
    >
      <div className="flex items-center gap-2">
        <button type="button" aria-label={`Reordenar ${exercise.name}`} className="-ml-1.5 flex size-9 flex-none cursor-grab touch-none items-center justify-center text-fg-dim" {...attributes} {...listeners}>
          <Icon name="grip" size={18} strokeWidth={2.6} />
        </button>
        <PreviewThumb exercise={exercise} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[15px] font-semibold first-letter:uppercase">{exercise.name}</div>
          <div className="text-xs text-fg-muted">{exerciseSubtitle(exercise)}</div>
        </div>
        <button type="button" aria-label={`Quitar ${exercise.name}`} onClick={onRemove} className="-mr-1.5 flex size-11 flex-none cursor-pointer items-center justify-center text-fg-dim">
          <Icon name="close" size={18} />
        </button>
      </div>
      <div className="mt-1.5 grid grid-cols-[1.6fr_1fr_1fr] gap-2">
        <div className="flex h-13 items-center rounded-2xl bg-surface">
          <button type="button" aria-label="Una serie menos" disabled={item.sets <= 1} onClick={() => onChange({ sets: item.sets - 1 })} className={step}><Icon name="minus" size={16} /></button>
          <span className="flex flex-1 flex-col items-center"><b className="text-base">{item.sets}</b><span className="text-[10px] text-fg-dim">series</span></span>
          <button type="button" aria-label="Una serie más" disabled={item.sets >= MAX_SETS} onClick={() => onChange({ sets: item.sets + 1 })} className={step}><Icon name="plus" size={16} /></button>
        </div>
        <button type="button" onClick={() => onPick("reps")} className={`${box} cursor-pointer`}>
          <b className="text-base">{repsText(item.repsMin, item.repsMax)}</b><span className="text-[10px] text-fg-dim">reps</span>
        </button>
        <button type="button" onClick={() => onPick("rest")} className={`${box} cursor-pointer`}>
          <b className="text-base">{clock(item.restSec)}</b><span className="text-[10px] text-fg-dim">descanso</span>
        </button>
      </div>
    </li>
  );
}

function AddExercises({ routineName, exclude, onAdd, onClose }: {
  routineName: string; exclude: Set<string>; onAdd: (keys: string[]) => void; onClose: () => void;
}) {
  const { list, get } = useExercises();
  const [filters, setFilters] = useState<Filters>(noFilters);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const suggesting = !isFiltering(filters);

  const available = useMemo(() => list.filter((e) => !exclude.has(e.key)), [list, exclude]);
  const suggested = useMemo(
    () => suggestedExercises(routineName).map(get).filter((e) => !e.archived && !exclude.has(e.key)),
    [routineName, get, exclude],
  );
  const found = useMemo(
    () => searchExercises(available, filters.query, filters),
    [available, filters],
  );
  const toggle = (e: Exercise) =>
    setSelected((now) => {
      const next = new Set(now);
      if (!next.delete(e.key)) next.add(e.key);
      return next;
    });

  return (
    <Sheet open full onClose={onClose} title="Agregar ejercicios">
      <div className="flex items-center gap-3">
        <button type="button" aria-label="Cerrar" onClick={onClose} className={`${roundButton} bg-card`}><Icon name="close" /></button>
        <div aria-hidden className="text-[22px] font-extrabold">Agregar ejercicios</div>
      </div>
      <ExerciseFilters value={filters} list={available} onChange={setFilters} />
      {suggesting && suggested.length > 0 && (
        <>
          <h3 className="px-1 text-xs font-medium text-fg-muted">Sugeridos{routineName.trim() ? ` para ${routineName.trim()}` : ""}</h3>
          <ExerciseRows list={suggested} selected={selected} onPick={toggle} />
          <h3 className="px-1 text-xs font-medium text-fg-muted">Todos</h3>
        </>
      )}
      <ExerciseRows list={found} selected={selected} onPick={toggle} />
      <div className="sticky bottom-0 -mx-4 mt-auto bg-bg px-4 pt-2 pb-1">
        <button type="button" disabled={selected.size === 0} onClick={() => onAdd([...selected])} className={`${buttonStyles.primary} cursor-pointer`}>
          {selected.size ? `Agregar ${selected.size} ${selected.size === 1 ? "ejercicio" : "ejercicios"}` : "Selecciona ejercicios"}
        </button>
      </div>
    </Sheet>
  );
}

function RoutineEditor() {
  const params = useSearchParams();
  const id = params.get("id");
  const data = useData();
  const back = useBack("/rutinas");
  const { get } = useExercises();
  const original = data.routines.find((r) => r.id === id && !r.archivedAt);

  const [draft, setDraft] = useState<Routine>(
    () =>
      original ?? {
        id: newId(),
        name: "",
        // Con ?programa=<id> la rutina nace dentro de ese programa propio.
        programId: data.programs.some((p) => p.id === params.get("programa") && !p.archivedAt) ? params.get("programa") : null,
        weekdays: [],
        position: data.routines.length,
        createdAt: new Date().toISOString(),
        archivedAt: null,
        exercises: [],
      },
  );
  const [picker, setPicker] = useState<{ item: string; what: "reps" | "rest" } | null>(null);
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const programs = customPrograms(data);
  const excluded = useMemo(() => new Set(draft.exercises.map((e) => e.exercise)), [draft.exercises]);

  const update = (changes: Partial<Routine>) => {
    setDraft((d) => ({ ...d, ...changes }));
    setError(null);
  };
  const updateItem = (itemId: string, changes: Partial<RoutineExercise>) =>
    setDraft((d) => ({ ...d, exercises: d.exercises.map((e) => (e.id === itemId ? { ...e, ...changes } : e)) }));

  const onDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    setDraft((d) => {
      const index = (x: string | number) => d.exercises.findIndex((e) => e.id === x);
      return { ...d, exercises: arrayMove(d.exercises, index(active.id), index(over.id)) };
    });
  };

  const add = (keys: string[]) => {
    const { goal, level } = data.profile;
    update({
      exercises: [
        ...draft.exercises,
        ...keys.map((exercise) => ({ id: newId(), exercise, ...defaultPrescription(goal, level), restSec: data.settings.defaultRestSec })),
      ],
    });
    setAdding(false);
  };

  // CA-M4-02
  const save = () => {
    if (!draft.name.trim()) return setError("Ponle un nombre a la rutina.");
    if (!draft.exercises.length) return setError("Agrega al menos un ejercicio.");
    saveRoutine({ ...draft, name: draft.name.trim() });
    back();
  };

  const picked = picker && draft.exercises.find((e) => e.id === picker.item);
  const sets = draft.exercises.reduce((sum, e) => sum + e.sets, 0);

  return (
    <Screen className="!gap-3 !px-4">
      <FormHeader title={original ? "Editar rutina" : "Nueva rutina"} onCancel={back} onSave={save} />
      {error && <p role="alert" className="text-center text-[13px] text-danger">{error}</p>}

      <section className={`${card} flex-none px-4.5 py-4`}>
        <label className="block">
          <span className="text-xs font-medium text-fg-muted">Nombre</span>
          <input
            value={draft.name}
            maxLength={40}
            onChange={(e) => update({ name: e.target.value })}
            placeholder="Ej. Push"
            className="mt-1 w-full bg-transparent text-[28px] font-extrabold outline-none placeholder:text-dash focus-visible:underline"
          />
        </label>
        <div role="group" aria-label="Días de la semana" className="mt-3 grid grid-cols-7 gap-1.5">
          {WEEKDAY_LETTER.map((letter, i) => {
            const day = i + 1;
            const on = draft.weekdays.includes(day);
            return (
              <button
                key={day}
                type="button"
                aria-pressed={on}
                aria-label={DAY_NAMES[i]}
                onClick={() => update({ weekdays: on ? draft.weekdays.filter((d) => d !== day) : [...draft.weekdays, day].sort() })}
                className={`h-11 cursor-pointer rounded-xl text-[13px] font-bold ${on ? "bg-fg text-ink" : "bg-surface text-fg-muted"}`}
              >
                {letter}
              </button>
            );
          })}
        </div>
        {programs.length > 0 && !(draft.programId && isCatalogProgram(draft.programId)) && (
          <div className="mt-4">
            <span className="text-xs font-medium text-fg-muted">Programa</span>
            <div className="mt-1.5">
              <Chips
                label="Programa"
                value={draft.programId ?? ""}
                onChange={(programId) => update({ programId: programId || null })}
                options={[{ value: "", label: "Ninguno" }, ...programs.map((p) => ({ value: p.id, label: p.name }))]}
              />
            </div>
          </div>
        )}
      </section>

      <div className="flex items-baseline justify-between px-1">
        <h2 className="text-lg font-bold">Ejercicios</h2>
        <span className="text-xs text-fg-muted">
          {draft.exercises.length} {draft.exercises.length === 1 ? "ejercicio" : "ejercicios"} · {sets} series · ~{routineMinutes(draft.exercises)} min
        </span>
      </div>

      <DndContext id="rutina" sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={draft.exercises.map((e) => e.id)} strategy={verticalListSortingStrategy}>
          <ul className="flex flex-col gap-2.5">
            {draft.exercises.map((item) => (
              <Row
                key={item.id}
                item={item}
                exercise={get(item.exercise)}
                onChange={(changes) => updateItem(item.id, changes)}
                onRemove={() => update({ exercises: draft.exercises.filter((e) => e.id !== item.id) })}
                onPick={(what) => setPicker({ item: item.id, what })}
              />
            ))}
          </ul>
        </SortableContext>
      </DndContext>

      <button type="button" onClick={() => setAdding(true)} className="h-14 flex-none cursor-pointer rounded-3xl border-[1.5px] border-dashed border-dash text-[15px] font-semibold text-fg-soft">
        + Agregar ejercicios
      </button>
      {original && (
        <button type="button" onClick={() => setDeleting(true)} className={`${buttonStyles.ghost} cursor-pointer !text-danger`}>Eliminar rutina</button>
      )}

      {adding && <AddExercises routineName={draft.name} exclude={excluded} onAdd={add} onClose={() => setAdding(false)} />}

      <Sheet open={Boolean(picked)} onClose={() => setPicker(null)} title={picker?.what === "rest" ? "Descanso entre series" : "Rango de repeticiones"}>
        {picked && picker?.what === "reps" && (
          <Chips
            label="Repeticiones"
            value={`${picked.repsMin}-${picked.repsMax}`}
            onChange={(value) => {
              const [repsMin, repsMax] = value.split("-").map(Number);
              updateItem(picked.id, { repsMin, repsMax });
              setPicker(null);
            }}
            options={REP_RANGES.map(([a, b]) => ({ value: `${a}-${b}`, label: repsText(a, b) }))}
          />
        )}
        {picked && picker?.what === "rest" && (
          <Chips
            label="Descanso"
            value={picked.restSec}
            onChange={(restSec) => {
              updateItem(picked.id, { restSec });
              setPicker(null);
            }}
            options={RESTS.map((s) => ({ value: s, label: clock(s) }))}
          />
        )}
      </Sheet>

      <ConfirmSheet
        open={deleting}
        onClose={() => setDeleting(false)}
        title="¿Eliminar rutina?"
        description="Los entrenos que ya hiciste con ella se conservan en tu historial."
        confirm="Eliminar rutina"
        onConfirm={() => {
          deleteRoutine(draft.id);
          back();
        }}
      />
    </Screen>
  );
}

export default withParams(RoutineEditor);
