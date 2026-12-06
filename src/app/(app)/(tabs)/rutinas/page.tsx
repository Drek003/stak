"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { ExerciseThumb } from "@/components/exercise-list";
import { useStartWorkout } from "@/components/start-workout";
import { Segmented } from "@/components/ui/choices";
import { Icon } from "@/components/ui/icon";
import { card, Empty, IconLink, Meter, PageHeader, pill, roundButton } from "@/components/ui/kit";
import { ProgramWeek } from "@/components/ui/program-week";
import { buttonStyles, Screen } from "@/components/ui/screen";
import { ConfirmSheet } from "@/components/ui/sheet";
import { withParams } from "@/components/with-params";
import { useExercises } from "@/lib/catalog";
import { activateProgram, deactivateProgram, restartProgram } from "@/lib/data/actions";
import {
  activeRoutines, customPrograms, programOf, programProgress, routineFor, routinesOfProgram, weekOf, weeklyGoal,
} from "@/lib/data/selectors";
import { useData } from "@/lib/data/store";
import { isCatalogProgram, PROGRAMS } from "@/lib/domain/programs";
import { routineMinutes } from "@/lib/domain/rules";
import type { Goal } from "@/lib/domain/types";
import { useToday } from "@/lib/hooks";

const FOCUS: Record<Goal, string> = { muscle: "Hipertrofia", strength: "Fuerza", fat_loss: "Perder grasa", maintain: "Mantenimiento" };
const THUMBS = 5;

/** Texto del aviso al dejar un programa sin activar otro. */
const deactivateText = (programId: string) =>
  isCatalogProgram(programId)
    ? "Dejas de seguirlo, sin elegir otro. Sus rutinas se quedan en Mis rutinas como tuyas y tu historial no cambia."
    : "Dejas de seguirlo, sin elegir otro. Sus rutinas se quedan guardadas en el programa y tu historial no cambia.";

