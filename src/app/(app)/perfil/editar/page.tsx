"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { OptionCards, Segmented, Tiles } from "@/components/ui/choices";
import { FormHeader, useBack } from "@/components/ui/kit";
import { Screen } from "@/components/ui/screen";
import { StepperCard } from "@/components/ui/stepper";
import { withParams } from "@/components/with-params";
import { updateProfile, updateSettings } from "@/lib/data/actions";
import { useData } from "@/lib/data/store";
import { addDays } from "@/lib/domain/dates";
import type { SessionMinutes } from "@/lib/domain/types";
import { cmToIn, formatHeight, inToCm } from "@/lib/domain/units";
import { useToday } from "@/lib/hooks";

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const DAY_MS = 86_400_000;
const Label = ({ children }: { children: React.ReactNode }) => <span className="text-sm font-semibold text-fg-soft">{children}</span>;

// Las mismas piezas del onboarding, en modo edición (RF-M2-07).
function EditProfile() {
  const goalStep = useSearchParams().get("paso") === "objetivo";
  const back = useBack("/perfil");
  const data = useData();
  const today = useToday();
  const { profile, settings } = data;
  const initialAge = profile.birthDate ? Math.floor((Date.parse(today) - Date.parse(profile.birthDate)) / (365.25 * DAY_MS)) : 24;
  const [draft, setDraft] = useState(profile);
  const [age, setAge] = useState(clamp(initialAge, 13, 100));
  const [units, setUnits] = useState(settings.units);
  const set = (changes: Partial<typeof draft>) => setDraft((d) => ({ ...d, ...changes }));
  const metric = units === "metric";

  const stepHeight = (d: number) =>
    setDraft((now) => ({
      ...now,
      heightCm: clamp(metric ? Math.round(now.heightCm) + d : Math.round(inToCm(Math.round(cmToIn(now.heightCm)) + d) * 100) / 100, 100, 250),
    }));

  const save = () => {
    const birthDate = age === initialAge ? profile.birthDate : addDays(today, -Math.round(age * 365.25));
    const next = { ...draft, name: draft.name?.trim() || null, birthDate };
    if (JSON.stringify(next) !== JSON.stringify(profile)) updateProfile(next);
    if (units !== settings.units) updateSettings({ units });
    back();
  };

  if (goalStep) {
    return (
      <Screen>
        <FormHeader title="Objetivo" onCancel={back} onSave={save} />
        <OptionCards
          compact
          label="Objetivo"
          value={draft.goal}
          onChange={(goal) => set({ goal })}
          options={[
            { value: "muscle", label: "Ganar músculo", sub: "Hipertrofia · 8–12 reps · más volumen" },
            { value: "strength", label: "Ganar fuerza", sub: "Básicos pesados · 3–6 reps" },
            { value: "fat_loss", label: "Perder grasa", sub: "Fuerza + cardio · déficit calórico" },
            { value: "maintain", label: "Mantenerme en forma", sub: "Rutinas cortas y constantes" },
          ]}
        />
        <div className="flex flex-col gap-2">
          <Label>Días por semana</Label>
          <Tiles
            label="Días por semana"
            columns={5}
            value={draft.daysPerWeek}
            onChange={(daysPerWeek) => set({ daysPerWeek })}
            options={[3, 4, 5, 6, 7].map((n) => ({ value: n, label: <span className="text-[17px]">{n}</span> }))}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label>Experiencia</Label>
          <Tiles
            label="Experiencia"
            columns={3}
            value={draft.level}
            onChange={(level) => set({ level })}
            options={[{ value: "beginner", label: "Principiante" }, { value: "intermediate", label: "Intermedio" }, { value: "advanced", label: "Avanzado" }]}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label>¿Dónde entrenas?</Label>
          <Tiles
            label="Lugar"
            columns={3}
            value={draft.place}
            onChange={(place) => set({ place })}
            options={[{ value: "gym", label: "Gimnasio" }, { value: "basic_gym", label: "Gym básico" }, { value: "home", label: "En casa" }]}
          />
        </div>
        <div className="flex flex-col gap-2">
          <Label>Tiempo por sesión</Label>
          <Tiles
            label="Minutos por sesión"
            columns={4}
            value={draft.sessionMinutes}
            onChange={(minutes) => set({ sessionMinutes: minutes as SessionMinutes })}
            options={[45, 60, 75, 90].map((n) => ({ value: n, label: n === 90 ? "90+ min" : `${n} min` }))}
          />
        </div>
        <p className="text-xs leading-[1.45] text-fg-dim">
          Tu programa y tus rutinas no se cambian solos. Si quieres otro programa, actívalo en Rutinas → Programas.
        </p>
      </Screen>
    );
  }

  return (
    <Screen>
      <FormHeader title="Editar perfil" onCancel={back} onSave={save} />
      <label className="flex flex-col gap-2">
        <Label>Nombre</Label>
        <input
          value={draft.name ?? ""}
          maxLength={60}
          autoComplete="name"
          onChange={(e) => set({ name: e.target.value })}
          placeholder="Cómo te llamas"
          className="h-13 rounded-2xl bg-card px-4 text-base outline-none placeholder:text-fg-dim focus:outline-2 focus:outline-accent"
        />
      </label>
      <div className="flex items-center justify-between">
        <Label>Unidades</Label>
        <Segmented
          label="Unidades"
          value={units}
          onChange={setUnits}
          options={[{ value: "imperial", label: "lbs / ft" }, { value: "metric", label: "kg / cm" }]}
        />
      </div>
      <div className="flex flex-col gap-2.5">
        <StepperCard label="Edad" name="edad" value={String(age)} unit="años" onStep={(d) => setAge((a) => clamp(a + d, 13, 100))} />
        <StepperCard
          label="Altura"
          name="altura"
          value={metric ? String(Math.round(draft.heightCm)) : formatHeight(draft.heightCm, "imperial")}
          unit={metric ? "cm" : ""}
          onStep={stepHeight}
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label>Sexo</Label>
        <Tiles
          label="Sexo"
          columns={3}
          value={draft.sex}
          onChange={(sex) => set({ sex })}
          options={[{ value: "male", label: "Hombre" }, { value: "female", label: "Mujer" }, { value: "other", label: "Otro" }]}
        />
      </div>
      <p className="text-xs text-fg-dim">El peso se actualiza en Perfil → Peso corporal.</p>
    </Screen>
  );
}

export default withParams(EditProfile);
