type Translate = (key: string, vars?: Record<string, string | number>) => string;

export type VideoSource = "upload" | "youtube" | "vimeo" | "image";

export interface Drill {
  title: string;
  reps?: string | null;
  is_premium?: boolean;
  intro_video_url?: string | null;
  intro_video_type?: VideoSource | null;
  exercise_video_url?: string | null;
  exercise_video_type?: VideoSource | null;
  duration_seconds?: number | null;
  sets?: number | null;
  rest_seconds?: number | null;
}

/** Contagem antes de cada exercício. */
export const COUNTDOWN_SECONDS = 5;

export function drillTiming(d: Drill) {
  return {
    seconds: Math.max(1, d.duration_seconds ?? 20),
    sets: Math.max(1, d.sets ?? 1),
    rest: Math.max(0, d.rest_seconds ?? 15),
  };
}

/** O que mostrar por baixo do nome: as repetições escritas ou, se faltarem, o que o temporizador faz. */
export function drillPrescription(d: Drill, t: Translate, reps: string | null | undefined = d.reps): string {
  const text = (reps ?? "").trim();
  if (text) return /^\d+(\s*[-–]\s*\d+)?$/.test(text) ? t("drill.reps", { reps: text }) : text;
  const { seconds, sets, rest } = drillTiming(d);
  if (sets === 1) return t("drill.timingOne", { seconds });
  return rest > 0 ? t("drill.timing", { sets, seconds, rest }) : t("drill.timingNoRest", { sets, seconds });
}

/** Tempo que os temporizadores demoram, com contagens e descansos (sem os vídeos de explicação). */
export function timersTotalSeconds(drills: Drill[]): number {
  return drills.reduce((total, d) => {
    const { seconds, sets, rest } = drillTiming(d);
    return total + COUNTDOWN_SECONDS + sets * seconds + (sets - 1) * rest;
  }, 0);
}
