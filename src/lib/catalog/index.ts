"use client";

import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/data/store";
import type { CustomExercise } from "@/lib/data/types";
import { useLanguage } from "@/lib/i18n/language";
import { searchText, type ExerciseInfo } from "./search";

export type Exercise = ExerciseInfo & { text: string };

const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

type CatalogRow = Omit<ExerciseInfo, "custom" | "archived" | "secondary" | "alternatives"> & {
  secondary?: string[];
  alternatives?: string[];
};

// El catálogo (solo texto) viaja con la app y el service worker lo guarda para usarlo sin conexión.
let catalog: Promise<Exercise[]> | null = null;
let steps: Promise<Record<string, string[]>> | null = null;

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`No se pudo cargar ${url}`);
  return response.json() as Promise<T>;
}

function loadCatalog() {
  catalog ??= fetchJson<CatalogRow[]>("/data/catalog.json")
    .then((rows) =>
      rows.map((r) => ({
        ...r,
        secondary: r.secondary ?? [],
        alternatives: r.alternatives ?? [],
        custom: false,
        archived: false,
        text: searchText(r.name, r.nameEn),
      })),
    )
    .catch((error) => {
      catalog = null;
      throw error;
    });
  return catalog;
}

export function loadSteps() {
  steps ??= fetchJson<Record<string, string[]>>("/data/steps.json").catch((error) => {
    steps = null;
    throw error;
  });
  return steps;
}

const fromCustom = (e: CustomExercise): Exercise => ({
  key: e.id,
  name: e.name,
  group: e.group,
  equipment: e.equipment,
  tracking: e.tracking,
  secondary: [],
  alternatives: [],
  custom: true,
  archived: Boolean(e.archivedAt),
  text: searchText(e.name),
});

const unknown = (key: string): Exercise => ({
  key, name: "Ejercicio", group: "core", equipment: "other", tracking: "weight_reps",
  secondary: [], alternatives: [], custom: false, archived: true, text: "",
});

/** Catálogo más ejercicios propios. `list` va en orden alfabético y sin archivados (RF-M3-01). */
export function useExercises() {
  const custom = useStore((s) => s.data?.exercises);
  const [base, setBase] = useState<Exercise[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    loadCatalog().then(setBase).catch(() => setFailed(true));
  }, []);

  const language = useLanguage();

  return useMemo(() => {
    // El catálogo trae el nombre en español y el original en inglés; se muestra el del idioma elegido.
    const named = language === "en" ? (base ?? []).map((e) => (e.nameEn ? { ...e, name: capitalize(e.nameEn) } : e)) : (base ?? []);
    const all = [...named, ...(custom ?? []).map(fromCustom)];
    const byKey = new Map(all.map((e) => [e.key, e]));
    return {
      loading: !base && !failed,
      failed,
      list: all.filter((e) => !e.archived).sort((a, b) => a.name.localeCompare(b.name, language)),
      get: (key: string) => byKey.get(key) ?? unknown(key),
    };
  }, [base, custom, failed, language]);
}
