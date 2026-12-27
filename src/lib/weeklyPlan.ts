import { addDays, differenceInCalendarDays, startOfWeek } from "date-fns";
import { levelDistance, type CatalogTraining, type TrainingGroup } from "@/lib/catalog";
import type { ExperienceLevel } from "@/lib/gamification";

export type PlanFocus = "fisico" | "tecnico" | "recuperacao";

/**
 * Dias de treino por nível, de segunda a domingo (null = descanso).
 * É aqui que se muda o plano.
 */
export const PLAN_BY_LEVEL: Record<ExperienceLevel, (PlanFocus | null)[]> = {
  beginner: ["fisico", null, "tecnico", null, "fisico", null, null],
  intermediate: ["fisico", null, "tecnico", "fisico", null, "tecnico", null],
  advanced: ["fisico", "tecnico", null, "fisico", "tecnico", "recuperacao", null],
  pro: ["fisico", "tecnico", "recuperacao", "fisico", "tecnico", "fisico", null],
};

const GROUPS_BY_FOCUS: Record<PlanFocus, TrainingGroup[]> = {
  fisico: ["aquecimento", "fisico", "alongamento"],
  tecnico: ["aquecimento", "tecnico", "alongamento"],
  recuperacao: ["alongamento", "alongamento"],
};

export interface PlanDay {
  date: Date;
  focus: PlanFocus | null;
  trainings: CatalogTraining[];
}

const FIRST_MONDAY = new Date(2024, 0, 1);

export const weekStartOf = (date: Date) => startOfWeek(date, { weekStartsOn: 1 });

/**
 * Escolhe os treinos da semana: primeiro os que a pessoa pode abrir, depois os do nível
 * mais próximo, sem repetir enquanto houver outros. Muda de semana para semana.
 */
export function buildWeeklyPlan(catalog: CatalogTraining[], level: ExperienceLevel, now: Date = new Date()): PlanDay[] {
  const monday = weekStartOf(now);
  const week = Math.round(differenceInCalendarDays(monday, FIRST_MONDAY) / 7);
  const used = new Map<string, number>();

  const pick = (group: TrainingGroup, exclude: Set<string>): CatalogTraining | undefined => {
    const options = catalog.filter((tr) => tr.training_group === group && !exclude.has(tr.id));
    if (options.length === 0) return undefined;
    const rank = (tr: CatalogTraining) => (tr.locked ? 100 : 0) + levelDistance(tr.level, level);
    const closest = Math.min(...options.map(rank));
    const pool = options.filter((tr) => rank(tr) <= closest + 1).sort((a, b) => a.id.localeCompare(b.id));
    const turn = (tr: CatalogTraining) => (((pool.indexOf(tr) - week) % pool.length) + pool.length) % pool.length;
    const chosen = [...pool].sort((a, b) => (used.get(a.id) ?? 0) - (used.get(b.id) ?? 0) || turn(a) - turn(b))[0];
    used.set(chosen.id, (used.get(chosen.id) ?? 0) + 1);
    return chosen;
  };

  return PLAN_BY_LEVEL[level].map((focus, i) => {
    const today = new Set<string>();
    const trainings = (focus ? GROUPS_BY_FOCUS[focus] : []).flatMap((group) => {
      const tr = pick(group, today);
      if (!tr) return [];
      today.add(tr.id);
      return [tr];
    });
    return { date: addDays(monday, i), focus, trainings };
  });
}
