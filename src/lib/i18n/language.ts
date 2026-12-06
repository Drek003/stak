"use client";

import { useSyncExternalStore } from "react";

export type Language = "es" | "en";
export const LANGUAGES: { value: Language; label: string }[] = [
  { value: "es", label: "Español" },
  { value: "en", label: "English" },
];

// Es una preferencia de este dispositivo (como el tamaño de letra): no viaja con la cuenta.
const KEY = "stak-language";

function read(): Language {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === "es" || saved === "en") return saved;
  } catch {
    // Almacenamiento bloqueado: se usa el idioma del navegador.
  }
  return navigator.language?.toLowerCase().startsWith("en") ? "en" : "es";
}

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Otra pestaña cambió el idioma.
  const onStorage = (e: StorageEvent) => e.key === KEY && listener();
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function setLanguage(language: Language) {
  try {
    localStorage.setItem(KEY, language);
  } catch {
    // Sin almacenamiento el cambio dura solo hasta recargar.
  }
  notify();
}

export function useLanguage(): Language {
  return useSyncExternalStore(subscribe, read, () => "es");
}
