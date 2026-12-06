"use client";

import Link from "next/link";
import { Segmented, Tiles } from "@/components/ui/choices";
import { BackButton, buttonStyles, ProgressSteps, Screen, ScreenTitle } from "@/components/ui/screen";
import { StepperCard } from "@/components/ui/stepper";
import { cmToIn, displayWeight, formatHeight, inToCm, lbToKg, round1, weightUnit } from "@/lib/domain/units";
import { useOnboarding, type Answers } from "@/lib/store/onboarding";
import { useStep } from "@/lib/store/use-step";

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

// Cada paso se calcula sobre el valor actual del store (importante al mantener pulsado).
function step(change: (a: Answers) => Partial<Answers>) {
  const { answers, update } = useOnboarding.getState();
  update(change(answers));
}

const stepAge = (d: number) => step((a) => ({ age: clamp(a.age + d, 13, 100) }));

const stepHeight = (d: number) =>
  step((a) => ({
    heightCm: clamp(
      a.units === "imperial" ? inToCm(Math.round(cmToIn(a.heightCm)) + d) : Math.round(a.heightCm) + d,
      100,
      250,
    ),
  }));

// Rango válido de CA-M8-01: 50–700 lbs (23–318 kg).
const stepWeight = (d: number) =>
  step((a) => ({
    weightKg:
      a.units === "imperial"
        ? lbToKg(clamp(displayWeight(a.weightKg, "imperial") + d, 51, 700))
        : clamp(round1(a.weightKg + d * 0.5), 23, 318),
  }));

export default function Profile() {
  useStep("/onboarding/datos");
  const { answers, update, setStep } = useOnboarding();
  const metric = answers.units === "metric";

  return (
    <Screen>
      <div className="flex items-center gap-3">
        <BackButton href="/bienvenida" onClick={() => setStep(null)} />
        <ProgressSteps current={1} />
      </div>
      <ScreenTitle title="Cuéntanos sobre ti" subtitle="Lo usamos para estimar calorías, pesos iniciales y tu progreso." />
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold text-fg-soft">Unidades</span>
        <Segmented
          label="Unidades"
          value={answers.units}
          onChange={(units) => update({ units })}
          options={[{ value: "imperial", label: "lbs / ft" }, { value: "metric", label: "kg / cm" }]}
        />
      </div>
      <div className="flex flex-col gap-2.5">
        <StepperCard label="Edad" name="edad" value={String(answers.age)} unit="años" onStep={stepAge} />
        <StepperCard
          label="Altura"
          name="altura"
          value={metric ? String(Math.round(answers.heightCm)) : formatHeight(answers.heightCm, "imperial")}
          unit={metric ? "cm" : ""}
          onStep={stepHeight}
        />
        <StepperCard label="Peso actual" name="peso" value={String(displayWeight(answers.weightKg, answers.units))} unit={weightUnit(answers.units)} onStep={stepWeight} />
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-fg-soft">Sexo</span>
        <Tiles
          label="Sexo"
          columns={3}
          value={answers.sex}
          onChange={(sex) => update({ sex })}
          options={[{ value: "male", label: "Hombre" }, { value: "female", label: "Mujer" }, { value: "other", label: "Otro" }]}
        />
      </div>
      <Link href="/onboarding/objetivo" className={`${buttonStyles.primary} mt-auto`}>Continuar</Link>
    </Screen>
  );
}
