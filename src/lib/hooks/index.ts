"use client";

import { useEffect, useState } from "react";
import { today } from "@/lib/data/actions";
import { useData } from "@/lib/data/store";

/** Fecha local de hoy; se actualiza al volver a la app (puede haber cambiado el día). */
export function useToday() {
  const data = useData();
  const [, setTick] = useState(0);
  useEffect(() => {
    const refresh = () => setTick((n) => n + 1);
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, []);
  return today(data);
}

/** Hora actual en ms, refrescada cada `ms` (cronómetro y descanso). */
export function useNow(ms: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), ms);
    const wake = () => setNow(Date.now());
    document.addEventListener("visibilitychange", wake);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", wake);
    };
  }, [ms]);
  return now;
}
