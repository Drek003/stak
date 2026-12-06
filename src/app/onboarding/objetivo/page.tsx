"use client";

import Link from "next/link";
import { OptionCards, Tiles } from "@/components/ui/choices";
import { BackButton, buttonStyles, ProgressSteps, Screen, ScreenTitle } from "@/components/ui/screen";
import { useOnboarding } from "@/lib/store/onboarding";
import { useStep } from "@/lib/store/use-step";

export default function Goal() {
  useStep("/onboarding/objetivo");
  const { answers, update } = useOnboarding();

  return (
    <Screen>
      <div className="flex items-center gap-3">
        <BackButton href="/onboarding/datos" />
        <ProgressSteps current={2} />
      </div>
      <ScreenTitle title="¿Cuál es tu objetivo?" subtitle="Armamos tu plan, tus series y tu descanso según lo que elijas. Puedes cambiarlo cuando quieras." />
      <OptionCards
        label="Objetivo"
        value={answers.goal}
        onChange={(goal) => update({ goal })}
        options={[
          { value: "muscle", label: "Ganar músculo", sub: "Hipertrofia · 8–12 reps · más volumen" },
          { value: "strength", label: "Ganar fuerza", sub: "Básicos pesados · 3–6 reps" },
          { value: "fat_loss", label: "Perder grasa", sub: "Fuerza + cardio · déficit calórico" },
          { value: "maintain", label: "Mantenerme en forma", sub: "Rutinas cortas y constantes" },
        ]}
      />
      <div className="flex flex-col gap-2.5">
        <div className="text-sm font-semibold text-fg-soft">Días por semana</div>
        <Tiles
          label="Días por semana"
          columns={5}
          value={answers.daysPerWeek}
          onChange={(daysPerWeek) => update({ daysPerWeek })}
          options={[3, 4, 5, 6, 7].map((n) => ({ value: n, label: <span className="text-[17px]">{n}</span> }))}
        />
      </div>
      <Link href="/onboarding/experiencia" className={`${buttonStyles.primary} mt-auto`}>Continuar</Link>
    </Screen>
  );
}
