"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { buttonStyles } from "@/components/ui/screen";
import { Sheet } from "@/components/ui/sheet";
import { useExercises } from "@/lib/catalog";
import { useStore } from "@/lib/data/store";
import type { Routine } from "@/lib/data/types";
import { beginWorkout } from "@/lib/data/workout";

/** Empieza un entreno; si ya hay uno en curso (RN-09), pregunta antes. */
export function useStartWorkout() {
  const router = useRouter();
  const { get, loading } = useExercises();
  const [pending, setPending] = useState<Routine | null>(null);

  const open = (routine: Routine) => {
    beginWorkout(routine, (key) => get(key).tracking);
    router.push("/entreno");
  };

  const dialog = (
    <Sheet
      open={pending !== null}
      onClose={() => setPending(null)}
      title="Ya tienes un entreno en curso"
      description="Puedes continuarlo, o descartarlo y empezar este."
    >
      <button type="button" onClick={() => router.push("/entreno")} className={`${buttonStyles.primary} cursor-pointer`}>Continuar el actual</button>
      <button type="button" onClick={() => pending && open(pending)} className={`${buttonStyles.ghost} cursor-pointer !text-danger`}>Descartarlo y empezar este</button>
    </Sheet>
  );

  return {
    ready: !loading,
    start: (routine: Routine) => (useStore.getState().workout ? setPending(routine) : open(routine)),
    dialog,
  };
}
