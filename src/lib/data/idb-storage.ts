import { del, get, set } from "idb-keyval";
import { createJSONStorage } from "zustand/middleware";

// Si IndexedDB falla (p. ej. navegación privada), la app sigue sin persistir.
export const idbStorage = <T>() =>
  createJSONStorage<T>(() => ({
    getItem: (key) => get<string>(key).then((v) => v ?? null).catch(() => null),
    setItem: (key, value) => set(key, value).catch(() => undefined),
    removeItem: (key) => del(key).catch(() => undefined),
  }));