function MyRoutines({ showPrograms }: { showPrograms: () => void }) {
  const data = useData();
  const today = useToday();
  const { get } = useExercises();
  const { start, ready, dialog } = useStartWorkout();
  const [deactivating, setDeactivating] = useState(false);
  const routines = activeRoutines(data);
  const todayId = routineFor(data, today)?.id;
  const progress = programProgress(data, today);

  return (
    <>
      {progress && (
        <section className={`${card} flex-none px-4.5 py-4`}>
          <div className="flex items-baseline justify-between">
            <div className="text-xs font-medium text-fg-muted">Programa activo</div>
            <div className="text-xs text-fg-dim">{progress.completed ? "Completado" : `Semana ${progress.week} de ${progress.program.weeks}`}</div>
          </div>
          <h2 className="mt-0.5 mb-3 text-lg font-bold">{progress.program.name}</h2>
          <Meter value={progress.completed ? 1 : progress.week / progress.program.weeks} label="Avance del programa" />
          <p className="mt-2.5 text-xs text-fg-muted">{weeklyGoal(data)} días por semana · {FOCUS[data.profile.goal]}</p>
          <div className="mt-3 flex gap-2">
            {progress.completed && (
              <>
                <button type="button" onClick={restartProgram} className={`${pill} flex-1`}>Repetir</button>
                <button type="button" onClick={showPrograms} className={`${pill} flex-1 !bg-surface !text-fg`}>Cambiar</button>
              </>
            )}
            <button type="button" onClick={() => setDeactivating(true)} className={`${pill} flex-1 !bg-surface !text-fg`}>Desactivar</button>
          </div>
        </section>
      )}

      {routines.length === 0 && (
        <Empty title="No tienes rutinas" text="Crea la tuya o activa un programa.">
          <Link href="/rutinas/editar" className={pill}>Crear rutina</Link>
        </Empty>
      )}

      <ul className="flex flex-col gap-2.5">
        {routines.map((r) => {
          // Resalta las del programa activo: así se distinguen de una suelta con el mismo nombre.
          const inProgram = Boolean(progress) && r.programId === data.program?.programId;
          return (
          <li key={r.id} className={`${card} flex items-center gap-3 pr-3.5 ${inProgram ? "!border-accent" : ""}`}>
            <Link href={`/rutinas/editar?id=${r.id}`} className="min-w-0 flex-1 py-4 pl-4.5">
              <span className="flex items-center gap-2">
                <span className="truncate text-xl font-bold">{r.name}</span>
                {r.id === todayId && <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold">HOY</span>}
                {inProgram && <span className="flex-none rounded-full bg-accent/20 px-2 py-0.5 text-[10px] font-bold text-accent">PROGRAMA</span>}
              </span>
              <span className="mt-1 block text-[13px] text-fg-muted">
                {r.exercises.length} {r.exercises.length === 1 ? "ejercicio" : "ejercicios"} · ~{routineMinutes(r.exercises)} min
              </span>
              {r.exercises.length > 0 && (
                <span className="mt-2.5 flex items-center gap-1.5">
                  {r.exercises.slice(0, THUMBS).map((e) => <ExerciseThumb key={e.id} exercise={get(e.exercise)} className="size-9" />)}
                  {r.exercises.length > THUMBS && <span className="pl-0.5 text-xs font-semibold text-fg-dim">+{r.exercises.length - THUMBS}</span>}
                </span>
              )}
            </Link>
            <button type="button" disabled={!ready} onClick={() => start(r)} aria-label={`Empezar ${r.name}`} className={`${roundButton} bg-fg text-ink disabled:opacity-50`}>
              <Icon name="play" size={18} />
            </button>
          </li>
          );
        })}
      </ul>
      {dialog}
      <ConfirmSheet
        open={deactivating}
        onClose={() => setDeactivating(false)}
        title={`¿Desactivar ${progress?.program.name ?? "el programa"}?`}
        description={deactivateText(data.program?.programId ?? "")}
        confirm="Desactivar programa"
        onConfirm={() => {
          deactivateProgram();
          setDeactivating(false);
        }}
      />
    </>
  );
}

function Programs({ showRoutines }: { showRoutines: () => void }) {
  const data = useData();
  const today = useToday();
  const progress = programProgress(data, today);
  const activeId = data.program?.programId;
  const [open, setOpen] = useState<string | null>(activeId ?? null);
  const [pending, setPending] = useState<string | null>(null);
  const [deactivating, setDeactivating] = useState(false);
  const own = customPrograms(data).flatMap((p) => programOf(data, p.id) ?? []);
  const programs = [...own, ...Object.values(PROGRAMS)].sort((a, b) => Number(b.id === activeId) - Number(a.id === activeId));
  const pendingProgram = pending ? programOf(data, pending) : null;

  return (
    <>
      <Link href="/rutinas/programa" className="flex h-14 flex-none items-center justify-center gap-2 rounded-3xl border-[1.5px] border-dashed border-dash text-[15px] font-semibold text-fg-soft">
        <Icon name="plus" size={16} /> Crear mi programa
      </Link>
      {programs.map((p) => {
        const active = p.id === activeId;
        const expanded = open === p.id;
        const mine = !isCatalogProgram(p.id);
        const count = mine ? routinesOfProgram(data, p.id).length : 0;
        return (
          <section key={p.id} className={`flex-none rounded-3xl border-2 bg-card ${active ? "border-accent" : "border-line"}`}>
            <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : p.id)} className="flex w-full cursor-pointer items-center gap-3 px-4.5 py-4 text-left">
              <span className="flex-1">
                <span className="flex items-center gap-2">
                  <span className="text-lg font-bold">{p.name}</span>
                  {active && <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold">ACTIVO</span>}
                  {mine && <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-bold text-fg-soft">PROPIO</span>}
                </span>
                <span className="mt-1 block text-xs text-fg-muted">
                  {mine ? `${count} ${count === 1 ? "rutina" : "rutinas"} · ${p.weeks} semanas` : `${p.level} · ${p.daysPerWeek} días/sem · ${p.weeks} semanas`}
                </span>
              </span>
              <Icon name={expanded ? "up" : "chevron"} size={16} />
            </button>
            {expanded && (
              <div className="flex flex-col gap-3 px-4.5 pb-4.5">
                {active && progress && (
                  <>
                    <Meter value={progress.completed ? 1 : progress.week / p.weeks} label="Avance del programa" />
                    <p className="-mt-1 text-xs text-fg-dim">{progress.completed ? "Completado" : `Semana ${progress.week} de ${p.weeks}`}</p>
                  </>
                )}
                {p.description && <p className="text-[13px] leading-[1.45] text-fg-soft">{p.description}</p>}
                {mine && count === 0 ? (
                  <p className="text-[13px] text-fg-muted">Todavía no tiene rutinas. Agrégalas para poder activarlo.</p>
                ) : (
                  <ProgramWeek week={weekOf(data, p)} />
                )}
                {mine && (
                  <Link href={`/rutinas/programa?id=${p.id}`} className={`${buttonStyles.ghost} cursor-pointer bg-surface !text-fg`}>Editar programa y rutinas</Link>
                )}
                {active ? (
                  <>
                    <button type="button" onClick={showRoutines} className={`${buttonStyles.ghost} cursor-pointer bg-surface !text-fg`}>Ver rutinas del programa</button>
                    <button type="button" onClick={() => setDeactivating(true)} className={`${buttonStyles.ghost} cursor-pointer !h-10`}>Desactivar programa</button>
                  </>
                ) : (
                  <button type="button" disabled={mine && count === 0} onClick={() => setPending(p.id)} className={`${buttonStyles.primary} cursor-pointer !h-12 !text-[15px]`}>Activar programa</button>
                )}
              </div>
            )}
          </section>
        );
      })}
      <ConfirmSheet
        open={pending !== null}
        onClose={() => setPending(null)}
        title={`¿Activar ${pendingProgram?.name ?? ""}?`}
        description={
          pending && isCatalogProgram(pending)
            ? "Sustituye al programa actual y a sus rutinas. Tus rutinas propias y tu historial se conservan."
            : "Sustituye al programa actual. Tus rutinas propias y tu historial se conservan."
        }
        confirm="Activar programa"
        onConfirm={() => {
          if (pending) activateProgram(pending);
          setPending(null);
          showRoutines();
        }}
      />
      <ConfirmSheet
        open={deactivating}
        onClose={() => setDeactivating(false)}
        title={`¿Desactivar ${progress?.program.name ?? "el programa"}?`}
        description={deactivateText(activeId ?? "")}
        confirm="Desactivar programa"
        onConfirm={() => {
          deactivateProgram();
          setDeactivating(false);
        }}
      />
    </>
  );
}

function Routines() {
  const router = useRouter();
  const tab = useSearchParams().get("tab") === "programas" ? "programas" : "mias";
  const show = (next: string) => {
    if (next === "ejercicios") router.push("/ejercicios");
    else router.replace(next === "programas" ? "/rutinas?tab=programas" : "/rutinas");
  };

  return (
    <Screen className="!gap-3 !px-4 !pb-36">
      <PageHeader title="Rutinas">
        <IconLink href="/ejercicios" icon="search" label="Buscar ejercicios" />
        <IconLink href="/rutinas/editar" icon="plus" label="Crear rutina" primary />
      </PageHeader>
      <div className="flex justify-center">
        <Segmented
          label="Sección"
          value={tab}
          onChange={show}
          options={[{ value: "mias", label: "Mis rutinas" }, { value: "programas", label: "Programas" }, { value: "ejercicios", label: "Ejercicios" }]}
        />
      </div>
      {tab === "mias" ? <MyRoutines showPrograms={() => show("programas")} /> : <Programs showRoutines={() => show("mias")} />}
    </Screen>
  );
}

export default withParams(Routines);
