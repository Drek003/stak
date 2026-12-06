"use client";

import Link from "next/link";
import { useState } from "react";
import { ExerciseThumb, exerciseSubtitle } from "@/components/exercise-list";
import { ExerciseGif } from "@/components/exercise-info";
import { buttonStyles } from "@/components/ui/screen";
import { Sheet } from "@/components/ui/sheet";
import type { Exercise } from "@/lib/catalog";

/** Miniatura que, al tocarla, abre una vista previa con el GIF del ejercicio. */
export function PreviewThumb({ exercise, className = "size-12" }: { exercise: Exercise; className?: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" aria-label={`Ver ${exercise.name}`} onClick={() => setOpen(true)} className="flex-none cursor-pointer rounded-xl">
        <ExerciseThumb exercise={exercise} className={className} />
      </button>
      {open && <ExercisePreview exercise={exercise} onClose={() => setOpen(false)} />}
    </>
  );
}

/** Vista previa rápida: no saca a la persona de la pantalla en la que está (por ejemplo, un borrador). */
export function ExercisePreview({ exercise, onClose }: { exercise: Exercise; onClose: () => void }) {
  return (
    <Sheet open onClose={onClose} title={exercise.name}>
      <p className="-mt-2 text-center text-xs text-fg-muted">{exerciseSubtitle(exercise)}</p>
      <div className="flex justify-center">
        <ExerciseGif exercise={exercise} />
      </div>
      {!exercise.archived && (
        <Link href={`/ejercicios/detalle?id=${encodeURIComponent(exercise.key)}`} className={`${buttonStyles.ghost} cursor-pointer bg-surface !text-fg`}>
          Ver técnica y historial
        </Link>
      )}
    </Sheet>
  );
}
