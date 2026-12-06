"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { buttonStyles, Screen, ScreenTitle } from "@/components/ui/screen";
import { bootstrap } from "@/lib/data/bootstrap";
import { useStore } from "@/lib/data/store";
import { startAutoSync } from "@/lib/data/sync";

/** Zona privada: carga los datos del dispositivo (o del servidor) y mantiene la sincronización. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const loaded = useStore((s) => s.data !== null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const stop = startAutoSync();
    bootstrap()
      .then((target) => {
        if (cancelled) return;
        if (target) router.replace(target);
        else setReady(true);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      stop();
    };
  }, [router]);

  // Con los datos listos, se guardan las pantallas para poder abrirlas sin conexión.
  useEffect(() => {
    if (!ready) return;
    void navigator.serviceWorker?.ready.then((registration) => registration.active?.postMessage({ type: "WARM" }));
  }, [ready]);

  if (failed) {
    return (
      <Screen className="justify-center">
        <ScreenTitle title="No se pudo cargar" subtitle="Revisa tu conexión e inténtalo de nuevo." />
        <button type="button" onClick={() => window.location.reload()} className={`${buttonStyles.primary} cursor-pointer`}>Reintentar</button>
      </Screen>
    );
  }
  // `loaded` pasa a falso al cerrar sesión: no se pinta nada mientras se navega fuera.
  return ready && loaded ? children : null;
}
