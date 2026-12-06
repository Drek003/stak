// Iconos tomados de los SVG del canvas de diseño.
const STROKE = {
  dumbbell: "M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12",
  back: "M15 6l-6 6 6 6",
  chevron: "M9 6l6 6-6 6",
  weight: "M8 8a4 4 0 0 1 8 0M6 9h12l1 11H5z",
  home: "M3 11l9-7 9 7M5 10v10h14V10",
  body: "M8 21v-7l-2-1 1-5h10l1 5-2 1v7M14 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0",
  search: "M17 11a6 6 0 1 1-12 0 6 6 0 0 1 12 0zM20 20l-4.5-4.5",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  close: "M6 6l12 12M18 6L6 18",
  check: "M5 12.5l4.5 4.5L19 7.5",
  down: "M6 9l6 6 6-6",
  up: "M6 15l6-6 6 6",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  grip: "M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01",
  clock: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0z",
  layers: "M12 4l9 5-9 5-9-5zM3 14l9 5 9-5",
  trophy: "M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4M12 14v4M8 20h8",
  gear: "M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0zM12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1",
} as const;

const FILL = {
  play: "M8 5.5v13l11-6.5z",
  bars: "M3 12.5A1.5 1.5 0 0 1 4.5 11h2A1.5 1.5 0 0 1 8 12.5v7A1.5 1.5 0 0 1 6.5 21h-2A1.5 1.5 0 0 1 3 19.5zM9.5 8.5A1.5 1.5 0 0 1 11 7h2a1.5 1.5 0 0 1 1.5 1.5v11A1.5 1.5 0 0 1 13 21h-2a1.5 1.5 0 0 1-1.5-1.5zM16 4.5A1.5 1.5 0 0 1 17.5 3h2A1.5 1.5 0 0 1 21 4.5v15a1.5 1.5 0 0 1-1.5 1.5h-2a1.5 1.5 0 0 1-1.5-1.5z",
  user: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM4 21a8 8 0 0 1 16 0z",
} as const;

export type IconName = keyof typeof STROKE | keyof typeof FILL;

export function Icon({ name, size = 20, strokeWidth = 2 }: { name: IconName; size?: number; strokeWidth?: number }) {
  const filled = name in FILL;
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke={filled ? "none" : "currentColor"}
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={filled ? FILL[name as keyof typeof FILL] : STROKE[name as keyof typeof STROKE]} />
    </svg>
  );
}
