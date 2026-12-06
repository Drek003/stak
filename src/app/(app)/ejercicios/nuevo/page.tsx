"use client";

import * as RadioGroup from "@radix-ui/react-radio-group";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { Chips, FormHeader, useBack } from "@/components/ui/kit";
import { Screen } from "@/components/ui/screen";
import { withParams } from "@/components/with-params";
import { useExercises } from "@/lib/catalog";
import { EQUIPMENT, EQUIPMENT_LABEL, GROUP_LABEL, GROUPS, TRACKING_LABEL } from "@/lib/catalog/labels";
import { normalize } from "@/lib/catalog/search";
import { saveExercise, saveNote } from "@/lib/data/actions";
import { newId } from "@/lib/data/id";
import { useData } from "@/lib/data/store";
import type { Equipment, MuscleGroup, Tracking } from "@/lib/data/types";

const TRACKING = Object.keys(TRACKING_LABEL) as Tracking[];

function ExerciseForm() {
  const router = useRouter();
  const params = useSearchParams();
  const back = useBack("/ejercicios");
  const data = useData();
  const { list } = useExercises();
  const editing = data.exercises.find((e) => e.id === params.get("id"));

  const [name, setName] = useState(editing?.name ?? params.get("nombre") ?? "");
  const [group, setGroup] = useState<MuscleGroup>(editing?.group ?? "chest");
  const [equipment, setEquipment] = useState<Equipment>(editing?.equipment ?? "barbell");
  const [tracking, setTracking] = useState<Tracking>(editing?.tracking ?? "weight_reps");
  const [note, setNote] = useState(editing ? (data.notes[editing.id] ?? "") : "");
  const [error, setError] = useState<string | null>(null);

  const save = () => {
    const clean = name.trim().replace(/\s+/g, " ");
    if (!clean) return setError("Escribe un nombre.");
    // CA-M3-02: tampoco puede llamarse como uno del catálogo.
    if (list.some((e) => e.key !== editing?.id && normalize(e.name) === normalize(clean))) {
      return setError("Ya hay un ejercicio con ese nombre.");
    }
    const id = editing?.id ?? newId();
    saveExercise({ id, name: clean, group, equipment, tracking, archivedAt: null });
    saveNote(id, note);
    if (editing) back();
    else router.replace(`/ejercicios/detalle?id=${id}`);
  };

  return (
    <Screen className="!gap-4 !px-4">
      <FormHeader title={editing ? "Editar ejercicio" : "Nuevo ejercicio"} onCancel={back} onSave={save} />
      <label className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-fg-soft">Nombre</span>
        <input
          value={name}
          maxLength={80}
          onChange={(e) => {
            setName(e.target.value);
            setError(null);
          }}
          aria-invalid={Boolean(error)}
          placeholder="Ej. Press en máquina Smith"
          className="h-13 rounded-2xl bg-card px-4 text-base outline-none placeholder:text-fg-dim focus:outline-2 focus:outline-accent"
        />
        {error && <span role="alert" className="text-[13px] text-danger">{error}</span>}
      </label>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-fg-soft">Músculo principal</span>
        <Chips label="Músculo principal" value={group} onChange={setGroup} options={GROUPS.map((g) => ({ value: g, label: GROUP_LABEL[g] }))} />
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-fg-soft">Equipo</span>
        <Chips label="Equipo" value={equipment} onChange={setEquipment} options={EQUIPMENT.map((e) => ({ value: e, label: EQUIPMENT_LABEL[e] }))} />
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-fg-soft">Qué registras</span>
        <RadioGroup.Root aria-label="Qué registras" value={tracking} onValueChange={(v) => setTracking(v as Tracking)} className="grid grid-cols-2 gap-2">
          {TRACKING.map((t) => (
            <RadioGroup.Item key={t} value={t} className="h-13 cursor-pointer rounded-2xl border-2 border-line bg-card text-sm font-semibold data-[state=checked]:border-accent data-[state=checked]:bg-selected">
              {TRACKING_LABEL[t]}
            </RadioGroup.Item>
          ))}
        </RadioGroup.Root>
      </div>
      <label className="flex flex-col gap-2">
        <span className="text-sm font-semibold text-fg-soft">Notas de técnica (opcional)</span>
        <textarea
          value={note}
          maxLength={1000}
          rows={4}
          onChange={(e) => setNote(e.target.value)}
          placeholder="Agarre, ángulo del banco, señales..."
          className="rounded-2xl bg-card px-4 py-3 text-base outline-none placeholder:text-fg-dim focus:outline-2 focus:outline-accent"
        />
      </label>
    </Screen>
  );
}

export default withParams(ExerciseForm);
