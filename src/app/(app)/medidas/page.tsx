"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { NumberField } from "@/components/number-field";
import { BarChart } from "@/components/ui/charts";
import { Icon } from "@/components/ui/icon";
import { card, Chips, PageHeader, roundButton } from "@/components/ui/kit";
import { buttonStyles, Screen } from "@/components/ui/screen";
import { Sheet } from "@/components/ui/sheet";
import { withParams } from "@/components/with-params";
import { MEASUREMENT_LABEL } from "@/lib/catalog/labels";
import { deleteMeasurement, saveMeasurement } from "@/lib/data/actions";
import { newId } from "@/lib/data/id";
import { useData } from "@/lib/data/store";
import type { Measurement, MeasurementType } from "@/lib/data/types";
import { measurementChange, measurementsOf, monthlyMeasurements } from "@/lib/domain/body";
import { monthName, relativeDate, signed } from "@/lib/domain/format";
import type { Units } from "@/lib/domain/types";
import { displayLength, lengthUnit, round1, toCm } from "@/lib/domain/units";
import { useToday } from "@/lib/hooks";

const TYPES = Object.keys(MEASUREMENT_LABEL) as MeasurementType[];
/** Punto de partida cuando aún no hay medidas, en cm. */
const START: Record<MeasurementType, number> = { chest: 100, arm: 35, waist: 82, thigh: 57, shoulders: 115, hips: 96 };
const LIMIT: Record<Units, number> = { imperial: 120, metric: 300 };

/** − valor + con paso de 0,1 pulgadas o 0,5 cm; también se puede escribir. */
function ValueStepper({ value, units, label, onChange }: { value: number | null; units: Units; label: string; onChange: (v: number | null) => void }) {
  const step = units === "imperial" ? 0.1 : 0.5;
  const move = (direction: 1 | -1) => onChange(Math.max(step, round1((value ?? 0) + direction * step)));
  return (
    <div className="flex items-center gap-2">
      <button type="button" aria-label="Bajar" onClick={() => move(-1)} className={`${roundButton} bg-surface`}><Icon name="minus" /></button>
      <NumberField label={label} value={value} max={LIMIT[units]} onChange={(v) => onChange(v === null ? null : round1(v))} className="!h-12 !text-2xl" />
      <span className="text-sm text-fg-dim">{lengthUnit(units)}</span>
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
  const { units } = data.settings;
  const unit = lengthUnit(units);
  const records = measurementsOf(data.measurements, type);
  const current = records.at(-1);
  const change = measurementChange(data.measurements, type, today);
  const months = monthlyMeasurements(data.measurements, type, today);
  const shown = months.flatMap((m) => (m.valueCm === null ? [] : [displayLength(m.valueCm, units)]));

  // El valor nuevo parte del último registrado de la medida elegida.
  const base = displayLength(current?.valueCm ?? START[type], units);
  const [typed, setTyped] = useState<{ key: string; value: number | null } | null>(null);
  const key = `${type}-${units}`;
  const draft = typed?.key === key ? typed.value : base;
  const [editing, setEditing] = useState<{ record: Measurement; value: number | null } | null>(null);

  const add = () => {
    if (!draft) return;
    const todays = records.find((r) => r.date === today);
    saveMeasurement({ id: todays?.id ?? newId(), type, valueCm: toCm(draft, units), date: today });
    setTyped(null);
  };

  return (
    <Screen className="!gap-3 !px-4">
      <PageHeader title="Medidas" back="/perfil" />
      <Chips
        label="Medida"
        value={type}
        onChange={(next) => router.replace(`/medidas?tipo=${next}`, { scroll: false })}
        options={TYPES.map((t) => ({ value: t, label: MEASUREMENT_LABEL[t] }))}
      />

      <section className={`${card} flex-none px-4.5 py-4`}>
        <h2 className="text-sm text-fg-muted">{MEASUREMENT_LABEL[type]} · actual</h2>
        <p className="mt-1 flex items-baseline gap-2">
          <span className="text-[34px] leading-none font-extrabold">{current ? displayLength(current.valueCm, units).toFixed(1) : "—"}</span>
          <span className="text-sm text-fg-dim">{unit}</span>
          {change !== null && (
            <span className="ml-auto text-[13px] font-semibold text-fg-soft">
              {signed(units === "imperial" ? displayLength(change, units) : change)} {unit} en 6 meses
            </span>
          )}
        </p>
        {shown.length > 0 && (
          <div className="mt-4">
            <BarChart
              label={`${MEASUREMENT_LABEL[type]} en los últimos 6 meses`}
              height={110}
              min={Math.min(...shown) * 0.9}
              bars={months.map((m, i) => {
                const value = m.valueCm === null ? 0 : displayLength(m.valueCm, units);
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
        <ValueStepper value={draft} units={units} label={`${MEASUREMENT_LABEL[type]} en ${unit}`} onChange={(value) => setTyped({ key, value })} />
        <button type="button" onClick={add} disabled={!draft} className={`${buttonStyles.primary} cursor-pointer !h-12 !text-[15px]`}>Guardar medición</button>
      </section>

      {records.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="px-1 text-[13px] font-medium text-fg-muted">Registros</h2>
          <ul className={`${card} divide-y divide-line px-4.5`}>
            {[...records].reverse().map((r) => (
              <li key={r.id}>
                <button type="button" onClick={() => setEditing({ record: r, value: displayLength(r.valueCm, units) })} className="flex min-h-13 w-full cursor-pointer items-center gap-3">
                  <span className="flex-1 text-left text-sm font-semibold">{relativeDate(r.date, today)} {r.date.slice(0, 4) !== today.slice(0, 4) ? r.date.slice(0, 4) : ""}</span>
                  <span className="text-[15px] font-bold">{displayLength(r.valueCm, units).toFixed(1)} {unit}</span>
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
            <ValueStepper value={editing.value} units={units} label={`Valor en ${unit}`} onChange={(value) => setEditing({ ...editing, value })} />
            <button
              type="button"
              disabled={!editing.value}
              onClick={() => {
                saveMeasurement({ ...editing.record, valueCm: toCm(editing.value!, units) });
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
