"use client";

import * as RadioGroup from "@radix-ui/react-radio-group";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Icon } from "@/components/ui/icon";
import { card, Meter, PageHeader } from "@/components/ui/kit";
import { buttonStyles, Screen } from "@/components/ui/screen";
import { withParams } from "@/components/with-params";
import { useExercises } from "@/lib/catalog";
import { EFFORT_LABEL, GROUP_LABEL, GROUPS } from "@/lib/catalog/labels";
import { saveSession } from "@/lib/data/actions";
import { useData } from "@/lib/data/store";
import { formatNumber, hoursText, longDate, setText, volumeIn } from "@/lib/domain/format";
import { durationSec, recordHighlights, setsByGroup, totals, type RecordHighlight } from "@/lib/domain/stats";
import type { Units } from "@/lib/domain/types";
import { displayWeight, weightUnit } from "@/lib/domain/units";

function improvementText({ kind, delta }: RecordHighlight["improvement"], units: Units) {
  if (kind === "reps") return `+${delta} ${delta === 1 ? "rep" : "reps"}`;
  const value = formatNumber(displayWeight(delta, units));
  const suffix = kind === "1rm" ? " 1RM" : kind === "volume" ? " vol." : "";
  return `+${value} ${weightUnit(units)}${suffix}`;
}

function Summary() {
  const router = useRouter();
  const params = useSearchParams();
  const id = params.get("id");
  const fresh = params.get("nuevo") === "1";
  const data = useData();
  const { get } = useExercises();
  const session = data.sessions.find((s) => s.id === id);
  const [effort, setEffort] = useState(session?.effort ?? null);

  if (!session) {
    return (
      <Screen className="justify-center">
        <p className="text-center text-fg-muted">No se encontró el entreno.</p>
        <button type="button" onClick={() => router.replace("/")} className={`${buttonStyles.primary} cursor-pointer`}>Ir a Inicio</button>
      </Screen>
    );
  }

  const { units } = data.settings;
  const sum = totals([session]);
  const records = recordHighlights(data.sessions, session);
  const number = data.sessions.filter((s) => s.startedAt <= session.startedAt).length;
  const byGroup = setsByGroup([session], (key) => get(key).group);
  const groups = GROUPS.filter((g) => byGroup[g]).sort((a, b) => byGroup[b]! - byGroup[a]!);

  const save = () => {
    if (effort !== session.effort) saveSession({ ...session, effort });
    router.replace("/");
  };

  return (
    <Screen className="!gap-3 !px-4">
      {fresh ? (
        <header className="flex flex-col items-center gap-2 text-center">
          <span className="flex size-16 items-center justify-center rounded-full bg-success text-ink">
            <Icon name="check" size={34} strokeWidth={3} />
          </span>
          <h1 className="mt-1 text-[28px] font-extrabold tracking-[-0.02em]">¡Entreno completado!</h1>
          <p className="text-sm text-fg-muted">{session.routineName} · {longDate(session.localDate)} · entreno #{number}</p>
        </header>
      ) : (
        <>
          <PageHeader title={session.routineName} back="/historial">
            <Link href={`/historial/editar?id=${session.id}`} className="flex h-10 items-center rounded-full bg-card px-4 text-sm font-semibold">Editar</Link>
          </PageHeader>
          <p className="px-1 text-sm text-fg-muted">
            {longDate(session.localDate)} · entreno #{number}
            {session.effort ? ` · ${EFFORT_LABEL[session.effort - 1]}` : ""}
          </p>
        </>
      )}

      <dl className="grid grid-cols-2 gap-2.5">
        {[
          ["Duración", hoursText(durationSec(session))],
          ["Volumen", `${formatNumber(Math.round(volumeIn(sum.volumeKg, units)))} ${weightUnit(units)}`],
          ["Series", String(sum.sets)],
          ["Repeticiones", String(sum.reps)],
        ].map(([label, value]) => (
          <div key={label} className={`${card} px-4 py-3.5`}>
            <dt className="text-xs text-fg-muted">{label}</dt>
            <dd className="mt-1 text-xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>

      {records.length > 0 && (
        <section className="flex-none rounded-3xl border border-gold/35 bg-gold/8 px-4.5 py-4">
          <h2 className="flex items-center gap-2 text-sm font-bold text-gold">
            <Icon name="trophy" size={18} />
            {records.length} {records.length === 1 ? "récord personal" : "récords personales"}
          </h2>
          <ul className="mt-1 divide-y divide-line">
            {records.map((r) => (
              <li key={r.exercise} className="flex items-center gap-3 py-2.5">
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-semibold first-letter:uppercase">{get(r.exercise).name}</span>
                  <span className="block text-xs text-fg-muted">
                    {setText(r.set, units, get(r.exercise).tracking).replace("×", " × ")}
                    {r.estimate !== null && ` · 1RM est. ${formatNumber(Math.round(displayWeight(r.estimate, units)))}`}
                  </span>
                </span>
                <span className="text-sm font-semibold text-success">{improvementText(r.improvement, units)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {groups.length > 0 && (
        <section className={`${card} flex flex-none flex-col gap-3 px-4.5 py-4`}>
          <h2 className="text-sm font-medium text-fg-muted">Músculos trabajados</h2>
          {groups.map((g) => (
            <div key={g}>
              <div className="mb-1 flex justify-between text-[13px]">
                <span>{GROUP_LABEL[g]}</span>
                <span className="text-fg-muted">{Math.round((byGroup[g]! / sum.sets) * 100)}%</span>
              </div>
              <Meter value={byGroup[g]! / sum.sets} label={GROUP_LABEL[g]} className="bg-fg" />
            </div>
          ))}
        </section>
      )}

      {!fresh && (
        <section className={`${card} flex-none divide-y divide-line px-4.5`}>
          {session.exercises.map((e) => (
            <Link key={e.id} href={`/ejercicios/detalle?id=${e.exercise}`} className="block py-3">
              <span className="block text-[15px] font-semibold first-letter:uppercase">{get(e.exercise).name}</span>
              <span className="mt-0.5 block text-xs text-fg-muted">{e.sets.map((s) => setText(s, units, get(e.exercise).tracking)).join(" · ")}</span>
            </Link>
          ))}
        </section>
      )}

      {fresh && (<>
      <section className="flex flex-col gap-2">
        <h2 className="px-1 text-sm font-semibold text-fg-soft">¿Qué tan duro fue?</h2>
        <RadioGroup.Root aria-label="Esfuerzo percibido" value={effort ? String(effort) : ""} onValueChange={(v) => setEffort(Number(v))} className="grid grid-cols-5 gap-1.5">
          {EFFORT_LABEL.map((label, i) => (
            <RadioGroup.Item key={label} value={String(i + 1)} className="h-14 cursor-pointer rounded-2xl bg-card text-[11px] font-semibold text-fg-soft data-[state=checked]:bg-fg data-[state=checked]:text-ink">
              {label}
            </RadioGroup.Item>
          ))}
        </RadioGroup.Root>
      </section>

      <button type="button" onClick={save} className={`${buttonStyles.primary} mt-auto cursor-pointer`}>Guardar entreno</button>
      </>)}
    </Screen>
  );
}

export default withParams(Summary);
