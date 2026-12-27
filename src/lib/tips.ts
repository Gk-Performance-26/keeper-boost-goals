import { isHigherLevel, type CatalogTraining } from "@/lib/catalog";
import type { ExperienceLevel } from "@/lib/gamification";
import { categoryLabel } from "@/lib/labels";

type Translate = (key: string, vars?: Record<string, string | number>) => string;

interface Done {
  id: string;
  level: ExperienceLevel;
  category_slug?: string | null;
  category_name?: string | null;
}

/** Dica no fim do treino. Só sugere outro treino da categoria se ele existir e estiver aberto. */
export function trainingTip(training: Done, score: number | null, catalog: CatalogTraining[], t: Translate): string {
  const { category_slug: slug } = training;
  if (score === null || !slug || (score > 4 && score < 8)) return t("tip.ok");
  const category = categoryLabel(t, slug, training.category_name);
  const others = catalog.filter((tr) => tr.id !== training.id && !tr.locked && tr.category_slug === slug);
  if (score <= 4) return t(others.length > 0 ? "tip.lowMore" : "tip.low", { category });
  return t(others.some((tr) => isHigherLevel(tr.level, training.level)) ? "tip.highMore" : "tip.high", { category });
}
