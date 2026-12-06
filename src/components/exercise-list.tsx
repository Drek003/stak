"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { card, Chips } from "@/components/ui/kit";
import type { MuscleGroup } from "@/lib/data/types";
import type { Exercise } from "@/lib/catalog";
import { EQUIPMENT_LABEL, GROUP_LABEL, GROUPS } from "@/lib/catalog/labels";

export const equipmentText = (e: Exercise) => (e.detail === "ez" ? "Barra Z" : EQUIPMENT_LABEL[e.equipment]);
export const exerciseSubtitle = (e: Exercise) => `${GROUP_LABEL[e.group]} · ${equipmentText(e)}`;

export const initials = (name: string) =>
  name.split(/\s+/).filter((w) => w.length > 2).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || name.slice(0, 2).toUpperCase();

export interface Filters {
  query: string;
  group: MuscleGroup | "all";
}

export function ExerciseFilters({ value, onChange }: { value: Filters; onChange: (value: Filters) => void }) {
  return (
    <>
      <label className="flex h-12 flex-none items-center gap-2.5 rounded-full bg-card px-4 text-fg-dim focus-within:outline-2 focus-within:outline-accent">
        <Icon name="search" size={18} />
        <span className="sr-only">Buscar ejercicio</span>
        <input
          type="search"
          value={value.query}
          onChange={(e) => onChange({ ...value, query: e.target.value })}
          placeholder="Buscar ejercicio"
          className="h-full w-full bg-transparent text-base text-fg outline-none placeholder:text-fg-dim"
        />
      </label>
      <Chips
        label="Grupo muscular"
        value={value.group}
        onChange={(group) => onChange({ ...value, group })}
        options={[{ value: "all", label: "Todos" }, ...GROUPS.map((g) => ({ value: g, label: GROUP_LABEL[g] }))]}
      />
    </>
  );
}

const PAGE = 60;

/** Lista de ejercicios que se completa al desplazarse (el catálogo tiene más de 1300). */
export function ExerciseRows({ list, href, onPick, selected }: {
  list: Exercise[];
  href?: (e: Exercise) => string;
  onPick?: (e: Exercise) => void;
  /** Si se indica, cada fila es una casilla. */
  selected?: Set<string>;
}) {
  const [limit, setLimit] = useState(PAGE);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => setLimit(PAGE), [list.length]);
  useEffect(() => {
    if (!end.current) return;
    const observer = new IntersectionObserver(([entry]) => entry.isIntersecting && setLimit((n) => n + PAGE), { rootMargin: "600px" });
    observer.observe(end.current);
    return () => observer.disconnect();
  }, [list, limit]);

  return (
    <>
      <ul className={`${card} flex-none divide-y divide-line px-3.5`}>
        {list.slice(0, limit).map((e) => {
          const checked = selected?.has(e.key);
          const content = (
            <>
              <span aria-hidden className="flex size-10 flex-none items-center justify-center rounded-xl bg-surface text-[13px] font-bold text-fg-soft">{initials(e.name)}</span>
              <span className="min-w-0 flex-1 text-left">
                <span className="block truncate text-[15px] font-semibold first-letter:uppercase">{e.name}</span>
                <span className="block truncate text-xs text-fg-muted">{exerciseSubtitle(e)}{e.custom ? " · Propio" : ""}</span>
              </span>
              {selected ? (
                <span aria-hidden className={`flex size-6 flex-none items-center justify-center rounded-lg ${checked ? "bg-fg text-ink" : "border-2 border-dash"}`}>
                  {checked && <Icon name="check" size={15} strokeWidth={3} />}
                </span>
              ) : (
                <Icon name="chevron" size={16} />
              )}
            </>
          );
          const row = "flex min-h-16 w-full cursor-pointer items-center gap-3";
          return (
            <li key={e.key}>
              {href ? (
                <Link href={href(e)} className={row}>{content}</Link>
              ) : (
                <button type="button" role={selected ? "checkbox" : undefined} aria-checked={selected ? checked : undefined} onClick={() => onPick?.(e)} className={row}>
                  {content}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      {limit < list.length && <div ref={end} className="h-4 flex-none" />}
    </>
  );
}
