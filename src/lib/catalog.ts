import type { ExperienceLevel } from "@/lib/gamification";

export type TrainingGroup = "aquecimento" | "fisico" | "tecnico" | "alongamento";

/** O que as listas mostram de cada treino. Os vídeos e exercícios só vêm ao abrir o treino. */
export interface CatalogTraining {
  id: string;
  title: string;
  description: string | null;
  level: ExperienceLevel;
  duration_minutes: number;
  xp_reward: number;
  training_group: TrainingGroup;
  category_slug: string | null;
  category_name: string | null;
  category_icon: string | null;
  category_color_token: string | null;
  warmup_subcategory_id: string | null;
  stretching_subcategory_id: string | null;
  thumbnail_url: string | null;
  drill_count: number;
  is_premium: boolean;
  locked: boolean;
}

const LEVELS: ExperienceLevel[] = ["beginner", "intermediate", "advanced", "pro"];

/** 0 = mesmo nível; os níveis abaixo contam como mais próximos do que os de cima. */
export function levelDistance(training: ExperienceLevel, person: ExperienceLevel): number {
  const diff = LEVELS.indexOf(training) - LEVELS.indexOf(person);
  return diff === 0 ? 0 : diff < 0 ? -diff * 2 - 1 : diff * 2;
}

export const isHigherLevel = (a: ExperienceLevel, b: ExperienceLevel) => LEVELS.indexOf(a) > LEVELS.indexOf(b);
