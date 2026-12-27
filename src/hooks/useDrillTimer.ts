import { useCallback, useEffect, useRef, useState } from "react";

export type DrillPhase = "idle" | "countdown" | "exercise" | "rest" | "done";

interface Options {
  seconds: number;
  sets: number;
  rest: number;
  countdownSeconds: number;
  /** Muda a fase: contagem → exercício → descanso → … → fim. */
  onPhase?: (phase: DrillPhase) => void;
  /** Cada segundo que passa, com os segundos que faltam. */
  onSecond?: (left: number) => void;
}

interface State {
  phase: DrillPhase;
  set: number;
  left: number;
  paused: boolean;
}

/** O que vem a seguir a cada fase. */
export function nextStep(phase: DrillPhase, set: number, sets: number, rest: number): { phase: DrillPhase; set: number } {
  if (phase === "countdown") return { phase: "exercise", set };
  if (phase === "exercise") {
    if (set >= sets) return { phase: "done", set };
    return rest > 0 ? { phase: "rest", set } : { phase: "exercise", set: set + 1 };
  }
  if (phase === "rest") return { phase: "exercise", set: set + 1 };
  return { phase, set };
}

const RUNNING: DrillPhase[] = ["countdown", "exercise", "rest"];

/**
 * Temporizador de um exercício, com séries, descanso e pausa.
 * Conta pelo relógio, por isso não se atrasa se o telemóvel ficar lento.
 */
export function useDrillTimer(options: Options) {
  const opts = useRef(options);
  opts.current = options;

  const [state, setState] = useState<State>({ phase: "idle", set: 1, left: options.seconds, paused: false });
  const current = useRef(state);
  const endsAt = useRef(0);
  const remaining = useRef(0);

  const update = useCallback((next: State) => {
    current.current = next;
    setState(next);
  }, []);

  const enter = useCallback(
    (phase: DrillPhase, set: number) => {
      const { seconds, rest, countdownSeconds } = opts.current;
      const length = { idle: seconds, countdown: countdownSeconds, exercise: seconds, rest, done: 0 }[phase];
      endsAt.current = Date.now() + length * 1000;
      update({ phase, set, left: length, paused: false });
      opts.current.onPhase?.(phase);
    },
    [update],
  );

  const running = RUNNING.includes(state.phase) && !state.paused;
  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => {
      const now = current.current;
      if (now.paused || !RUNNING.includes(now.phase)) return; // já acabou: só falta o React parar o intervalo
      const left = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
      if (left === 0) {
        const next = nextStep(now.phase, now.set, opts.current.sets, opts.current.rest);
        enter(next.phase, next.set);
      } else if (left !== now.left) {
        update({ ...now, left });
        opts.current.onSecond?.(left);
      }
    }, 100);
    return () => clearInterval(interval);
  }, [running, enter, update]);

  const start = useCallback(() => enter("countdown", 1), [enter]);
  const stop = useCallback(() => enter("idle", 1), [enter]);

  const pause = useCallback(() => {
    const now = current.current;
    if (now.paused || !RUNNING.includes(now.phase)) return;
    remaining.current = Math.max(0, endsAt.current - Date.now());
    update({ ...now, paused: true });
  }, [update]);

  const resume = useCallback(() => {
    const now = current.current;
    if (!now.paused) return;
    endsAt.current = Date.now() + remaining.current;
    update({ ...now, paused: false });
  }, [update]);

  const skip = useCallback(() => {
    const now = current.current;
    if (!RUNNING.includes(now.phase)) return;
    const next = nextStep(now.phase, now.set, opts.current.sets, opts.current.rest);
    enter(next.phase, next.set);
  }, [enter]);

  return { ...state, running, start, stop, pause, resume, skip };
}
