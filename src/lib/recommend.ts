import { differenceInCalendarDays, format } from "date-fns";
import { levelDistance, type CatalogTraining, type TrainingGroup } from "@/lib/catalog";
import type { ExperienceLevel, PlayingStyle } from "@/lib/gamification";

export interface DoneSession {
  training_id: string;
  completed_at: string;
}

interface Person {
  id: string;
  level: ExperienceLevel;
  styles?: PlayingStyle[] | null;
  goal?: string | null;
}

const STYLE_CATEGORIES: Record<PlayingStyle, string[]> = {
  libero: ["distribution", "positioning"],
  aerial: ["highballs"],
  quick_exits: ["onev1", "footwork"],
  imposing: ["highballs", "onev1", "fisico"],
  quick_reflexes: ["reflexes"],
  strong_hands: ["reflexes", "highballs"],
};

/** Palavras do objetivo escrito pela pessoa → categorias ou grupos que ajudam. */
const GOAL_HINTS: [RegExp, string[]][] = [
  [/cruzament|bolas? alt|aére|cross|high ball/i, ["highballs"]],
  [/reflex|reaç|reação|reaction/i, ["reflexes"]],
  [/mergulh|voo|dive|diving/i, ["diving"]],
  [/reposi|passe|jogo de pés|distribut|kick/i, ["distribution"]],
  [/1\s?(v|x|contra)\s?1|saída|one.on.one/i, ["onev1"]],
  [/posicion|position|ângulo|angle/i, ["positioning"]],
  [/força|explos|salt|impuls|físic|strength|jump|power/i, ["fisico"]],
  [/mobilid|flexib|along|lesão|lesões|stretch|injur/i, ["alongamento"]],
];

/** Número estável entre 0 e 1 para o mesmo texto: muda a ordem todos os dias sem ser ao acaso. */
export function stableNoise(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  h ^= h >>> 13;
  h = Math.imul(h, 1540483477);
  return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
}

function interests(person: Person): Set<string> {
  const found = new Set<string>();
  (person.styles ?? []).forEach((style) => (STYLE_CATEGORIES[style] ?? []).forEach((c) => found.add(c)));
  GOAL_HINTS.forEach(([pattern, targets]) => {
    if (pattern.test(person.goal ?? "")) targets.forEach((c) => found.add(c));
  });
  return found;
}

/**
 * Três sugestões por dia, na ordem de uma sessão: aquecer, treinar, alongar.
 * Contam o nível, o estilo de jogo, o objetivo e o que já foi feito nos últimos dias.
 */
export function recommendTrainings(
  catalog: CatalogTraining[],
  person: Person,
  sessions: DoneSession[],
  now: Date = new Date(),
): CatalogTraining[] {
  const day = format(now, "yyyy-MM-dd");
  const wanted = interests(person);
  const lastDone = new Map<string, number>();
  sessions.forEach((s) => {
    const days = differenceInCalendarDays(now, new Date(s.completed_at));
    lastDone.set(s.training_id, Math.min(days, lastDone.get(s.training_id) ?? Infinity));
  });

  const score = (tr: CatalogTraining) => {
    const days = lastDone.get(tr.id) ?? Infinity;
    return (
      -levelDistance(tr.level, person.level) * 1.5 +
      (wanted.has(tr.category_slug ?? "") || wanted.has(tr.training_group) ? 3 : 0) -
      (days <= 2 ? 8 : days <= 6 ? 3 : 0) -
      (tr.locked ? 20 : 0) +
      stableNoise(`${person.id}:${day}:${tr.id}`) * 4
    );
  };

  const best = (groups: TrainingGroup[]) =>
    catalog
      .filter((tr) => groups.includes(tr.training_group))
      .map((tr) => ({ tr, points: score(tr) }))
      .sort((a, b) => b.points - a.points || a.tr.id.localeCompare(b.tr.id))[0]?.tr;

  return [best(["aquecimento"]), best(["fisico", "tecnico"]), best(["alongamento"])].filter(
    (tr): tr is CatalogTraining => !!tr,
  );
}
