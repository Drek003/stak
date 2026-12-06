"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { NumberField } from "@/components/number-field";
import { BarChart } from "@/components/ui/charts";
import { Icon } from "@/components/ui/icon";
import { Segmented } from "@/components/ui/choices";
import { card, Chips, PageHeader, roundButton } from "@/components/ui/kit";
import { buttonStyles, Screen } from "@/components/ui/screen";
import { Sheet } from "@/components/ui/sheet";
import { withParams } from "@/components/with-params";
import { MEASUREMENT_LABEL, MEASUREMENT_PARTS } from "@/lib/catalog/labels";
import { deleteMeasurement, saveMeasurement } from "@/lib/data/actions";
import { newId } from "@/lib/data/id";
import { useData } from "@/lib/data/store";
import type { Measurement, MeasurementType } from "@/lib/data/types";
import { measurementChange, measurementsOf, monthlyMeasurements } from "@/lib/domain/body";
import { monthName, relativeDate, signed } from "@/lib/domain/format";
import type { LengthUnit } from "@/lib/domain/types";
import { displayLength, round1, toCm } from "@/lib/domain/units";
import { useToday } from "@/lib/hooks";

const TYPES = Object.keys(MEASUREMENT_LABEL) as MeasurementType[];
/** Punto de partida cuando aún no hay medidas, en cm. */
const START: Record<MeasurementType, number> = {
  neck: 38, chest: 100, shoulders: 115, waist: 82, hips: 96,
  biceps_l: 33, biceps_r: 33, forearm_l: 28, forearm_r: 28, thigh_l: 57, thigh_r: 57, calf_l: 38, calf_r: 38,
};
const LIMIT: Record<LengthUnit, number> = { in: 120, cm: 300 };
const SIDES = [{ value: "0", label: "Izquierdo" }, { value: "1", label: "Derecho" }];

/** − valor + con paso de 0,1 pulgadas o 0,5 cm; también se puede escribir. */
function ValueStepper({ value, unit, label, onChange }: { value: number | null; unit: LengthUnit; label: string; onChange: (v: number | null) => void }) {
  const step = unit === "in" ? 0.1 : 0.5;
  const move = (direction: 1 | -1) => onChange(Math.max(step, round1((value ?? 0) + direction * step)));
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label="Bajar" onClick={() => move(-1)} className={`${roundButton} bg-surface`}><Icon name="minus" /></button>
      <NumberField label={label} value={value} max={LIMIT[unit]} onChange={(v) => onChange(v === null ? null : round1(v))} className="!h-12 !text-2xl" />
      <span className="text-sm text-fg-dim">{unit}</span>
      <button type="button" aria-label="Subir" onClick={() => move(1)} className={`${roundButton} bg-surface`}><Icon name="plus" /></button>
    </div>
  );
}

