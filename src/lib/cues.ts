/** Sinais sonoros do temporizador, feitos no momento (sem ficheiros de som). */
import { preference } from "@/lib/preference";

export const soundPreference = preference("gk-timer-sound", true);
let context: AudioContext | null = null;

/** Os telemóveis só deixam tocar som depois de um toque: chamar isto dentro de um clique. */
export function unlockSound() {
  const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  context ??= new AudioCtx();
  if (context.state !== "running") void context.resume().catch(() => {});
}

/** O sistema de som partilhado com a música. Só existe depois de `unlockSound`. */
export function soundContext(): AudioContext | null {
  return context;
}

function beep(frequency: number, seconds: number, delay = 0) {
  if (!context || context.state !== "running") return;
  const start = context.currentTime + delay;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.frequency.value = frequency;
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(0.35, start + 0.01);
  gain.gain.setValueAtTime(0.35, start + seconds - 0.03);
  gain.gain.linearRampToValueAtTime(0, start + seconds);
  oscillator.connect(gain).connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + seconds);
}

export type Cue = "tick" | "go" | "rest" | "done";

export function playCue(cue: Cue) {
  if (!soundPreference.isOn()) return;
  if (cue === "tick") beep(660, 0.12);
  if (cue === "go") beep(990, 0.5);
  if (cue === "rest") [0, 0.25].forEach((d) => beep(520, 0.18, d));
  if (cue === "done") [660, 830, 990].forEach((f, i) => beep(f, 0.2, i * 0.22));
  if (cue !== "tick") navigator.vibrate?.(cue === "done" ? [150, 80, 150] : 200);
}
