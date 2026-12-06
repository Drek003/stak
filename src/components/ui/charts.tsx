// Gráficas del diseño en SVG y divs, sin librería (RNF-02).

const WIDTH = 320;

/** Línea con punto final y, opcionalmente, línea de meta discontinua. */
export function LineChart({ values, goal, height = 90, label, area }: {
  values: number[]; goal?: number | null; height?: number; label: string; area?: boolean;
}) {
  const all = goal ? [...values, goal] : values;
  const min = Math.min(...all);
  const span = Math.max(...all) - min || 1;
  const x = (i: number) => (values.length === 1 ? WIDTH - 6 : 6 + (i * (WIDTH - 12)) / (values.length - 1));
  const y = (v: number) => height - 8 - ((v - min) / span) * (height - 16);
  const points = values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  return (
    <svg viewBox={`0 0 ${WIDTH} ${height}`} className="block w-full" role="img" aria-label={label} preserveAspectRatio="none" style={{ height }}>
      {goal ? <line x1="0" x2={WIDTH} y1={y(goal)} y2={y(goal)} stroke="#48484d" strokeWidth="1.5" strokeDasharray="5 6" /> : null}
      {area && values.length > 1 && <polygon points={`${x(0)},${height} ${points} ${x(values.length - 1)},${height}`} fill="#3a3a3f" />}
      {values.length > 1 && <polyline points={points} fill="none" stroke="#f5f5f7" strokeWidth="2.2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />}
      {values.length > 0 && !area && <circle cx={x(values.length - 1)} cy={y(values.at(-1)!)} r="4.5" fill="#0a84ff" />}
    </svg>
  );
}

export interface Bar {
  label: string;
  value: number;
  /** Texto sobre la barra. */
  text?: string;
  highlight?: boolean;
}

export function BarChart({ bars, height = 130, label, accent = "bg-fg", min = 0 }: {
  bars: Bar[]; height?: number; label: string; accent?: string; min?: number;
}) {
  const max = Math.max(...bars.map((b) => b.value), min + 1);
  const dense = bars.length > 13;
  const every = Math.ceil(bars.length / 7);
  return (
    <ul className={`flex items-end ${dense ? "gap-px" : "gap-1.5"}`} aria-label={label}>
      {bars.map((b, i) => (
        <li key={i} className="flex min-w-0 flex-1 flex-col items-center gap-1">
          <span className="flex w-full flex-col items-center justify-end gap-1" style={{ height }}>
            {b.text && !dense && <span className="text-[10px] font-semibold text-fg-soft">{b.text}</span>}
            {b.value > 0 && (
              <span className={`w-full ${dense ? "rounded-sm" : "rounded-lg"} ${b.highlight ? accent : "bg-raised"}`} style={{ height: Math.max(4, ((b.value - min) / (max - min)) * (height - 18)) }} />
            )}
          </span>
          <span aria-hidden className="h-3.5 text-[10px] whitespace-nowrap text-fg-dim">{!dense || (bars.length - 1 - i) % every === 0 ? b.label : ""}</span>
          <span className="sr-only">{`${b.label}: ${Math.round(b.value)}`}</span>
        </li>
      ))}
    </ul>
  );
}
