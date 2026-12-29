import { format } from "date-fns";
import { levelDistance, type CatalogTraining } from "@/lib/catalog";
import type { ExperienceLevel } from "@/lib/gamification";

/**
 * Situações do separador Jogo, pela ordem em que aparecem.
 * Os textos estão em LanguageContext (game.<id>.title e game.<id>.1 a 3); os desenhos, em components/game/diagrams.
 */
export const SITUATIONS = [
  { id: "onev1", premium: false, category: "onev1" },
  { id: "crosses", premium: false, category: "highballs" },
  { id: "corners", premium: true, category: "highballs" },
  { id: "freekicks", premium: true, category: "positioning" },
  { id: "penalties", premium: true, category: "diving" },
  { id: "feet", premium: true, category: "distribution" },
] as const;

export type SituationId = (typeof SITUATIONS)[number]["id"];

export const findSituation = (id?: string) => SITUATIONS.find((s) => s.id === id);

/** Treino técnico aberto mais perto do nível da pessoa; null enquanto a categoria não tiver nenhum. */
export function trainingFor(category: string, catalog: CatalogTraining[], level: ExperienceLevel): CatalogTraining | null {
  const options = catalog.filter((tr) => tr.training_group === "tecnico" && tr.category_slug === category && !tr.locked);
  const distance = (tr: CatalogTraining) => levelDistance(tr.level, level);
  return options.sort((a, b) => distance(a) - distance(b) || a.id.localeCompare(b.id))[0] ?? null;
}

/** Dia de jogo: o que marcar antes (game.check.*) e como foi o golo sofrido (game.goal.* e game.week.*). */
export const MATCH_CHECKS = ["bag", "warmup", "corners"] as const;
export const GOAL_TYPES = ["onev1", "cross", "long", "penalty"] as const;

export interface MatchDay {
  done: string[];
  goal: string | null;
}

const MATCH_DAY_KEY = "gk-match-day";
const today = () => format(new Date(), "yyyy-MM-dd");

/** O que a pessoa marcou hoje. Fica só no telemóvel e no dia seguinte começa do zero. */
export function loadMatchDay(): MatchDay {
  try {
    const saved = JSON.parse(localStorage.getItem(MATCH_DAY_KEY) ?? "null");
    if (saved?.day === today() && Array.isArray(saved.done)) return { done: saved.done, goal: saved.goal ?? null };
  } catch {
    /* nada guardado ou sem armazenamento */
  }
  return { done: [], goal: null };
}

export function saveMatchDay(matchDay: MatchDay) {
  try {
    localStorage.setItem(MATCH_DAY_KEY, JSON.stringify({ day: today(), ...matchDay }));
  } catch {
    /* sem armazenamento: vale só até sair do ecrã */
  }
}
