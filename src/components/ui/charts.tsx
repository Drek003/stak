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

export interface TrendSeries {
  label: string;
  color: string;
  /** x = día (cualquier origen, solo importa la escala); y = valor. Ordenados por x. */
  points: { x: number; y: number; text: string }[];
}

/**
 * Evolución en el tiempo de una o dos series: los puntos se ubican por fecha (no por índice),
 * así un hueco sin registros se ve como hueco. Las líneas van en SVG y los puntos en HTML
 * para que no se deformen al estirar el ancho.
 */
export function TrendChart({ series, xMin, xMax, startLabel, endLabel, format, height = 150, label }: {
  series: TrendSeries[]; xMin: number; xMax: number; startLabel: string; endLabel: string;
  format: (value: number) => string; height?: number; label: string;
}) {
  const ys = series.flatMap((s) => s.points.map((p) => p.y));
  if (!ys.length) return null;
  const lo = Math.min(...ys);
  const hi = Math.max(...ys);
  const room = (hi - lo || Math.max(1, hi * 0.02)) * 0.15;
  const yMin = lo - room;
  const yMax = hi + room;
  const px = (x: number) => 4 + (xMax === xMin ? 92 : ((x - xMin) / (xMax - xMin)) * 92);
  const py = (y: number) => 6 + (1 - (y - yMin) / (yMax - yMin)) * 88;
  return (
    <figure aria-label={label} className="m-0">
      <div className="flex gap-2" style={{ height }}>
        <div aria-hidden className="flex w-10 flex-none flex-col justify-between text-right text-[10px] text-fg-dim">
          <span>{format(yMax)}</span>
          <span>{format(yMin)}</span>
        </div>
        <div className="relative flex-1">
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 size-full">
            {[6, 50, 94].map((y) => <line key={y} x1="0" x2="100" y1={y} y2={y} stroke="#2c2c30" strokeWidth="1" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />)}
            {series.map((s) => s.points.length > 1 && (
              <polyline key={s.label} points={s.points.map((p) => `${px(p.x)},${py(p.y)}`).join(" ")} fill="none" stroke={s.color} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
            ))}
          </svg>
          {series.map((s) => s.points.map((p, i) => (
            <span
              key={`${s.label}-${i}`}
              aria-hidden
              className={`absolute -translate-x-1/2 -translate-y-1/2 rounded-full ${i === s.points.length - 1 ? "size-3 ring-2 ring-card" : "size-1.5"}`}
              style={{ left: `${px(p.x)}%`, top: `${py(p.y)}%`, background: s.color }}
            />
          )))}
        </div>
      </div>
      <div aria-hidden className="mt-1 flex justify-between pl-12 text-[10px] text-fg-dim">
        <span>{startLabel}</span>
        <span>{endLabel}</span>
      </div>
      {series.length > 1 && (
        <figcaption aria-hidden className="mt-2 flex justify-center gap-4 text-xs text-fg-muted">
          {series.map((s) => (
            <span key={s.label} className="flex items-center gap-1.5">
              <span className="size-2 rounded-full" style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
        </figcaption>
      )}
      <ul className="sr-only">
        {series.flatMap((s) => s.points.map((p, i) => <li key={`${s.label}-${i}`}>{`${s.label}: ${p.text}`}</li>))}
      </ul>
    </figure>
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
