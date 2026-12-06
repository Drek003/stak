"use client";

import { useEffect, useState } from "react";

const parse = (text: string) => {
  const n = Number(text.replace(",", "."));
  return text.trim() && Number.isFinite(n) && n >= 0 ? n : null;
};

/** Segundos a "m:ss"; al escribir acepta "90" o "1:30". */
const timeText = (s: number) => `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, "0")}`;
const parseTime = (text: string) => {
  if (!text.includes(":")) return parse(text);
  const [m, s] = text.split(":").map((p) => Number(p || 0));
  return Number.isFinite(m) && Number.isFinite(s) ? m * 60 + s : null;
};

/** Campo numérico grande: conserva lo que se está escribiendo ("185." o "1:"). */
export function NumberField({ value, onChange, label, time, integer, max, className = "" }: {
  value: number | null;
  onChange: (value: number | null) => void;
  label: string;
  time?: boolean;
  integer?: boolean;
  max?: number;
  className?: string;
}) {
  const show = (v: number | null) => (v === null ? "" : time ? timeText(v) : String(v));
  const read = (text: string) => {
    const n = time ? parseTime(text) : parse(text);
    if (n === null) return null;
    const bounded = max !== undefined ? Math.min(n, max) : n;
    return integer || time ? Math.round(bounded) : bounded;
  };
  const [text, setText] = useState(() => show(value));

  // Solo pisa lo escrito si el valor cambió por fuera.
  useEffect(() => {
    setText((current) => (read(current) === value ? current : show(value)));
  }, [value]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <input
      aria-label={label}
      inputMode={integer ? "numeric" : time ? "text" : "decimal"}
      value={text}
      placeholder="—"
      onFocus={(e) => e.target.select()}
      onBlur={() => setText(show(value))}
      onChange={(e) => {
        const next = e.target.value.replace(time ? /[^\d:]/g : /[^\d.,]/g, "");
        setText(next);
        onChange(read(next));
      }}
      className={`h-11 w-full min-w-0 rounded-xl bg-surface text-center text-lg font-bold tabular-nums outline-none placeholder:text-fg-dim focus:outline-2 focus:outline-accent ${className}`}
    />
  );
}
