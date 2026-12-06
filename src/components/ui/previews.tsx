import type { Gear } from "@/lib/catalog/labels";

// Dibujos propios (sin imágenes de terceros) para los filtros: un muñeco con el músculo resaltado
// y un icono por tipo de equipo.

const BODY = "#d4d4d8";
const HIGHLIGHT = "#1f7bff";
const INK = "#3f3f46";

type Shape =
  | ["e", number, number, number, number] // elipse: cx, cy, rx, ry
  | ["r", number, number, number, number] // rectángulo: x, y, ancho, alto
  | ["p", string]; // trazo libre

const pair = (cx: number, cy: number, rx: number, ry: number): Shape[] => [
  ["e", 100 - cx, cy, rx, ry],
  ["e", cx, cy, rx, ry],
];

const MUSCLE: Record<string, { back?: boolean; shapes: Shape[] }> = {
  pectorals: { shapes: pair(43, 32, 6.5, 5) },
  "serratus anterior": { shapes: pair(38, 44, 2.5, 5) },
  delts: { shapes: pair(30, 27, 5.5, 5.5) },
  biceps: { shapes: pair(27, 38, 4, 8) },
  forearms: { shapes: pair(24, 58, 3.5, 10) },
  abs: { shapes: [["r", 44.5, 40, 11, 18]] },
  quads: { shapes: pair(42, 76, 6, 15) },
  adductors: { shapes: pair(47.5, 72, 2.5, 10) },
  abductors: { shapes: pair(36, 70, 2.5, 10) },
  triceps: { back: true, shapes: pair(27, 38, 4, 8) },
  traps: { back: true, shapes: [["p", "M50 19 L38 27 L50 40 L62 27 Z"]] },
  "levator scapulae": { back: true, shapes: pair(45, 21, 2.5, 3.5) },
  "upper back": { back: true, shapes: [["r", 40, 29, 20, 8]] },
  lats: { back: true, shapes: pair(40, 46, 5, 10) },
  spine: { back: true, shapes: [["r", 46.5, 46, 7, 17]] },
  glutes: { back: true, shapes: pair(43, 67, 7, 6) },
  hamstrings: { back: true, shapes: pair(42, 82, 6, 11) },
  calves: { back: true, shapes: pair(41, 101, 4.5, 8.5) },
};

const draw = (s: Shape, i: number, fill: string) =>
  s[0] === "e" ? <ellipse key={i} cx={s[1]} cy={s[2]} rx={s[3]} ry={s[4]} fill={fill} />
  : s[0] === "r" ? <rect key={i} x={s[1]} y={s[2]} width={s[3]} height={s[4]} rx={3} fill={fill} />
  : <path key={i} d={s[1]} fill={fill} />;

const SILHOUETTE: Shape[] = [
  ["e", 50, 10, 7.5, 8], ["r", 46, 16, 8, 8],
  ["p", "M33 24 Q50 19 67 24 L65 58 Q50 64 35 58 Z"],
  ...pair(27, 38, 5, 15), ...pair(24, 58, 4, 12), ...pair(42, 78, 8, 19), ...pair(41, 101, 5, 9),
];

const frame = "flex size-11 flex-none items-center justify-center overflow-hidden rounded-full bg-white";

/** Muñeco visto de frente o de espalda con el músculo resaltado. */
export function MusclePreview({ muscle }: { muscle: string }) {
  if (muscle === "cardiovascular system") {
    return (
      <span aria-hidden className={frame}>
        <svg viewBox="0 0 24 24" className="size-7"><path fill={HIGHLIGHT} d="M12 21s-7-4.5-9.5-9C.8 8.5 3 5 6.5 5c2 0 3.7 1 5.5 3 1.8-2 3.5-3 5.5-3 3.5 0 5.7 3.5 4 7-2.5 4.5-9.5 9-9.5 9z" /></svg>
      </span>
    );
  }
  const spec = MUSCLE[muscle];
  return (
    <span aria-hidden className={frame}>
      <svg viewBox="12 0 76 112" className="h-9">
        {SILHOUETTE.map((s, i) => draw(s, i, BODY))}
        {spec?.shapes.map((s, i) => draw(s, i, HIGHLIGHT))}
      </svg>
    </span>
  );
}

const line = { fill: "none", stroke: INK, strokeWidth: 2.6, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const GEAR: Record<Gear, React.ReactNode> = {
  body_weight: <><circle cx="24" cy="9" r="4" {...line} /><path {...line} d="M24 15v14M24 19l-9 6M24 19l9 6M24 29l-6 13M24 29l6 13" /></>,
  dumbbell: <path {...line} d="M8 19v10M14 14v20M34 14v20M40 19v10M14 24h20" />,
  barbell: <path {...line} d="M3 24h42M9 11v26M15 16v16M33 16v16M39 11v26" />,
  ez_barbell: <path {...line} d="M4 27h9l5-7 6 9 6-9 5 7h9M7 15v24M41 15v24" />,
  cable: <><circle cx="24" cy="13" r="6" {...line} /><path {...line} d="M24 4v3M24 19v17M16 38h16" /></>,
  machine: <path {...line} d="M7 6h10v36H7zM7 15h10M7 24h10M7 33h10M17 20h24M24 31h16v11H24" />,
  smith: <path {...line} d="M12 5v38M36 5v38M6 20h36M6 15v10M42 15v10" />,
  kettlebell: <><circle cx="24" cy="30" r="11" {...line} /><path {...line} d="M16 22c-1-14 17-14 16 0" /></>,
  band: <path {...line} strokeWidth={3.4} d="M4 30c6-16 10 14 20 0s14 14 20-2" />,
  weighted: <><circle cx="24" cy="24" r="16" {...line} /><circle cx="24" cy="24" r="4" {...line} /></>,
  stability_ball: <><circle cx="24" cy="24" r="17" {...line} /><path {...line} d="M12 19c4-5 10-7 16-6" /></>,
  medicine_ball: <><circle cx="24" cy="24" r="16" {...line} /><path {...line} d="M8 24h32M24 8c-9 9-9 23 0 32M24 8c9 9 9 23 0 32" /></>,
  bosu: <path {...line} d="M6 33a18 18 0 0 1 36 0zM4 38h40" />,
  assisted: <path {...line} d="M8 9h32M17 9v9M31 9v9M24 41V25M17 31l7-7 7 7" />,
  sled: <path {...line} d="M7 37h34M11 37l5-20h22l-4 20M16 17l-4-8" />,
  rope: <path {...line} strokeWidth={3.4} d="M5 15c8 7 11-7 19 0s11 7 19 0M5 31c8 7 11-7 19 0s11 7 19 0" />,
  roller: <path {...line} d="M10 16h28a8 8 0 0 1 0 16H10a8 8 0 0 1 0-16zM3 24h5M40 24h5" />,
  other: <><circle cx="12" cy="24" r="2.6" fill={INK} /><circle cx="24" cy="24" r="2.6" fill={INK} /><circle cx="36" cy="24" r="2.6" fill={INK} /></>,
};

export function GearPreview({ gear }: { gear: Gear }) {
  return (
    <span aria-hidden className={frame}>
      <svg viewBox="0 0 48 48" className="size-7">{GEAR[gear]}</svg>
    </span>
  );
}
