"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Segmented } from "@/components/ui/choices";
import { card, Chips, LinkRow, PageHeader, Rows, SectionLabel, Toggle } from "@/components/ui/kit";
import { buttonStyles, Screen } from "@/components/ui/screen";
import { ConfirmSheet, Sheet } from "@/components/ui/sheet";
import { useExercises } from "@/lib/catalog";
import { GOAL_LABEL } from "@/lib/catalog/labels";
import { today, updateSettings } from "@/lib/data/actions";
import { clearDevice } from "@/lib/data/bootstrap";
import { useData, useStore } from "@/lib/data/store";
import { syncNow } from "@/lib/data/sync";
import { LANGUAGES, setLanguage, useLanguage } from "@/lib/i18n/language";
import { exportCsv } from "@/lib/domain/export";
import { clock } from "@/lib/domain/format";
import { supabase } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";

const RESTS = [60, 90, 120, 150, 180];

function download(name: string, text: string) {
  // La marca BOM hace que Excel lea bien las tildes.
  const url = URL.createObjectURL(new Blob(["﻿", text], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function Settings() {
  const router = useRouter();
  const data = useData();
  const { settings } = data;
  const dirty = useStore((s) => Object.keys(s.dirty).length);
  const syncError = useStore((s) => s.syncError);
  const training = useStore((s) => s.workout !== null);
  const { get, loading } = useExercises();
  const language = useLanguage();
  const [sheet, setSheet] = useState<"rest" | "signout" | "delete" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const leave = () => {
    clearDevice();
    router.replace("/bienvenida");
    router.refresh();
  };

  const signOut = async () => {
    if (isSupabaseConfigured) await supabase().auth.signOut({ scope: "local" });
    leave();
  };

  /** Antes de salir se intenta enviar lo pendiente; si algo se perdería, se avisa. */
  const askSignOut = async () => {
    setError(null);
    if (!isSupabaseConfigured || training) return setSheet("signout");
    setBusy(true);
    await syncNow().catch(() => {});
    setBusy(false);
    if (Object.keys(useStore.getState().dirty).length) setSheet("signout");
    else await signOut();
  };

  const deleteAccount = async () => {
    setError(null);
    if (isSupabaseConfigured) {
      setBusy(true);
      const { error: failure } = await supabase().rpc("delete_own_account");
      setBusy(false);
      if (failure) {
        setSheet(null);
        return setError("No se pudo eliminar la cuenta. Revisa tu conexión e inténtalo de nuevo.");
      }
      await supabase().auth.signOut({ scope: "local" });
    }
    leave();
  };

  const signOutWarning = !isSupabaseConfigured
    ? "Sin cuenta, tus datos solo están en este navegador. Se borrarán y no se pueden recuperar."
    : training
      ? "Tienes un entreno en curso que se perderá."
      : "Hay cambios sin sincronizar que se perderán. Conéctate a internet antes de salir.";

  return (
    <Screen className="!gap-3 !px-4">
      <PageHeader title="Ajustes" back="/perfil" />

      <SectionLabel>Preferencias</SectionLabel>
      <section className={`${card} flex-none divide-y divide-line px-4.5`}>
        <div className="flex min-h-15 items-center gap-2">
          <span className="flex-1 text-[15px]">Unidades</span>
          <Segmented
            label="Unidades"
            value={settings.units}
            onChange={(units) => updateSettings({ units })}
            options={[{ value: "imperial", label: "lbs" }, { value: "metric", label: "kg" }]}
          />
        </div>
        <div className="flex min-h-15 items-center gap-2">
          <span className="flex-1 text-[15px]">Medidas corporales</span>
          <Segmented
            label="Unidad de las medidas corporales"
            value={settings.lengthUnit}
            onChange={(lengthUnit) => updateSettings({ lengthUnit })}
            options={[{ value: "cm", label: "cm" }, { value: "in", label: "in" }]}
          />
        </div>
        <div className="flex min-h-15 items-center gap-2">
          <span className="flex-1 text-[15px]">La semana empieza en</span>
          <Segmented
            label="Primer día de la semana"
            value={settings.weekStart}
            onChange={(weekStart) => updateSettings({ weekStart })}
            options={[{ value: "monday", label: "Lun" }, { value: "sunday", label: "Dom" }]}
          />
        </div>
        <div className="flex min-h-15 items-center gap-2">
          <span className="flex-1 text-[15px]">Idioma</span>
          <Segmented label="Idioma de los nombres de ejercicios" value={language} onChange={setLanguage} options={LANGUAGES} />
        </div>
        <div className="flex min-h-15 items-center gap-2">
          <span className="flex-1 text-[15px]">Descanso por defecto</span>
          <button type="button" onClick={() => setSheet("rest")} className="h-10 cursor-pointer rounded-full bg-surface px-4 text-sm font-semibold">
            {clock(settings.defaultRestSec)} min
          </button>
        </div>
      </section>

      <p className="-mt-1 px-2 text-xs text-fg-dim">El idioma cambia los nombres de los ejercicios. El resto de la app, por ahora, está en español. Se guarda en este dispositivo.</p>

      <SectionLabel>Recordatorios</SectionLabel>
      <section className={`${card} flex-none divide-y divide-line px-4.5`}>
        <div className="flex min-h-15 items-center gap-2">
          <label htmlFor="recordatorio" className="flex-1 text-[15px]">Recordarme los días de entreno</label>
          <Toggle id="recordatorio" checked={settings.reminderEnabled} onChange={(reminderEnabled) => updateSettings({ reminderEnabled })} />
        </div>
        <label className="flex min-h-15 items-center gap-2">
          <span className="flex-1 text-[15px]">Hora</span>
          <input
            type="time"
            value={settings.reminderTime}
            disabled={!settings.reminderEnabled}
            onChange={(e) => e.target.value && updateSettings({ reminderTime: e.target.value })}
            className="h-10 rounded-full bg-surface px-4 text-base disabled:opacity-40"
          />
        </label>
      </section>
      <p className="-mt-1 px-2 text-xs text-fg-dim">Tu preferencia queda guardada. El envío de notificaciones todavía no está activo.</p>

      <SectionLabel>Cuenta</SectionLabel>
      <Rows>
        <LinkRow href="/perfil/editar?paso=datos" label="Editar perfil" />
        <LinkRow href="/perfil/editar?paso=objetivo" label="Objetivo" value={GOAL_LABEL[data.profile.goal]} />
        <LinkRow
          label="Exportar mis datos"
          value="CSV"
          onClick={() => !loading && download(`stak-${today(data)}.csv`, exportCsv(data, (key) => get(key).name))}
        />
        <LinkRow href="/legal" label="Términos y privacidad" />
      </Rows>

      {isSupabaseConfigured && (
        <p role="status" className="px-2 text-xs text-fg-dim">
          {dirty ? `${dirty} ${dirty === 1 ? "cambio pendiente" : "cambios pendientes"} de sincronizar${syncError ? " (sin conexión o con error)" : ""}.` : "Todo está sincronizado."}
        </p>
      )}
      {error && <p role="alert" className="px-2 text-[13px] text-danger">{error}</p>}

      <button type="button" disabled={busy} onClick={askSignOut} className={`${card} h-14 flex-none cursor-pointer text-[15px] font-semibold disabled:opacity-50`}>
        {isSupabaseConfigured ? "Cerrar sesión" : "Salir y borrar mis datos"}
      </button>
      {isSupabaseConfigured && (
        <button type="button" onClick={() => setSheet("delete")} className={`${buttonStyles.ghost} cursor-pointer !text-danger`}>Eliminar cuenta</button>
      )}
      <p className="text-center text-xs text-fg-dim">Stak · versión {process.env.NEXT_PUBLIC_APP_VERSION}</p>

      <Sheet open={sheet === "rest"} onClose={() => setSheet(null)} title="Descanso por defecto" description="Se usa en los ejercicios que agregues a tus rutinas.">
        <div className="flex justify-center">
          <Chips
            label="Descanso por defecto"
            value={settings.defaultRestSec}
            onChange={(defaultRestSec) => {
              updateSettings({ defaultRestSec });
              setSheet(null);
            }}
            options={RESTS.map((s) => ({ value: s, label: clock(s) }))}
          />
        </div>
      </Sheet>
      <ConfirmSheet
        open={sheet === "signout"}
        onClose={() => setSheet(null)}
        title={isSupabaseConfigured ? "¿Cerrar sesión?" : "¿Borrar tus datos?"}
        description={signOutWarning}
        confirm={isSupabaseConfigured ? "Cerrar sesión de todos modos" : "Borrar mis datos"}
        onConfirm={() => void signOut()}
      />
      <ConfirmSheet
        open={sheet === "delete"}
        onClose={() => setSheet(null)}
        title="¿Eliminar tu cuenta?"
        description="Se borran para siempre tu cuenta, tus rutinas, entrenos, pesos y medidas. No se puede deshacer."
        confirm={busy ? "Eliminando…" : "Eliminar cuenta y datos"}
        busy={busy}
        onConfirm={() => void deleteAccount()}
      />
    </Screen>
  );
}
