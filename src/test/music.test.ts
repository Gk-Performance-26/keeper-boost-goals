import { beforeEach, describe, expect, it, vi } from "vitest";

const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

/** O módulo guarda estado (posição e música carregada), por isso cada teste começa com um novo. */
async function setup(fetchMusic: (url: string) => Promise<unknown> = async () => ({ arrayBuffer: async () => new ArrayBuffer(8) })) {
  vi.resetModules();
  const sources: { loopStart: number; loopEnd: number; loop: boolean; start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn> }[] = [];
  const param = () => ({ setValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn(), cancelScheduledValues: vi.fn() });
  const context = {
    state: "running",
    currentTime: 100,
    destination: {},
    resume: vi.fn(async () => {}),
    decodeAudioData: vi.fn(async () => ({})),
    createGain: () => ({ gain: param(), connect: vi.fn() }),
    createBufferSource: () => {
      const source = { loop: false, loopStart: 0, loopEnd: 0, start: vi.fn(), stop: vi.fn(), connect: (next: unknown) => next };
      sources.push(source);
      return source;
    },
  };
  vi.stubGlobal("AudioContext", function () { return context; });
  const fetchMock = vi.fn(fetchMusic);
  vi.stubGlobal("fetch", fetchMock);
  const music = await import("@/lib/music");
  (await import("@/lib/cues")).unlockSound();
  return { ...music, context, sources, fetchMock };
}

describe("música dos exercícios", () => {
  beforeEach(() => localStorage.clear());

  it("começa ligada e lembra-se de ficar desligada", async () => {
    const { musicPreference } = await setup();
    expect(musicPreference.isOn()).toBe(true);
    musicPreference.set(false);
    expect(musicPreference.isOn()).toBe(false);
  });

  it("repete a música inteira e, na série seguinte, segue na parte a seguir", async () => {
    const { playMusic, context, sources } = await setup();
    const stop = playMusic();
    await settle();
    expect(sources[0].loop).toBe(true);
    expect(sources[0].loopEnd - sources[0].loopStart).toBe(80);
    expect(sources[0].start).toHaveBeenCalledWith(100, 0.25);

    context.currentTime = 120.1; // uma série de 20 s acaba sempre um pouco depois
    stop();
    expect(sources[0].stop).toHaveBeenCalledWith(120.1 + 0.8);

    playMusic();
    await settle();
    expect(sources[1].start).toHaveBeenCalledWith(120.1, 20.25);
  });

  it("volta ao princípio quando passa da última parte", async () => {
    const { nextPart } = await setup();
    expect([0, 0.5, 8, 20.1, 40.2, 65, 80.1].map(nextPart)).toEqual([0, 0, 20, 20, 40, 0, 0]);
  });

  it("vai buscar a música uma só vez", async () => {
    const { playMusic, preloadMusic, fetchMock } = await setup();
    preloadMusic();
    [1, 2, 3].forEach(() => playMusic()());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("não toca se a série acabar antes de a música chegar", async () => {
    const { playMusic, sources } = await setup();
    playMusic()();
    await settle();
    expect(sources).toHaveLength(0);
  });

  it("sem rede o exercício segue, e a música volta a tentar na série seguinte", async () => {
    const { playMusic, sources, fetchMock } = await setup(async () => { throw new Error("sem rede"); });
    const stop = playMusic();
    await settle();
    expect(stop).not.toThrow();
    playMusic();
    await settle();
    expect(sources).toHaveLength(0);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
