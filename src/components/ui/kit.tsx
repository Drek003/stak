"use client";

import * as RadioGroup from "@radix-ui/react-radio-group";
import * as Switch from "@radix-ui/react-switch";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon, type IconName } from "./icon";

export const card = "rounded-3xl border border-line bg-card";
export const roundButton = "flex size-11 flex-none cursor-pointer items-center justify-center rounded-full";

/** Vuelve atrás; si se entró directo (sin historial de la app), va a `fallback`. */
export function useBack(fallback = "/") {
  const router = useRouter();
  return () => (window.history.length > 1 ? router.back() : router.replace(fallback));
}

export function PageHeader({ title, back, children }: { title: string; back?: string; children?: React.ReactNode }) {
  const goBack = useBack(back);
  return (
    <header className="flex items-center gap-3">
      {back !== undefined && (
        <button type="button" onClick={goBack} aria-label="Volver" className={`${roundButton} bg-card`}>
          <Icon name="back" strokeWidth={2.2} />
        </button>
      )}
      {title ? (
        <h1 className={`min-w-0 flex-1 truncate font-extrabold tracking-[-0.02em] ${back === undefined ? "text-[32px]" : "text-[27px]"}`}>{title}</h1>
      ) : <span className="flex-1" />}
      {children}
    </header>
  );
}

/** Cabecera de formulario: Cancelar · título · Guardar. */
export function FormHeader({ title, onCancel, onSave, saveDisabled }: {
  title: string; onCancel: () => void; onSave?: () => void; saveDisabled?: boolean;
}) {
  return (
    <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
      <button type="button" onClick={onCancel} className="h-11 cursor-pointer justify-self-start text-base text-fg-soft">Cancelar</button>
      <h1 className="text-[17px] font-bold">{title}</h1>
      {onSave ? (
        <button type="button" onClick={onSave} disabled={saveDisabled} className="h-10 cursor-pointer justify-self-end rounded-full bg-fg px-4.5 text-[15px] font-semibold text-ink disabled:opacity-40">
          Guardar
        </button>
      ) : <span />}
    </header>
  );
}

export function IconLink({ href, icon, label, primary }: { href: string; icon: IconName; label: string; primary?: boolean }) {
  return (
    <Link href={href} aria-label={label} className={`${roundButton} ${primary ? "bg-fg text-ink" : "bg-card"}`}>
      <Icon name={icon} />
    </Link>
  );
}

export const SectionLabel = ({ children }: { children: React.ReactNode }) => (
  <h2 className="-mb-1.5 px-2 text-[13px] font-medium text-fg-muted">{children}</h2>
);

/** Píldoras de filtro o selección única que saltan de línea. */
export function Chips<T extends string | number>({ label, value, options, onChange }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (value: T) => void;
}) {
  return (
    <RadioGroup.Root
      aria-label={label}
      value={String(value)}
      onValueChange={(v) => onChange(options.find((o) => String(o.value) === v)!.value)}
      className="flex flex-wrap gap-2"
    >
      {options.map((o) => (
        <RadioGroup.Item key={o.value} value={String(o.value)} className="h-9 cursor-pointer rounded-full bg-card px-3.5 text-[13px] font-semibold text-fg-soft data-[state=checked]:bg-fg data-[state=checked]:text-ink">
          {o.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}

/** Selector segmentado a todo el ancho (rangos 1M, 3M…). */
export function Ranges<T extends string>({ label, value, options, onChange, className = "bg-card" }: {
  label: string; value: T; options: { value: T; label: string }[]; onChange: (value: T) => void; className?: string;
}) {
  return (
    <RadioGroup.Root aria-label={label} value={value} onValueChange={(v) => onChange(v as T)} className={`flex gap-1 rounded-full p-1 ${className}`}>
      {options.map((o) => (
        <RadioGroup.Item key={o.value} value={o.value} className="h-9 flex-1 cursor-pointer rounded-full text-[13px] font-semibold text-fg-muted data-[state=checked]:bg-raised data-[state=checked]:text-fg">
          {o.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}

export function Toggle({ checked, onChange, id, label }: { checked: boolean; onChange: (v: boolean) => void; id?: string; label?: string }) {
  return (
    <Switch.Root id={id} aria-label={label} checked={checked} onCheckedChange={onChange} className="h-8 w-13 flex-none cursor-pointer rounded-full bg-raised p-[3px] data-[state=checked]:bg-accent">
      <Switch.Thumb className="block size-6.5 rounded-full bg-fg transition-transform data-[state=checked]:translate-x-5" />
    </Switch.Root>
  );
}

export function Meter({ value, label, className = "bg-accent" }: { value: number; label: string; className?: string }) {
  return (
    <div role="progressbar" aria-label={label} aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100} className="h-2 overflow-hidden rounded-full bg-track">
      <div className={`h-full rounded-full ${className}`} style={{ width: `${Math.min(1, Math.max(0, value)) * 100}%` }} />
    </div>
  );
}

/** Tarjeta con filas separadas por líneas. */
export const Rows = ({ children }: { children: React.ReactNode }) => (
  <ul className={`${card} flex-none divide-y divide-line px-4.5`}>{children}</ul>
);

export function LinkRow({ href, label, value, onClick }: { href?: string; label: string; value?: string; onClick?: () => void }) {
  const content = (
    <>
      <span className="flex-1 text-left text-[15px]">{label}</span>
      <span className="text-sm text-fg-muted">{value}</span>
      <Icon name="chevron" size={16} />
    </>
  );
  const style = "flex min-h-13 w-full cursor-pointer items-center gap-2 text-fg";
  return <li>{href ? <Link href={href} className={style}>{content}</Link> : <button type="button" onClick={onClick} className={style}>{content}</button>}</li>;
}

export function Empty({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className={`${card} flex flex-col items-center gap-3 px-6 py-8 text-center`}>
      <h2 className="text-lg font-bold">{title}</h2>
      {text && <p className="text-sm leading-[1.45] text-fg-muted">{text}</p>}
      {children}
    </div>
  );
}

export const pill = "flex h-11 cursor-pointer items-center justify-center rounded-full bg-fg px-5 text-[15px] font-semibold text-ink";

export function Delta({ value, suffix = "%", digits = 0 }: { value: number | null; suffix?: string; digits?: number }) {
  if (value === null) return null;
  const sign = value > 0 ? "+" : value < 0 ? "−" : "";
  return <span className={`text-[13px] font-semibold ${value > 0 ? "text-success" : "text-fg-muted"}`}>{sign}{Math.abs(value).toFixed(digits)}{suffix}</span>;
}
