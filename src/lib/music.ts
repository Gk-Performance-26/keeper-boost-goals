/** Música de fundo dos exercícios: uma composição original e calma, repetida sem corte. */
import trackUrl from "@/assets/music/fundo.mp3";
import { soundContext } from "@/lib/cues";
import { preference } from "@/lib/preference";

export const musicPreference = preference("gk-timer-music", true);
/** Baixa, para ficar em fundo e os sinais do temporizador se ouvirem por cima. */
const VOLUME = 0.55;
/** O ficheiro traz esta folga antes e depois do ciclo, para a repetição não se notar. */
const LEAD_IN = 0.25;
/** A música tem quatro partes de 20 s, o tempo de quase todas as séries. */
const PART = 20;
const LENGTH = 4 * PART;
const FADE_IN = 0.25;
const FADE_OUT = 0.8;

/** Depois de parar, a música segue na parte seguinte. A folga de 1 s é para as séries de 20 s, que acabam um pouco depois. */
export function nextPart(played: number): number {
  return (Math.max(0, Math.ceil((played - 1) / PART)) * PART) % LENGTH;
}

let position = 0;
let loaded: Promise<AudioBuffer> | null = null;

function load(context: AudioContext): Promise<AudioBuffer> {
  if (loaded) return loaded;
  // Sem ver o estado da resposta: na app do iPhone os ficheiros de som chegam sem estado.
  const buffer = fetch(trackUrl)
    .then((response) => response.arrayBuffer())
    .then((data) => context.decodeAudioData(data));
  loaded = buffer;
  buffer.catch(() => {
    loaded = null; // tenta outra vez na próxima série
  });
  return buffer;
}

/** Vai buscar a música durante a contagem, para estar pronta quando a série começar. */
export function preloadMusic() {
  const context = soundContext();
  if (context) load(context).catch(() => {});
}

/** Começa a tocar e devolve a função que para. Se a música não abrir, o exercício segue sem ela. */
export function playMusic(): () => void {
  const context = soundContext();
  if (!context) return () => {};
  if (context.state !== "running") void context.resume().catch(() => {});

  let stopped = false;
  let stop = () => {};

  load(context)
    .then((buffer) => {
      if (stopped) return;
      const from = position;
      const startedAt = context.currentTime;
      const source = context.createBufferSource();
      const gain = context.createGain();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = LEAD_IN;
      source.loopEnd = LEAD_IN + LENGTH;
      gain.gain.setValueAtTime(0, startedAt);
      gain.gain.linearRampToValueAtTime(VOLUME, startedAt + FADE_IN);
      source.connect(gain).connect(context.destination);
      source.start(startedAt, LEAD_IN + from);

      stop = () => {
        const now = context.currentTime;
        position = nextPart(from + now - startedAt);
        gain.gain.cancelScheduledValues(now);
        gain.gain.setValueAtTime(VOLUME, now);
        gain.gain.linearRampToValueAtTime(0, now + FADE_OUT);
        source.stop(now + FADE_OUT);
      };
    })
    .catch(() => {});

  return () => {
    stopped = true;
    stop();
  };
}
