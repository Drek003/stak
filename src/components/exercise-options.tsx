"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Notes, Technique } from "@/components/exercise-info";
import { ExerciseFilters, ExerciseRows, exerciseSubtitle, type Filters } from "@/components/exercise-list";
import { Icon } from "@/components/ui/icon";
import { LinkRow, roundButton, Rows } from "@/components/ui/kit";
import { buttonStyles } from "@/components/ui/screen";
import { Sheet } from "@/components/ui/sheet";
import { useExercises, type Exercise } from "@/lib/catalog";
import { searchExercises } from "@/lib/catalog/search";
import type { SessionExercise } from "@/lib/data/types";
import { goToExercise, removeExercise, swapExercise } from "@/lib/data/workout";

/** Opciones de un ejercicio durante el entreno (RF-M5-09), sin salir de la pantalla. */
export function ExerciseOptions({ item, index, current, subtitle, onClose }: {
  item: SessionExercise;
  index: number;
  current: number;
  subtitle: string;
  onClose: () => void;
}) {
  const { get, list } = useExercises();
  const exercise = get(item.exercise);
  const [view, setView] = useState<"menu" | "swap" | "notes">("menu");
  const [filters, setFilters] = useState<Filters>({ query: "", group: "all" });
  const found = useMemo(
    () => searchExercises(list, filters.query, filters.group === "all" ? null : filters.group),
    [list, filters],
  );
  const alternatives = exercise.alternatives.map(get).filter((e) => !e.archived);
  const header = useRef<HTMLDivElement>(null);
  // Cada vista empieza arriba, aunque la anterior estuviera desplazada.
  useEffect(() => {
    // Con llaves: en navegadores nuevos scrollTo devuelve una promesa y React la tomaría por la limpieza.
    header.current?.parentElement?.scrollTo(0, 0);
  }, [view]);

  const swap = (next: Exercise) => {
    swapExercise(item.id, next.key, next.tracking);
    onClose();
  };

  return (
    <Sheet open full onClose={onClose} title={`Opciones de ${exercise.name}`}>
      <div ref={header} className="flex items-start gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-xs text-fg-muted">{subtitle} · {exerciseSubtitle(exercise)}</p>
          <div aria-hidden className="mt-1 text-[26px] leading-[1.15] font-extrabold first-letter:uppercase">{exercise.name}</div>
        </div>
        <button type="button" aria-label="Cerrar" onClick={onClose} className={`${roundButton} bg-card`}>
          <Icon name="close" />
        </button>
      </div>

      {view === "menu" && (
        <>
          <Technique exercise={exercise} />
          <Rows>
            <li>
              <Link href={`/ejercicios/detalle?id=${item.exercise}`} className="flex min-h-13 items-center gap-2">
                <span className="flex-1 text-[15px]">Historial y récords</span>
                <Icon name="chevron" size={16} />
              </Link>
            </li>
            <LinkRow label="Cambiar por otro ejercicio" onClick={() => setView("swap")} />
            <LinkRow label="Notas" onClick={() => setView("notes")} />
          </Rows>
          {index !== current && (
            <button
              type="button"
              onClick={() => {
                goToExercise(index);
                onClose();
              }}
              className={`${buttonStyles.ghost} cursor-pointer bg-surface !text-fg`}
            >
              Hacer ahora
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              removeExercise(item.id);
              onClose();
            }}
            className={`${buttonStyles.ghost} cursor-pointer !text-danger`}
          >
            Quitar del entreno
          </button>
        </>
      )}

      {view === "notes" && <Notes exercise={item.exercise} autoFocus />}

      {view === "swap" && (
        <>
          {alternatives.length > 0 && (
            <>
              <h3 className="px-1 text-xs font-medium text-fg-muted">Alternativas con el mismo músculo</h3>
              <ExerciseRows list={alternatives} onPick={swap} />
              <h3 className="px-1 text-xs font-medium text-fg-muted">O elige cualquier otro</h3>
            </>
          )}
          <ExerciseFilters value={filters} onChange={setFilters} />
          <ExerciseRows list={found} onPick={swap} />
        </>
      )}

      <button type="button" onClick={view === "menu" ? onClose : () => setView("menu")} className={`${buttonStyles.primary} mt-auto cursor-pointer`}>
        {view === "menu" ? "Listo" : "Volver"}
      </button>
    </Sheet>
  );
}
