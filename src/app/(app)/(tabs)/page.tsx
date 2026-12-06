"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useStartWorkout } from "@/components/start-workout";
import { BarChart, LineChart } from "@/components/ui/charts";
import { Icon, type IconName } from "@/components/ui/icon";
import { card, Delta, Empty, pill } from "@/components/ui/kit";
import { buttonStyles, Screen } from "@/components/ui/screen";
import { routineFor, trainingWeekdays, weeklyGoal } from "@/lib/data/selectors";
import { useData, useStore } from "@/lib/data/store";
import { PROGRAMS } from "@/lib/domain/programs";
import { lastDays, routineMinutes, type DayStatus } from "@/lib/domain/rules";
import { compact, longDate, volumeIn, WEEKDAY_LETTER } from "@/lib/domain/format";
import { percentChange, periodComparison, weekDays, weeklyTotals } from "@/lib/domain/stats";
import { displayWeight, weightUnit } from "@/lib/domain/units";
import { useToday } from "@/lib/hooks";

const DAY: Record<DayStatus, [style: string, label: string]> = {
  trained: ["bg-done", "entrenado"],
  missed: ["border border-track bg-[#0f0f11]", "perdido"],
  rest: ["border-[1.5px] border-dashed border-dash", "descanso"],
  today: ["border-[2.5px] border-accent", "hoy"],
};

function Metric({ icon, value, label, change }: { icon: IconName; value: string; label: string; change: number | null }) {
  return (
    <Link href="/estadisticas" className={`${card} flex flex-col gap-2 px-3 py-3`}>
      <span className="flex items-center justify-between text-fg-soft">
        <Icon name={icon} size={18} />
        <Delta value={change} />
      </span>
      <span>
        <span className="block text-2xl leading-none font-bold">{value}</span>
        <span className="mt-1 block text-xs text-fg-muted">{label}</span>
      </span>
    </Link>
  );
}

