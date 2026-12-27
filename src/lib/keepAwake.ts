import { useEffect } from "react";
import { Capacitor } from "@capacitor/core";
import { KeepAwake } from "@capacitor-community/keep-awake";

/** Se nada mudar durante este tempo, o ecrã volta a poder desligar-se. */
const MAX_IDLE_MS = 15 * 60 * 1000;

let wanted = false;
let lock: WakeLockSentinel | null = null;

// As versões da app instaladas antes desta não têm o plugin: aí usa-se o do navegador.
const hasPlugin = () => Capacitor.isNativePlatform() && Capacitor.isPluginAvailable("KeepAwake");

async function acquire() {
  try {
    if (hasPlugin()) {
      await KeepAwake.keepAwake();
    } else if ("wakeLock" in navigator && !lock && document.visibilityState === "visible") {
      const next = await navigator.wakeLock.request("screen");
      if (!wanted) return void next.release();
      lock = next;
      next.addEventListener("release", () => {
        if (lock === next) lock = null;
      });
    }
  } catch {
    /* bateria fraca ou navegador sem suporte: o treino continua na mesma */
  }
}

async function release() {
  try {
    if (hasPlugin()) await KeepAwake.allowSleep();
    await lock?.release();
  } catch {
    /* já estava libertado */
  }
  lock = null;
}

// O navegador larga o bloqueio quando se sai da app; ao voltar, pede-se outra vez.
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", () => {
    if (wanted && document.visibilityState === "visible") void acquire();
  });
}

/** Mantém o ecrã ligado enquanto `active`; `activity` reinicia o limite de tempo parado. */
export function useKeepAwake(active: boolean, activity: unknown) {
  useEffect(() => {
    if (!active) return;
    wanted = true;
    void acquire();
    const timeout = setTimeout(() => {
      wanted = false;
      void release();
    }, MAX_IDLE_MS);
    return () => {
      clearTimeout(timeout);
      wanted = false;
      void release();
    };
  }, [active, activity]);
}
