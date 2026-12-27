/** Sinais sonoros do temporizador, feitos no momento (sem ficheiros de som). */

const STORAGE_KEY = "gk-timer-sound";
let context: AudioContext | null = null;

export function isSoundOn(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== "off";
  } catch {
    return true;
  }
}

export function setSoundOn(on: boolean) {
  try {
    localStorage.setItem(STORAGE_KEY, on ? "on" : "off");
  } catch {
    /* sem armazenamento: vale só até fechar a app */
  }
}

/** Os telemóveis só deixam tocar som depois de um toque: chamar isto dentro de um clique. */
export function unlockSound() {
  const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;
  context ??= new AudioCtx();
  if (context.state !== "running") void context.resume().catch(() => {});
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
  if (!isSoundOn()) return;
  if (cue === "tick") beep(660, 0.12);
  if (cue === "go") beep(990, 0.5);
  if (cue === "rest") [0, 0.25].forEach((d) => beep(520, 0.18, d));
  if (cue === "done") [660, 830, 990].forEach((f, i) => beep(f, 0.2, i * 0.22));
  if (cue !== "tick") navigator.vibrate?.(cue === "done" ? [150, 80, 150] : 200);
}
