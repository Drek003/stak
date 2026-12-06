"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ExerciseFilters, ExerciseRows, type Filters } from "@/components/exercise-list";
import { Empty, IconLink, PageHeader, pill } from "@/components/ui/kit";
import { Screen } from "@/components/ui/screen";
import { useExercises } from "@/lib/catalog";
import { searchExercises } from "@/lib/catalog/search";

// Se recuerda al volver del detalle.
let saved: Filters = { query: "", group: "all" };

export default function Library() {
  const { list, loading, failed } = useExercises();
  const [filters, setFilters] = useState(saved);
  const found = useMemo(
    () => searchExercises(list, filters.query, filters.group === "all" ? null : filters.group),
    [list, filters],
  );

  return (
    <Screen className="!gap-3.5 !px-4 !pb-36">
      <PageHeader title="Ejercicios" back="/rutinas">
        <IconLink href="/ejercicios/nuevo" icon="plus" label="Crear ejercicio" primary />
      </PageHeader>
      <ExerciseFilters value={filters} onChange={(next) => setFilters((saved = next))} />
      {failed && <p role="alert" className="text-sm text-danger">No se pudo cargar el catálogo. Conéctate una vez para descargarlo.</p>}
      {loading ? (
        <p role="status" className="px-1 text-sm text-fg-muted">Cargando ejercicios…</p>
      ) : found.length ? (
        <>
          <div className="flex justify-between px-1 text-xs text-fg-muted">
            <span>{found.length} {found.length === 1 ? "ejercicio" : "ejercicios"}</span>
            {!filters.query && <span>A–Z</span>}
          </div>
          <ExerciseRows list={found} href={(e) => `/ejercicios/detalle?id=${encodeURIComponent(e.key)}`} />
        </>
      ) : (
        <Empty title="Sin resultados" text="No hay ningún ejercicio que coincida.">
          <Link href={`/ejercicios/nuevo?nombre=${encodeURIComponent(filters.query)}`} className={pill}>Crear ejercicio</Link>
        </Empty>
      )}
    </Screen>
  );
}
