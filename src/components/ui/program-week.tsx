const DAYS = ["L", "M", "X", "J", "V", "S", "D"];

/** Semana tipo de un programa, de lunes a domingo. */
export function ProgramWeek({ week }: { week: (string | null)[] }) {
  return (
    <ul className="grid grid-cols-7 gap-1.5">
      {week.map((name, i) => (
        <li key={i} className="flex flex-col items-center gap-1.5">
          <span className="text-[11px] font-semibold text-fg-dim">{DAYS[i]}</span>
          {name ? (
            <span className="flex h-8.5 w-full items-center justify-center rounded-[11px] bg-done text-[10px] font-bold text-ink">{name}</span>
          ) : (
            <span className="h-8.5 w-full rounded-[11px] border-[1.5px] border-dashed border-dash">
              <span className="sr-only">Descanso</span>
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
