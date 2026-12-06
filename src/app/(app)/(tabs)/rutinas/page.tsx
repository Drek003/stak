"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { useStartWorkout } from "@/components/start-workout";
import { Segmented } from "@/components/ui/choices";
import { Icon } from "@/components/ui/icon";
import { card, Empty, IconLink, Meter, PageHeader, pill, roundButton } from "@/components/ui/kit";
import { ProgramWeek } from "@/components/ui/program-week";
import { buttonStyles, Screen } from "@/components/ui/screen";
import { ConfirmSheet } from "@/components/ui/sheet";
import { withParams } from "@/components/with-params";
import { useExercises } from "@/lib/catalog";
import { activateProgram, restartProgram } from "@/lib/data/actions";
import { activeRoutines, programProgress, routineFor, weeklyGoal } from "@/lib/data/selectors";
import { useData } from "@/lib/data/store";
import { planWeek, PROGRAMS } from "@/lib/domain/programs";
import { routineMinutes } from "@/lib/domain/rules";
import type { Goal, ProgramId } from "@/lib/domain/types";
import { useToday } from "@/lib/hooks";

const FOCUS: Record<Goal, string> = { muscle: "Hipertrofia", strength: "Fuerza", fat_loss: "Perder grasa", maintain: "Mantenimiento" };

function MyRoutines({ showPrograms }: { showPrograms: () => void }) {
  const data = useData();
  const today = useToday();
  const { get } = useExercises();
  const { start, ready, dialog } = useStartWorkout();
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
          {progress.completed && (
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={restartProgram} className={`${pill} flex-1`}>Repetir</button>
              <button type="button" onClick={showPrograms} className={`${pill} flex-1 !bg-surface !text-fg`}>Cambiar</button>
            </div>
          )}
        </section>
      )}

      {routines.length === 0 && (
        <Empty title="No tienes rutinas" text="Crea la tuya o activa un programa.">
          <Link href="/rutinas/editar" className={pill}>Crear rutina</Link>
        </Empty>
      )}

      <ul className="flex flex-col gap-2.5">
        {routines.map((r) => (
          <li key={r.id} className={`${card} flex items-center gap-3 pr-3.5`}>
            <Link href={`/rutinas/editar?id=${r.id}`} className="min-w-0 flex-1 py-4 pl-4.5">
              <span className="flex items-center gap-2">
                <span className="truncate text-xl font-bold">{r.name}</span>
                {r.id === todayId && <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold">HOY</span>}
              </span>
              <span className="mt-1 block text-[13px] text-fg-muted">
                {r.exercises.length} {r.exercises.length === 1 ? "ejercicio" : "ejercicios"} · ~{routineMinutes(r.exercises)} min
              </span>
              <span className="mt-1 block truncate text-xs text-fg-dim">{r.exercises.map((e) => get(e.exercise).name).join(" · ")}</span>
            </Link>
            <button type="button" disabled={!ready} onClick={() => start(r)} aria-label={`Empezar ${r.name}`} className={`${roundButton} bg-fg text-ink disabled:opacity-50`}>
              <Icon name="play" size={18} />
            </button>
          </li>
        ))}
      </ul>
      {dialog}
    </>
  );
}

function Programs({ showRoutines }: { showRoutines: () => void }) {
  const data = useData();
  const today = useToday();
  const progress = programProgress(data, today);
  const activeId = data.program?.programId;
  const [open, setOpen] = useState<ProgramId | null>(activeId ?? null);
  const [pending, setPending] = useState<ProgramId | null>(null);
  const programs = Object.values(PROGRAMS).sort((a, b) => Number(b.id === activeId) - Number(a.id === activeId));

  return (
    <>
      {programs.map((p) => {
        const active = p.id === activeId;
        const expanded = open === p.id;
        return (
          <section key={p.id} className={`flex-none rounded-3xl border-2 bg-card ${active ? "border-accent" : "border-line"}`}>
            <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : p.id)} className="flex w-full cursor-pointer items-center gap-3 px-4.5 py-4 text-left">
              <span className="flex-1">
                <span className="flex items-center gap-2">
                  <span className="text-lg font-bold">{p.name}</span>
                  {active && <span className="rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold">ACTIVO</span>}
                </span>
                <span className="mt-1 block text-xs text-fg-muted">{p.level} · {p.daysPerWeek} días/sem · {p.weeks} semanas</span>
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
                <p className="text-[13px] leading-[1.45] text-fg-soft">{p.description}</p>
                <ProgramWeek week={planWeek(p, data.profile.daysPerWeek)} />
                {active ? (
                  <button type="button" onClick={showRoutines} className={`${buttonStyles.ghost} cursor-pointer bg-surface !text-fg`}>Ver rutinas del programa</button>
                ) : (
                  <button type="button" onClick={() => setPending(p.id)} className={`${buttonStyles.primary} cursor-pointer !h-12 !text-[15px]`}>Activar programa</button>
                )}
              </div>
            )}
          </section>
        );
      })}
      <ConfirmSheet
        open={pending !== null}
        onClose={() => setPending(null)}
        title={`¿Activar ${pending ? PROGRAMS[pending].name : ""}?`}
        description="Sustituye al programa actual y a sus rutinas. Tus rutinas propias y tu historial se conservan."
        confirm="Activar programa"
        onConfirm={() => {
          if (pending) activateProgram(pending);
          setPending(null);
          showRoutines();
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
