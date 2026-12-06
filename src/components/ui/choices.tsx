"use client";

import * as RadioGroup from "@radix-ui/react-radio-group";

interface Option<T extends string | number> {
  value: T;
  label: React.ReactNode;
  sub?: string;
}

interface Props<T extends string | number> {
  label: string;
  value: T;
  options: Option<T>[];
  onChange: (value: T) => void;
}

// Radix trabaja con cadenas; se traduce de vuelta al valor original.
function Group<T extends string | number>({
  label, value, options, onChange, className, children,
}: Props<T> & { className: string; children: (option: Option<T>) => React.ReactNode }) {
  return (
    <RadioGroup.Root
      aria-label={label}
      value={String(value)}
      onValueChange={(v) => onChange(options.find((o) => String(o.value) === v)!.value)}
      className={className}
    >
      {options.map(children)}
    </RadioGroup.Root>
  );
}

/** Píldora segmentada (selector de unidades). */
export function Segmented<T extends string>(props: Props<T>) {
  return (
    <Group {...props} className="flex gap-1 rounded-full bg-card p-1">
      {(o) => (
        <RadioGroup.Item
          key={o.value}
          value={o.value}
          className="h-9 cursor-pointer rounded-full px-4 text-[13px] font-semibold text-fg-muted data-[state=checked]:bg-raised data-[state=checked]:text-fg"
        >
          {o.label}
        </RadioGroup.Item>
      )}
    </Group>
  );
}

/** Rejilla de botones que se invierten al seleccionarse. */
export function Tiles<T extends string | number>({ columns, tall, ...props }: Props<T> & { columns: 3 | 4 | 5; tall?: boolean }) {
  const cols = { 3: "grid-cols-3", 4: "grid-cols-4", 5: "grid-cols-5" }[columns];
  return (
    <Group {...props} className={`grid gap-2 ${cols}`}>
      {(o) => (
        <RadioGroup.Item
          key={o.value}
          value={String(o.value)}
          className={`flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl bg-card text-sm font-bold text-fg-soft data-[state=checked]:bg-fg data-[state=checked]:text-ink ${tall ? "h-19" : "h-12"}`}
        >
          {o.label}
        </RadioGroup.Item>
      )}
    </Group>
  );
}

/** Tarjetas con título, descripción y círculo de selección. */
export function OptionCards<T extends string>({ compact, ...props }: Props<T> & { compact?: boolean }) {
  return (
    <Group {...props} className={`flex flex-col ${compact ? "gap-2" : "gap-2.5"}`}>
      {(o) => (
        <RadioGroup.Item
          key={o.value}
          value={o.value}
          className={`group flex cursor-pointer items-center gap-3.5 border-2 border-line bg-card text-left data-[state=checked]:border-accent data-[state=checked]:bg-selected ${compact ? "rounded-[18px] px-4 py-3" : "rounded-[22px] px-4.5 py-4"}`}
        >
          <span className="flex-1">
            <span className={`block font-bold ${compact ? "text-base" : "text-[17px]"}`}>{o.label}</span>
            <span className={`mt-0.5 block text-fg-muted ${compact ? "text-xs" : "text-[13px]"}`}>{o.sub}</span>
          </span>
          <span className="size-6 flex-none rounded-full border-2 border-dash group-data-[state=checked]:border-[7px] group-data-[state=checked]:border-accent group-data-[state=checked]:bg-fg" />
        </RadioGroup.Item>
      )}
    </Group>
  );
}
