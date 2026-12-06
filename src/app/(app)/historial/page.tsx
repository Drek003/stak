"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { card, Empty, LinkRow, PageHeader, pill, roundButton, Rows } from "@/components/ui/kit";
import { buttonStyles, Screen } from "@/components/ui/screen";
import { Sheet } from "@/components/ui/sheet";
import { activeRoutines, weeklyGoal } from "@/lib/data/selectors";
import { useData } from "@/lib/data/store";
import type { Session } from "@/lib/data/types";
import { addDays, startOfWeek } from "@/lib/domain/dates";
import {
  compact, dayOfMonth, hoursText, longDate, monthTitle, shortWeekday, volumeIn, WEEKDAY_LETTER,
} from "@/lib/domain/format";
import { streakWeeks } from "@/lib/domain/rules";
import { between, durationSec, monthGrid, recordHighlights, shiftMonth, totals } from "@/lib/domain/stats";
import type { LocalDate } from "@/lib/domain/types";
import { weightUnit } from "@/lib/domain/units";
import { useToday } from "@/lib/hooks";

// Se recuerda al volver de un entreno.
let savedMonth: string | null = null;

function SessionRows({ sessions }: { sessions: Session[] }) {
  const data = useData();
  const { units } = data.settings;
  return (
    <ul className={`${card} flex-none divide-y divide-line px-3.5`}>
      {sessions.map((s) => {
        const records = recordHighlights(data.sessions, s).length;
        return (
          <li key={s.id}>
            <Link href={`/entreno/resumen?id=${s.id}`} className="flex min-h-16 items-center gap-3 py-2.5">
              <span className="flex size-11 flex-none flex-col items-center justify-center rounded-xl bg-surface">
                <span className="text-[9px] font-bold text-fg-muted uppercase">{shortWeekday(s.localDate)}</span>
                <span className="text-[15px] leading-none font-extrabold">{dayOfMonth(s.localDate)}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px] font-semibold">{s.routineName}</span>
                <span className="block truncate text-xs text-fg-muted">
                  {hoursText(durationSec(s))} · {compact(volumeIn(totals([s]).volumeKg, units))} {weightUnit(units)}
                  {records > 0 && <span className="text-gold"> · {records} {records === 1 ? "récord" : "récords"}</span>}
                </span>
              </span>
              <Icon name="chevron" size={16} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default function History() {
  const router = useRouter();
  const data = useData();
  const today = useToday();
  const thisMonth = today.slice(0, 7);
  const [month, setMonth] = useState(savedMonth ?? thisMonth);
  const [selected, setSelected] = useState<LocalDate | null>(null);
  const [logging, setLogging] = useState<LocalDate | null>(null);
  const { weekStart } = data.settings;

  const go = (delta: number) => {
    const next = shiftMonth(month, delta);
    setMonth(next);
    setSelected(null);
    savedMonth = next;
  };

  const trained = new Set(data.sessions.map((s) => s.localDate));
  const inMonth = data.sessions.filter((s) => s.localDate.startsWith(thisMonth)).length;
  const streak = streakWeeks({ sessionDates: data.sessions.map((s) => s.localDate), weeklyGoal: weeklyGoal(data), today, weekStart });
  const hours = Math.round(totals(data.sessions).seconds / 3600);
  const weekFrom = startOfWeek(today, weekStart);
  const week = between(data.sessions, weekFrom, addDays(weekFrom, 6)).reverse();
  const letters = weekStart === "monday" ? WEEKDAY_LETTER : [WEEKDAY_LETTER[6], ...WEEKDAY_LETTER.slice(0, 6)];
  const daySessions = selected ? between(data.sessions, selected, selected) : [];

  const select = (date: LocalDate) => {
    if (trained.has(date)) setSelected(date === selected ? null : date);
    else setLogging(date);
  };

  return (
    <Screen className="!gap-3 !px-4">
      <PageHeader title="Historial" back="/" />

      <dl className="grid grid-cols-3 gap-2">
        {[
          ["Este mes", String(inMonth), inMonth === 1 ? "entreno" : "entrenos"],
          ["Racha", String(streak), "sem"],
          ["Tiempo", String(hours), "h"],
        ].map(([label, value, unit]) => (
          <div key={label} className={`${card} px-3.5 py-3`}>
            <dt className="text-xs text-fg-muted">{label}</dt>
            <dd className="mt-1 text-2xl font-bold">
              {value} <span className="text-xs font-medium text-fg-dim">{unit}</span>
            </dd>
          </div>
        ))}
      </dl>

      <section className={`${card} flex-none px-3 py-3.5`}>
        <div className="flex items-center justify-between">
          <button type="button" aria-label="Mes anterior" onClick={() => go(-1)} className={`${roundButton} bg-surface`}>
            <Icon name="back" size={18} />
          </button>
          <h2 aria-live="polite" className="text-[15px] font-bold">{monthTitle(month)}</h2>
          <button type="button" aria-label="Mes siguiente" disabled={month >= thisMonth} onClick={() => go(1)} className={`${roundButton} bg-surface disabled:opacity-30`}>
            <Icon name="chevron" size={18} />
          </button>
        </div>
        <div aria-hidden className="mt-3 grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-fg-dim">
          {letters.map((l) => <span key={l}>{l}</span>)}
        </div>
        <div className="mt-1.5 grid grid-cols-7 gap-1.5">
          {monthGrid(month, weekStart).map((date, i) => {
            if (!date) return <span key={`hueco-${i}`} />;
            const done = trained.has(date);
            const future = date > today;
            const style = done
              ? "bg-done text-ink"
              : future
                ? "text-dash"
                : "border border-track bg-[#0f0f11] text-fg-muted";
            return (
              <button
                key={date}
                type="button"
                disabled={future}
                aria-pressed={date === selected}
                aria-label={`${longDate(date)}: ${done ? "entrenado" : future ? "futuro" : "sin entreno"}${date === today ? ", hoy" : ""}`}
                onClick={() => select(date)}
                className={`h-10 cursor-pointer rounded-xl text-[13px] font-semibold disabled:cursor-default ${style} ${date === today ? "!border-[2.5px] !border-solid !border-accent" : ""} ${date === selected ? "outline-2 outline-accent" : ""}`}
              >
                {dayOfMonth(date)}
              </button>
            );
          })}
        </div>
        <p className="mt-2.5 text-center text-[11px] text-fg-dim">Toca un día para ver sus entrenos o registrar uno que olvidaste.</p>
      </section>

      {selected && daySessions.length > 0 && (
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-[13px] font-medium text-fg-muted">{longDate(selected)}</h2>
            <button type="button" onClick={() => setLogging(selected)} className="h-9 cursor-pointer text-[13px] font-semibold text-accent">+ Registrar otro</button>
          </div>
          <SessionRows sessions={daySessions} />
        </section>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-[13px] font-medium text-fg-muted">Esta semana</h2>
        {week.length ? (
          <SessionRows sessions={week} />
        ) : (
          <Empty title="Sin entrenos esta semana">
            <Link href="/rutinas" className={pill}>Empezar un entreno</Link>
          </Empty>
        )}
      </section>

      <Sheet
        open={logging !== null}
        onClose={() => setLogging(null)}
        title="Registrar un entreno"
        description={logging ? `${longDate(logging)}. Elige la rutina que hiciste.` : undefined}
      >
        {activeRoutines(data).length ? (
          <Rows>
            {activeRoutines(data).map((r) => (
              <LinkRow key={r.id} label={r.name} onClick={() => router.push(`/historial/editar?fecha=${logging}&rutina=${r.id}`)} />
            ))}
          </Rows>
        ) : (
          <p className="text-center text-sm text-fg-muted">Primero crea una rutina.</p>
        )}
        <button type="button" onClick={() => setLogging(null)} className={`${buttonStyles.ghost} cursor-pointer`}>Cancelar</button>
      </Sheet>
    </Screen>
  );
}
