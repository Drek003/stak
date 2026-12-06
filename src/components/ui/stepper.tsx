"use client";

import { useEffect, useRef } from "react";

/** Un toque da un paso; mantener pulsado repite. */
function useHoldRepeat(action: () => void) {
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const repeated = useRef(false);
  const latest = useRef(action);
  latest.current = action;

  const stop = () => clearTimeout(timer.current);
  useEffect(() => stop, []);

  return {
    onPointerDown: () => {
      repeated.current = false;
      const tick = (delay: number) => {
        timer.current = setTimeout(() => {
          repeated.current = true;
          latest.current();
          tick(80);
        }, delay);
      };
      stop();
      tick(450);
    },
    onPointerUp: stop,
    onPointerLeave: stop,
    onPointerCancel: stop,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    // El clic cubre el toque y el teclado; tras repetir no suma otro paso.
    onClick: () => {
      if (!repeated.current) latest.current();
      repeated.current = false;
    },
  };
}

function StepButton({ label, symbol, action }: { label: string; symbol: string; action: () => void }) {
  return (
    <button type="button" aria-label={label} className="size-11 cursor-pointer touch-manipulation rounded-full bg-surface text-xl select-none" {...useHoldRepeat(action)}>
      {symbol}
    </button>
  );
}

export function StepperCard(props: {
  label: string;
  name: string;
  value: string;
  unit: string;
  onStep: (direction: 1 | -1) => void;
}) {
  return (
    <div className="flex items-center gap-2.5 rounded-[22px] border border-line bg-card py-3 pr-3 pl-4.5">
      <div className="flex-1">
        <div className="text-xs font-medium text-fg-muted">{props.label}</div>
        <output className="mt-0.5 block text-2xl font-bold tabular-nums">
          {props.value} <span className="text-sm font-medium text-fg-dim">{props.unit}</span>
        </output>
      </div>
      <StepButton label={`Bajar ${props.name}`} symbol="−" action={() => props.onStep(-1)} />
      <StepButton label={`Subir ${props.name}`} symbol="+" action={() => props.onStep(1)} />
    </div>
  );
}
