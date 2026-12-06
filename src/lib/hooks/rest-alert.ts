"use client";

import { useEffect } from "react";

let audio: AudioContext | null = null;

/** Llamar desde un toque: los navegadores solo dejan sonar tras un gesto. */
export function unlockSound() {
  try {
    audio ??= new AudioContext();
    void audio.resume();
  } catch {
    audio = null;
  }
}

/** RF-M5-08: vibración y dos pitidos, si el navegador lo permite. */
export function alertRestEnd() {
  navigator.vibrate?.([250, 120, 250]);
  if (!audio) return;
  for (const delay of [0, 0.28]) {
    const start = audio.currentTime + delay;
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.frequency.value = 880;
    gain.gain.setValueAtTime(0.2, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
    oscillator.connect(gain).connect(audio.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.22);
  }
}

/** Mantiene la pantalla encendida durante el entreno. */
export function useWakeLock() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null;
    let closed = false;
    const request = () => {
      if (document.visibilityState !== "visible") return;
      navigator.wakeLock
        ?.request("screen")
        .then((next) => {
          if (closed) return next.release();
          lock = next;
        })
        .catch(() => {});
    };
    request();
    document.addEventListener("visibilitychange", request);
    return () => {
      closed = true;
      document.removeEventListener("visibilitychange", request);
      void lock?.release().catch(() => {});
    };
  }, []);
}
