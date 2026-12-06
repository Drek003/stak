"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Segmented } from "@/components/ui/choices";
import { Icon } from "@/components/ui/icon";
import { card, Chips, Toggle, useBack } from "@/components/ui/kit";
import { buttonStyles, Screen } from "@/components/ui/screen";
import { ConfirmSheet, Sheet } from "@/components/ui/sheet";
import { withParams } from "@/components/with-params";
import { deleteWeight, saveWeight } from "@/lib/data/actions";
import { newId } from "@/lib/data/id";
import { useData } from "@/lib/data/store";
import { weightInRange, WEIGHT_RANGE } from "@/lib/domain/body";
import { addDays, toLocalDate } from "@/lib/domain/dates";
import { dayName, relativeDate, shortDate, signed, time12 } from "@/lib/domain/format";
import type { LocalDate, Units } from "@/lib/domain/types";
import { displayWeight, toKg, weightUnit } from "@/lib/domain/units";
import { useToday } from "@/lib/hooks";

const KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", ",", "0", "⌫"];
const hhmm = (d: Date) => `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;

/** Aplica una tecla: hasta 3 enteros y un decimal (CA-M8-01). */
function press(text: string, key: string): string {
  if (key === "⌫") return text.slice(0, -1);
  if (key === ",") return text.includes(",") ? text : `${text || "0"},`;
  const [whole, decimal] = text.split(",");
  if (decimal !== undefined) return decimal.length ? text : text + key;
  if (whole.length >= 3) return text;
  return whole === "0" ? key : text + key;
}

const toNumber = (text: string) => Number(text.replace(",", ".")) || 0;
const toText = (value: number) => value.toFixed(1).replace(".", ",");

function RecordWeight() {
  const router = useRouter();
  const id = useSearchParams().get("id");
  const back = useBack("/peso");
  const data = useData();
  const today = useToday();
  const { timezone } = data.settings;
  const original = data.weights.find((w) => w.id === id);
  const reference = original ?? data.weights.at(-1);

  const [units, setUnits] = useState<Units>(data.settings.units);
  const [text, setText] = useState(() => (reference ? toText(displayWeight(reference.weightKg, data.settings.units)) : ""));
  // Valor sin redondear del número en pantalla; null cuando se está escribiendo. Así,
  // alternar lbs/kg o guardar sin tocar el número no lo redondea dos veces.
  const [exactKg, setExactKg] = useState<number | null>(reference?.weightKg ?? null);
  // La primera tecla sustituye el valor precargado.
  const [fresh, setFresh] = useState(true);
  const [date, setDate] = useState<LocalDate>(() => (original ? toLocalDate(new Date(original.measuredAt), timezone) : today));
  const [time, setTime] = useState(() => hhmm(original ? new Date(original.measuredAt) : new Date()));
  const [fasted, setFasted] = useState(original?.fasted ?? false);
  const [picking, setPicking] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const unit = weightUnit(units);
  const value = toNumber(text);
  const measuredAt = () => new Date(`${date}T${time}:00`).toISOString();
  const previous = data.weights.filter((w) => w.id !== original?.id && Date.parse(w.measuredAt) < Date.parse(measuredAt())).at(-1);
  const previousDate = previous && toLocalDate(new Date(previous.measuredAt), timezone);
  const since = previousDate
    ? previousDate === date
      ? "el registro anterior"
      : previousDate >= addDays(date, -6)
        ? previousDate === addDays(date, -1) ? "ayer" : `el ${dayName(previousDate)}`
        : `el ${shortDate(previousDate)}`
    : "";

  const type = (key: string) => {
    setError(null);
    setText((current) => press(fresh && key !== "⌫" ? "" : current, key));
    setFresh(false);
    setExactKg(null);
  };

  // El teclado del ordenador también sirve.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === "INPUT") return;
      if (/^\d$/.test(e.key)) type(e.key);
      else if (e.key === "," || e.key === ".") type(",");
      else if (e.key === "Backspace") type("⌫");
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const changeUnits = (next: Units) => {
    // CA-M8-03
    if (value) {
      const kg = exactKg ?? toKg(value, units);
      setExactKg(kg);
      setText(toText(displayWeight(kg, next)));
    }
    setUnits(next);
  };

  const days = [0, 1, 2, 3].map((n) => addDays(today, -n));
  if (original && !days.includes(date)) days.push(date);

  const save = () => {
    if (!weightInRange(value, units)) {
      return setError(`Escribe un peso entre ${WEIGHT_RANGE[units][0]} y ${WEIGHT_RANGE[units][1]} ${unit}.`);
    }
    if (Date.parse(measuredAt()) > Date.now() + 60_000) return setError("La hora no puede ser futura.");
    saveWeight({ id: original?.id ?? newId(), weightKg: exactKg ?? toKg(value, units), measuredAt: measuredAt(), fasted });
    if (original) back();
    else router.replace("/peso");
  };

  return (
    <Screen className="!gap-3 !px-4">
      <header className="grid grid-cols-[1fr_auto_1fr] items-center">
        <button type="button" onClick={back} className="h-11 cursor-pointer justify-self-start text-base text-fg-soft">Cancelar</button>
        <h1 className="text-[17px] font-bold">{original ? "Editar peso" : "Registrar peso"}</h1>
      </header>

      <div className="flex flex-col items-center gap-2 py-2">
        <output aria-live="polite" className="text-center">
          <span className="text-[64px] leading-none font-extrabold tracking-[-0.03em] tabular-nums">{text || "0"}</span>
          <span className="ml-2 text-lg text-fg-dim">{unit}</span>
        </output>
        <p className="h-5 text-sm text-fg-muted">
          {previous && value > 0 && `${signed(value - displayWeight(previous.weightKg, units)).replace(".", ",")} vs. ${since}`}
        </p>
        <Segmented label="Unidades" value={units} onChange={changeUnits} options={[{ value: "imperial", label: "lbs" }, { value: "metric", label: "kg" }]} />
      </div>

      <section className={`${card} flex-none divide-y divide-line px-4.5`}>
        <button type="button" onClick={() => setPicking(true)} className="flex min-h-13 w-full cursor-pointer items-center gap-2 text-[15px]">
          <span className="flex-1 text-left">Fecha</span>
          <span className="text-sm text-fg-muted">{relativeDate(date, today)} · {time12(time)}</span>
          <Icon name="chevron" size={16} />
        </button>
        <div className="flex min-h-13 items-center gap-2 text-[15px]">
          <label htmlFor="ayunas" className="flex-1">En ayunas</label>
          <Toggle id="ayunas" checked={fasted} onChange={setFasted} />
        </div>
      </section>

      {error && <p role="alert" className="text-center text-[13px] text-danger">{error}</p>}

      <div className="mt-auto grid grid-cols-3 gap-2">
        {KEYS.map((key) => (
          <button
            key={key}
            type="button"
            aria-label={key === "⌫" ? "Borrar" : key === "," ? "Coma decimal" : key}
            onClick={() => type(key)}
            className="h-14 cursor-pointer touch-manipulation rounded-2xl bg-card text-2xl font-semibold select-none active:bg-surface"
          >
            {key}
          </button>
        ))}
      </div>
      <button type="button" onClick={save} className={`${buttonStyles.primary} cursor-pointer`}>Guardar</button>
      {original && (
        <button type="button" onClick={() => setDeleting(true)} className={`${buttonStyles.ghost} cursor-pointer !text-danger`}>Eliminar registro</button>
      )}

      <Sheet open={picking} onClose={() => setPicking(false)} title="Fecha y hora">
        <Chips label="Día" value={date} onChange={setDate} options={days.map((d) => ({ value: d, label: relativeDate(d, today) }))} />
        <label className="flex items-center gap-3 text-sm">
          <span className="flex-1 text-fg-muted">Hora</span>
          <input type="time" value={time} onChange={(e) => e.target.value && setTime(e.target.value)} className="h-11 rounded-xl bg-surface px-3 text-base" />
        </label>
        <button type="button" onClick={() => setPicking(false)} className={`${buttonStyles.primary} cursor-pointer`}>Listo</button>
      </Sheet>
      <ConfirmSheet
        open={deleting}
        onClose={() => setDeleting(false)}
        title="¿Eliminar este registro?"
        description="No se puede deshacer."
        confirm="Eliminar registro"
        onConfirm={() => {
          if (original) deleteWeight(original.id);
          router.replace("/peso");
        }}
      />
    </Screen>
  );
}

export default withParams(RecordWeight);