function Measurements() {
  const router = useRouter();
  const param = useSearchParams().get("tipo");
  const type = TYPES.includes(param as MeasurementType) ? (param as MeasurementType) : "chest";
  const data = useData();
  const today = useToday();
  const unit = data.settings.lengthUnit;
  const part = MEASUREMENT_PARTS.find((p) => p.types.includes(type))!;
  const side = part.types.indexOf(type);
  const otherType = part.types.length === 2 ? part.types[1 - side] : null;
  const other = otherType ? measurementsOf(data.measurements, otherType).at(-1) : undefined;
  const records = measurementsOf(data.measurements, type);
  const current = records.at(-1);
  const change = measurementChange(data.measurements, type, today);
  const months = monthlyMeasurements(data.measurements, type, today);
  const shown = months.flatMap((m) => (m.valueCm === null ? [] : [displayLength(m.valueCm, unit)]));

  // El valor nuevo parte del último registrado de la medida elegida.
  const base = displayLength(current?.valueCm ?? START[type], unit);
  const [typed, setTyped] = useState<{ key: string; value: number | null } | null>(null);
  const key = `${type}-${unit}`;
  const draft = typed?.key === key ? typed.value : base;
  const [editing, setEditing] = useState<{ record: Measurement; value: number | null } | null>(null);

  const add = () => {
    if (!draft) return;
    const todays = records.find((r) => r.date === today);
    saveMeasurement({ id: todays?.id ?? newId(), type, valueCm: toCm(draft, unit), date: today });
    setTyped(null);
  };

  return (
    <Screen className="!gap-3 !px-4">
      <PageHeader title="Medidas" back="/perfil" />
      <Chips
        label="Zona del cuerpo"
        value={part.id}
        onChange={(id) => {
          const next = MEASUREMENT_PARTS.find((p) => p.id === id)!;
          // Al cambiar de zona se conserva el lado elegido.
          router.replace(`/medidas?tipo=${next.types[side] ?? next.types[0]}`, { scroll: false });
        }}
        options={MEASUREMENT_PARTS.map((p) => ({ value: p.id, label: p.label }))}
      />
      {part.types.length === 2 && (
        <div className="flex justify-center">
          <Segmented
            label="Lado"
            value={String(side)}
            onChange={(next) => router.replace(`/medidas?tipo=${part.types[Number(next)]}`, { scroll: false })}
            options={SIDES}
          />
        </div>
      )}

      <section className={`${card} flex-none px-4.5 py-4`}>
        <h2 className="text-sm text-fg-muted">{MEASUREMENT_LABEL[type]} · actual</h2>
        <p className="mt-1 flex items-baseline gap-2">
          <span className="text-[34px] leading-none font-extrabold">{current ? displayLength(current.valueCm, unit).toFixed(1) : "—"}</span>
          <span className="text-sm text-fg-dim">{unit}</span>
          {change !== null && (
            <span className="ml-auto text-[13px] font-semibold text-fg-soft">
              {signed(unit === "in" ? displayLength(change, unit) : change)} {unit} en 6 meses
            </span>
          )}
        </p>
        {otherType && (
          <p className="mt-2 text-xs text-fg-muted">
            {side === 0 ? "Derecho" : "Izquierdo"}: {other ? `${displayLength(other.valueCm, unit).toFixed(1)} ${unit}` : "sin registros"}
          </p>
        )}
        {shown.length > 0 && (
          <div className="mt-4">
            <BarChart
              label={`${MEASUREMENT_LABEL[type]} en los últimos 6 meses`}
              height={110}
              min={Math.min(...shown) * 0.9}
              bars={months.map((m, i) => {
                const value = m.valueCm === null ? 0 : displayLength(m.valueCm, unit);
                return {
                  label: monthName(Number(m.month.slice(5)) - 1).slice(0, 3),
                  value,
                  text: value ? String(value) : undefined,
                  highlight: i === months.length - 1,
                };
              })}
            />
          </div>
        )}
      </section>

      <section className={`${card} flex flex-none flex-col gap-3 px-4.5 py-4`}>
        <h2 className="text-sm font-bold">Nueva medición · {MEASUREMENT_LABEL[type]}</h2>
        <ValueStepper value={draft} unit={unit} label={`${MEASUREMENT_LABEL[type]} en ${unit}`} onChange={(value) => setTyped({ key, value })} />
        <button type="button" onClick={add} disabled={!draft} className={`${buttonStyles.primary} cursor-pointer !h-12 !text-[15px]`}>Guardar medición</button>
      </section>

      {records.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-[13px] font-medium text-fg-muted">Registros</h2>
          <ul className={`${card} divide-y divide-line px-4.5`}>
            {[...records].reverse().map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => setEditing({ record: r, value: displayLength(r.valueCm, unit) })} className="flex min-h-13 w-full cursor-pointer items-center gap-3">
                  <span className="flex-1 text-left text-sm font-semibold">{relativeDate(r.date, today)} {r.date.slice(0, 4) !== today.slice(0, 4) ? r.date.slice(0, 4) : ""}</span>
                  <span className="text-[15px] font-bold">{displayLength(r.valueCm, unit).toFixed(1)} {unit}</span>
                  <Icon name="chevron" size={15} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <Sheet open={editing !== null} onClose={() => setEditing(null)} title="Editar medición">
        {editing && (
          <>
            <ValueStepper value={editing.value} unit={unit} label={`Valor en ${unit}`} onChange={(value) => setEditing({ ...editing, value })} />
            <button
              type="button"
              disabled={!editing.value}
              onClick={() => {
                saveMeasurement({ ...editing.record, valueCm: toCm(editing.value!, unit) });
                setEditing(null);
              }}
              className={`${buttonStyles.primary} cursor-pointer`}
            >
              Guardar cambios
            </button>
            <button
              type="button"
              onClick={() => {
                deleteMeasurement(editing.record.id);
                setEditing(null);
              }}
              className={`${buttonStyles.ghost} cursor-pointer !text-danger`}
            >
              Eliminar registro
            </button>
          </>
        )}
      </Sheet>
    </Screen>
  );
}

export default withParams(Measurements);
