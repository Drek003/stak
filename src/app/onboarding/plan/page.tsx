"use client";

import * as Switch from "@radix-ui/react-switch";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Notice } from "@/components/auth-fields";
import { ProgramWeek } from "@/components/ui/program-week";
import { BackButton, buttonStyles, ProgressSteps, Screen, ScreenTitle } from "@/components/ui/screen";
import { planWeek, REP_RANGE, suggestProgram } from "@/lib/domain/programs";
import type { Goal, Place } from "@/lib/domain/types";
import { finishOnboarding } from "@/lib/store/finish-onboarding";
import { useOnboarding } from "@/lib/store/onboarding";
import { useStep } from "@/lib/store/use-step";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const GOAL: Record<Goal, string> = {
  muscle: "ganar músculo", strength: "ganar fuerza", fat_loss: "perder grasa", maintain: "mantenerte en forma",
};
const PLACE: Record<Place, string> = { gym: "en gimnasio completo", basic_gym: "en un gym básico", home: "en casa" };

export default function Plan() {
  useStep("/onboarding/plan");
  const router = useRouter();
  const { answers, update } = useOnboarding();
  const [saving, setSaving] = useState(false);
  const [failed, setFailed] = useState(false);

  const program = suggestProgram(answers.goal, answers.daysPerWeek);
  const week = planWeek(program, answers.daysPerWeek);
  const days = week.filter(Boolean).length;

  const finish = async (destination: string) => {
    setSaving(true);
    setFailed(false);
    // Una excepción de red no debe dejar el botón bloqueado.
    const result = await finishOnboarding().catch(() => "error" as const);
    if (result === "ok") return router.replace(destination);
    if (result === "needs-account") return router.push("/onboarding/cuenta");
    setFailed(true);
    setSaving(false);
  };

  return (
    <Screen className="!gap-3.5">
      <div className="flex items-center gap-3">
        <BackButton href={isSupabaseConfigured ? "/onboarding/cuenta" : "/onboarding/experiencia"} />
        <ProgressSteps current={4} />
      </div>
      <ScreenTitle title="Tu plan está listo" subtitle={`Hecho para ${GOAL[answers.goal]}, ${days} días por semana, ${PLACE[answers.place]}.`} />
      <section className="flex flex-col gap-3.5 rounded-[26px] border border-line bg-card p-4.5">
        <div>
          <div className="text-xs font-medium text-fg-muted">Programa</div>
          <h2 className="mt-1.5 inline-block rounded-xl border-[1.5px] border-dashed border-white/35 px-3 py-0.5 text-2xl font-extrabold">{program.name}</h2>
        </div>
        <dl className="grid grid-cols-3 gap-2">
          {[
            [String(program.weeks), "semanas"],
            [`~${answers.sessionMinutes}`, "min / sesión"],
            [REP_RANGE[answers.goal], "reps"],
          ].map(([value, label]) => (
            <div key={label} className="flex flex-col-reverse rounded-2xl bg-surface px-3 py-2.5">
              <dt className="text-xs text-fg-muted">{label}</dt>
              <dd className="text-lg font-bold">{value}</dd>
            </div>
          ))}
        </dl>
        <ProgramWeek week={week} />
      </section>
      <section className="flex items-center gap-3 rounded-[22px] border border-line bg-card py-3 pr-3.5 pl-4.5">
        <label htmlFor="reminder" className="flex-1">
          <span className="block text-[15px] font-semibold">Recordarme entrenar</span>
          <span className="mt-0.5 block text-xs text-fg-muted">Días de entreno · 6:00 a. m.</span>
        </label>
        <Switch.Root
          id="reminder"
          checked={answers.reminderEnabled}
          onCheckedChange={(reminderEnabled) => update({ reminderEnabled })}
          className="h-8 w-13 flex-none cursor-pointer rounded-full bg-raised p-[3px] data-[state=checked]:bg-accent"
        >
          <Switch.Thumb className="block size-6.5 rounded-full bg-fg transition-transform data-[state=checked]:translate-x-5" />
        </Switch.Root>
      </section>
      <div className="mt-auto flex flex-col gap-2">
        {failed && <Notice tone="error">No se pudo guardar tu plan. Revisa tu conexión e inténtalo de nuevo.</Notice>}
        <button type="button" disabled={saving} onClick={() => finish("/")} className={`${buttonStyles.primary} cursor-pointer`}>
          {saving ? "Guardando…" : "Ir a mi plan"}
        </button>
        <button type="button" disabled={saving} onClick={() => finish("/rutinas")} className={`${buttonStyles.ghost} cursor-pointer`}>
          Ajustar rutinas
        </button>
      </div>
    </Screen>
  );
}
