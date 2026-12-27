import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useDrillTimer, type DrillPhase } from "@/hooks/useDrillTimer";

const pass = (seconds: number) => act(() => void vi.advanceTimersByTime(seconds * 1000));

function setup(options: { seconds: number; sets: number; rest: number }) {
  const phases: DrillPhase[] = [];
  const ticks: number[] = [];
  const hook = renderHook(() =>
    useDrillTimer({ ...options, countdownSeconds: 5, onPhase: (p) => phases.push(p), onSecond: (left) => ticks.push(left) }),
  );
  return { hook, phases, ticks, state: () => hook.result.current };
}

describe("temporizador", () => {
  beforeEach(() => void vi.useFakeTimers());
  afterEach(() => void vi.useRealTimers());

  it("conta, faz as séries com descanso e acaba uma só vez", () => {
    const { phases, state } = setup({ seconds: 20, sets: 2, rest: 15 });
    act(() => state().start());
    expect(state().left).toBe(5);
    pass(5.1);
    expect(state()).toMatchObject({ phase: "exercise", set: 1, left: 20 });
    pass(20.2);
    expect(state()).toMatchObject({ phase: "rest", set: 1 });
    pass(15.2);
    expect(state()).toMatchObject({ phase: "exercise", set: 2 });
    pass(20.2);
    expect(state().phase).toBe("done");
    pass(60);
    expect(phases).toEqual(["countdown", "exercise", "rest", "exercise", "done"]);
  });

  it("sem descanso passa logo à série seguinte", () => {
    const { phases, state } = setup({ seconds: 10, sets: 3, rest: 0 });
    act(() => state().start());
    pass(40);
    expect(phases).toEqual(["countdown", "exercise", "exercise", "exercise", "done"]);
  });

  it("em pausa o tempo não anda e continua de onde ficou", () => {
    const { state } = setup({ seconds: 20, sets: 1, rest: 15 });
    act(() => state().start());
    pass(5.1);
    pass(8);
    const left = state().left;
    act(() => state().pause());
    pass(300);
    expect(state()).toMatchObject({ phase: "exercise", left, paused: true });
    act(() => state().resume());
    pass(left - 2);
    expect(state().phase).toBe("exercise");
    pass(3);
    expect(state().phase).toBe("done");
  });

  it("avisa cada segundo, para os sinais sonoros dos últimos 3", () => {
    const { ticks, state } = setup({ seconds: 5, sets: 1, rest: 0 });
    act(() => state().start());
    pass(5.1);
    ticks.length = 0;
    pass(5);
    expect(ticks).toEqual([4, 3, 2, 1]);
  });

  it("saltar e repetir", () => {
    const { state } = setup({ seconds: 20, sets: 2, rest: 15 });
    act(() => state().start());
    act(() => state().skip());
    expect(state()).toMatchObject({ phase: "exercise", set: 1 });
    act(() => state().skip());
    expect(state().phase).toBe("rest");
    act(() => state().skip());
    expect(state()).toMatchObject({ phase: "exercise", set: 2 });
    act(() => state().start());
    expect(state()).toMatchObject({ phase: "countdown", set: 1, left: 5 });
  });
});