function Today() {
  const router = useRouter();
  const data = useData();
  const today = useToday();
  const workout = useStore((s) => s.workout);
  const { start, ready, dialog } = useStartWorkout();
  const routine = routineFor(data, today);
  const done = data.sessions.some((s) => s.localDate === today);

  if (workout) {
    return (
      <section className="flex flex-col gap-3 rounded-[28px] border-2 border-accent bg-card px-5.5 py-5">
        <p className="text-[13px] font-medium text-accent">Tienes un entreno en curso</p>
        <h1 className="text-[34px] leading-[1.1] font-extrabold tracking-[-0.02em]">{workout.session.routineName}</h1>
        <button type="button" onClick={() => router.push("/entreno")} className={`${buttonStyles.primary} cursor-pointer`}>Continuar entreno</button>
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-1.5 rounded-[28px] border border-line bg-card px-5.5 pt-5.5 pb-6">
      <div className="text-[13px] font-medium text-fg-muted">
        Hoy · {longDate(today)}
        {done && <span className="text-success"> · ya entrenaste</span>}
      </div>
      <h1 className="mt-1 self-start rounded-2xl border-[1.5px] border-dashed border-white/35 px-4.5 py-1 text-[42px] leading-[1.15] font-extrabold tracking-[-0.02em] break-all">
        {routine?.name ?? "Descanso"}
      </h1>
      <div className="mt-1 text-[13px] text-fg-dim">{data.program ? PROGRAMS[data.program.programId].name : "Sin programa activo"}</div>
      {routine ? (
        <>
          <ul className="mt-2.5 flex gap-2 text-xs font-semibold text-fg-soft">
            <li className="rounded-full bg-surface px-3 py-1.5">~{routineMinutes(routine.exercises)} min</li>
            <li className="rounded-full bg-surface px-3 py-1.5">{routine.exercises.length} ejercicios</li>
          </ul>
          <button type="button" disabled={!ready} onClick={() => start(routine)} className={`${buttonStyles.primary} mt-4 cursor-pointer gap-3`}>
            <span className="flex size-8 items-center justify-center rounded-[10px] bg-ink text-fg">
              <Icon name="play" size={16} />
            </span>
            Empezar entreno
          </button>
        </>
      ) : (
        <>
          <p className="mt-2.5 text-sm leading-[1.45] text-fg-muted">Hoy toca recuperar. Si quieres entrenar igualmente, elige una rutina.</p>
          <Link href="/rutinas" className={`${buttonStyles.ghost} mt-3 bg-surface !text-fg`}>Ver rutinas</Link>
        </>
      )}
      {dialog}
    </section>
  );
}

function BodyCard() {
  const data = useData();
  const { units } = data.settings;
  const unit = weightUnit(units);
  const current = data.weights.at(-1);
  const goalKg = data.profile.weightGoalKg;
  if (!current) {
    return (
      <Empty title="Sin peso registrado">
        <Link href="/peso/registrar" className={pill}>Registrar peso</Link>
      </Empty>
    );
  }
  const now = displayWeight(current.weightKg, units);
  const goal = goalKg === null ? null : displayWeight(goalKg, units);
  const left = goal === null ? 0 : Math.abs(goal - now);

  return (
    <Link href="/peso" className={`${card} flex flex-none flex-col gap-2 p-4.5`}>
      <span className="flex items-center gap-2 text-sm font-medium text-fg-soft">
        <Icon name="body" size={15} />
        <span className="flex-1">Peso corporal</span>
        <Icon name="chevron" size={15} />
      </span>
      <span className="flex items-baseline gap-2">
        <span className="text-[26px] font-bold">{now.toFixed(1)}</span>
        <span className="text-[15px] font-medium text-fg-dim">{unit}</span>
        {goal !== null && <span className="ml-auto text-xs text-fg-muted">Meta {goal} · {left < 0.05 ? "alcanzada" : `faltan ${left.toFixed(1)} ${unit}`}</span>}
      </span>
      {goal !== null && left >= 0.05 && (
        <span className="text-xs text-fg-muted">{goal > now ? "Sube" : "Baja"} {left.toFixed(1)} {unit} para llegar a tu meta</span>
      )}
      <LineChart
        values={data.weights.slice(-30).map((w) => displayWeight(w.weightKg, units))}
        goal={goal}
        label="Evolución del peso"
        height={64}
      />
    </Link>
  );
}

export default function Home() {
  const data = useData();
  const today = useToday();
  const { units, weekStart } = data.settings;
  const { current, previous } = periodComparison(data.sessions, today, 30);
  const days = lastDays({
    today,
    trained: new Set(data.sessions.map((s) => s.localDate)),
    trainingWeekdays: trainingWeekdays(data),
    programStart: data.program?.startedOn ?? today,
  });
  const weeks = weeklyTotals(data.sessions, today, 8, weekStart);
  const week = weekDays(data.sessions, today, weekStart);
  const lastWeek = weeks.at(-2)!;
  const hasSessions = data.sessions.length > 0;

  return (
    <Screen className="!gap-3 !px-4 !pb-36">
      <Today />

      {hasSessions ? (
        <>
          <section aria-label="Últimos 30 días frente a los 30 anteriores" className="grid grid-cols-3 gap-2">
            <Metric icon="dumbbell" value={String(current.workouts)} label="entrenos" change={percentChange(current.workouts, previous.workouts)} />
            <Metric icon="layers" value={String(current.sets)} label="series" change={percentChange(current.sets, previous.sets)} />
            <Metric icon="weight" value={compact(volumeIn(current.volumeKg, units))} label={weightUnit(units)} change={percentChange(current.volumeKg, previous.volumeKg)} />
          </section>
        </>
      ) : (
        <Empty title="Tu progreso empieza aquí" text="Cuando termines tu primer entreno verás tus series, tu volumen y tus récords.">
          <Link href="/rutinas" className={pill}>Empezar un entreno</Link>
        </Empty>
      )}

      <Link href="/historial" className={`${card} flex flex-none flex-col gap-3.5 px-4.5 pt-4.5 pb-5`}>
        <span className="flex items-center justify-between text-sm">
          <span className="font-medium text-fg-muted">Últimos 30 días</span>
          <span className="flex items-center gap-1 text-fg-dim">
            {current.workouts} · meta {weeklyGoal(data)}/sem
            <Icon name="chevron" size={15} />
          </span>
        </span>
        <span className="grid grid-cols-10 gap-x-[7px] gap-y-2">
          {days.map((d) => (
            <span key={d.date} className={`h-5.5 rounded-[9px] ${DAY[d.status][0]}`}>
              <span className="sr-only">{`${d.date}: ${DAY[d.status][1]}. `}</span>
            </span>
          ))}
        </span>
      </Link>

      {hasSessions && (
        <div className="grid grid-cols-2 gap-3">
          <Link href="/estadisticas" className={`${card} flex flex-col justify-between gap-3 p-4`}>
            <span>
              <span className="block text-sm font-bold">Volumen</span>
              <span className="block text-xs text-fg-muted">Tendencia 8 semanas</span>
            </span>
            <LineChart area values={weeks.map((w) => volumeIn(w.volumeKg, units))} label="Volumen de las últimas 8 semanas" height={72} />
          </Link>
          <Link href="/estadisticas" className={`${card} flex flex-col justify-between gap-2 p-4`}>
            <span className="flex items-start justify-between gap-1">
              <span>
                <span className="block text-sm font-bold">Esta semana</span>
                <span className="block text-xs text-fg-muted">Reps por día</span>
              </span>
              <Delta value={percentChange(week.reduce((sum, d) => sum + d.reps, 0), lastWeek.reps)} />
            </span>
            <BarChart
              label="Repeticiones por día"
              height={62}
              bars={week.map((d) => ({
                label: WEEKDAY_LETTER[d.weekday - 1],
                value: d.reps,
                text: d.reps ? String(d.reps) : undefined,
                highlight: d.date === today,
              }))}
            />
          </Link>
        </div>
      )}

      <BodyCard />
    </Screen>
  );
}
