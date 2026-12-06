"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { GearPreview, MusclePreview } from "@/components/ui/previews";
import { card } from "@/components/ui/kit";
import { buttonStyles } from "@/components/ui/screen";
import { Sheet } from "@/components/ui/sheet";
import type { Exercise } from "@/lib/catalog";
import { GEAR_LABEL, GEARS, type Gear, GROUP_LABEL, MUSCLE_OPTIONS, MUSCLE_SECTIONS } from "@/lib/catalog/labels";
import { gearOf, searchExercises } from "@/lib/catalog/search";
import { MEDIA_ENABLED, thumbUrl } from "@/lib/media";

export const equipmentText = (e: Exercise) => GEAR_LABEL[gearOf(e)];
export const exerciseSubtitle = (e: Exercise) => `${GROUP_LABEL[e.group]} · ${equipmentText(e)}`;

export const initials = (name: string) =>
  name.split(/\s+/).map((w) => w.replace(/^[^\p{L}\p{N}]+/u, "")).filter((w) => w.length > 2).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || name.slice(0, 2).toUpperCase();

/** Miniatura del ejercicio si hay medios; si no (o si falla), sus iniciales. */
export function ExerciseThumb({ exercise, className = "size-10" }: { exercise: Exercise; className?: string }) {
  const [failed, setFailed] = useState(false);
  const photo = MEDIA_ENABLED && !exercise.custom && !failed;
  return (
    <span aria-hidden className={`flex ${className} flex-none items-center justify-center overflow-hidden rounded-xl ${photo ? "bg-white" : "bg-surface text-[13px] font-bold text-fg-soft"}`}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element -- imagen estática de 180 px, sin necesidad de optimizar
        <img src={thumbUrl(exercise.key)} alt="" width={180} height={180} loading="lazy" decoding="async" onError={() => setFailed(true)} className="size-full object-cover" />
      ) : (
        initials(exercise.name)
      )}
    </span>
  );
}

export interface Filters {
  query: string;
  /** `target` del dataset; vacío = todos los músculos. */
  muscles: string[];
  /** Equipo; vacío = todo el equipo. */
  gears: string[];
}
export const noFilters: Filters = { query: "", muscles: [], gears: [] };
export const isFiltering = (f: Filters) => Boolean(f.query.trim() || f.muscles.length || f.gears.length);

const MUSCLE_LABEL = new Map(MUSCLE_OPTIONS.map((m) => [m.value, m.label]));

function summary(values: string[], label: (value: string) => string, all: string, plural: string) {
  if (!values.length) return all;
  return values.length === 1 ? label(values[0]) : `${values.length} ${plural}`;
}

function toggled(values: string[], value: string) {
  return values.includes(value) ? values.filter((v) => v !== value) : [...values, value];
}

type Kind = "muscles" | "gears";

/** Hoja de selección múltiple con vista previa del número de resultados. */
function FilterSheet({ kind, filters, list, onApply, onClose }: {
  kind: Kind; filters: Filters; list: Exercise[]; onApply: (values: string[]) => void; onClose: () => void;
}) {
  const [draft, setDraft] = useState(filters[kind]);
  const count = useMemo(() => searchExercises(list, filters.query, { ...filters, [kind]: draft }).length, [list, filters, kind, draft]);
  const sections = kind === "muscles"
    ? MUSCLE_SECTIONS.map((s) => ({ title: s.title, items: s.items.map((m) => ({ value: m.value, label: m.label })) }))
    : [{ title: "", items: GEARS.map((g) => ({ value: g, label: GEAR_LABEL[g] })) }];
  // Se ocultan las opciones sin ningún ejercicio (por ejemplo, un equipo que el catálogo no usa).
  const available = useMemo(() => {
    const present = new Set(list.map((e) => (kind === "muscles" ? e.target : gearOf(e))));
    if (kind === "muscles") for (const e of list) if (!e.target) MUSCLE_OPTIONS.filter((m) => m.group === e.group).forEach((m) => present.add(m.value));
    return present;
  }, [list, kind]);

  return (
    <Sheet open onClose={onClose} title={kind === "muscles" ? "Grupo muscular" : "Equipamiento"}>
      <div className="flex flex-col gap-4">
        {sections.map((section) => {
          const items = section.items.filter((i) => available.has(i.value));
          return items.length === 0 ? null : (
            <section key={section.title || "all"} className="flex flex-col gap-2">
              {section.title && <h3 className="px-1 text-[13px] font-medium text-fg-muted">{section.title}</h3>}
              <ul className="grid grid-cols-2 gap-2">
                {items.map((item) => {
                  const on = draft.includes(item.value);
                  return (
                    <li key={item.value}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => setDraft((now) => toggled(now, item.value))}
                        className={`flex min-h-16 w-full cursor-pointer items-center gap-2.5 rounded-2xl border px-2.5 py-2 text-left text-[14px] leading-tight font-semibold ${on ? "border-fg bg-surface" : "border-line bg-card"} text-fg`}
                      >
                        {kind === "muscles" ? <MusclePreview muscle={item.value} /> : <GearPreview gear={item.value as Gear} />}
                        <span className="min-w-0 flex-1">{item.label}</span>
                        {on && <Icon name="check" size={16} strokeWidth={3} />}
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
      <div className="sticky bottom-0 -mx-4 mt-1 flex gap-2.5 bg-[#1c1c1f] px-4 pt-2 pb-1">
        <button type="button" onClick={() => setDraft([])} className={`${buttonStyles.ghost} !h-12 !w-auto !flex-1 cursor-pointer bg-card !text-fg`}>
          Quitar filtros
        </button>
        <button type="button" onClick={() => onApply(draft)} className={`${buttonStyles.primary} !h-12 !w-auto !flex-[1.3] cursor-pointer !text-[15px]`}>
          Mostrar {count} {count === 1 ? "resultado" : "resultados"}
        </button>
      </div>
    </Sheet>
  );
}

/** Buscador más dos filtros (equipamiento y músculo), cada uno en su hoja. `list` es el universo sobre el que se filtra. */
export function ExerciseFilters({ value, onChange, list }: { value: Filters; onChange: (value: Filters) => void; list: Exercise[] }) {
  const [open, setOpen] = useState<Kind | null>(null);
  const button = (kind: Kind, label: string, active: boolean) => (
    <button
      type="button"
      aria-haspopup="dialog"
      onClick={() => setOpen(kind)}
      className={`flex h-11 min-w-0 flex-1 cursor-pointer items-center justify-between gap-1.5 rounded-full px-3 text-[13px] font-semibold ${active ? "bg-fg text-ink" : "bg-card text-fg-soft"}`}
    >
      <span className="truncate">{label}</span>
      <Icon name="down" size={12} />
    </button>
  );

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
      <div className="flex flex-none gap-2">
        {button("gears", summary(value.gears, (g) => GEAR_LABEL[g as keyof typeof GEAR_LABEL] ?? g, "Todos los equipos", "equipos"), value.gears.length > 0)}
        {button("muscles", summary(value.muscles, (m) => MUSCLE_LABEL.get(m) ?? m, "Todos los músculos", "músculos"), value.muscles.length > 0)}
      </div>
      {open && (
        <FilterSheet
          key={open}
          kind={open}
          filters={value}
          list={list}
          onClose={() => setOpen(null)}
          onApply={(values) => {
            onChange({ ...value, [open]: values });
            setOpen(null);
          }}
        />
      )}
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
              <ExerciseThumb exercise={e} />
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
