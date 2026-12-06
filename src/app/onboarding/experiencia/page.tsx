"use client";

import Link from "next/link";
import { OptionCards, Tiles } from "@/components/ui/choices";
import { Icon, type IconName } from "@/components/ui/icon";
import { BackButton, buttonStyles, ProgressSteps, Screen } from "@/components/ui/screen";
import type { Place, SessionMinutes } from "@/lib/domain/types";
import { useOnboarding } from "@/lib/store/onboarding";
import { useStep } from "@/lib/store/use-step";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const PLACES: { value: Place; text: string; icon: IconName }[] = [
  { value: "gym", text: "Gimnasio", icon: "dumbbell" },
  { value: "basic_gym", text: "Gym básico", icon: "weight" },
  { value: "home", text: "En casa", icon: "home" },
];

export default function Experience() {
  useStep("/onboarding/experiencia");
  const { answers, update } = useOnboarding();

  return (
    <Screen>
      <div className="flex items-center gap-3">
        <BackButton href="/onboarding/objetivo" />
        <ProgressSteps current={3} />
      </div>
      <h1 className="text-[30px] leading-[1.15] font-extrabold tracking-[-0.02em]">Tu experiencia y tu equipo</h1>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-fg-soft">¿Cuánto llevas entrenando?</span>
        <OptionCards
          compact
          label="Experiencia"
          value={answers.level}
          onChange={(level) => update({ level })}
          options={[
            { value: "beginner", label: "Principiante", sub: "Menos de 6 meses" },
            { value: "intermediate", label: "Intermedio", sub: "De 6 meses a 2 años" },
            { value: "advanced", label: "Avanzado", sub: "Más de 2 años, con técnica sólida" },
          ]}
        />
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-fg-soft">¿Dónde entrenas?</span>
        <Tiles
          tall
          label="Lugar"
          columns={3}
          value={answers.place}
          onChange={(place) => update({ place })}
          options={PLACES.map((p) => ({
            value: p.value,
            label: <><Icon name={p.icon} size={22} /><span className="text-[13px]">{p.text}</span></>,
          }))}
        />
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-fg-soft">Tiempo por sesión</span>
        <Tiles
          label="Minutos por sesión"
          columns={4}
          value={answers.sessionMinutes}
          onChange={(minutes) => update({ sessionMinutes: minutes as SessionMinutes })}
          options={[45, 60, 75, 90].map((n) => ({ value: n, label: n === 90 ? "90+ min" : `${n} min` }))}
        />
      </div>
      <Link href={isSupabaseConfigured ? "/onboarding/cuenta" : "/onboarding/plan"} className={`${buttonStyles.primary} mt-auto`}>
        Crear mi plan
      </Link>
    </Screen>
  );
}
