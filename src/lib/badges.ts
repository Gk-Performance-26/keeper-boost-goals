import type { CatalogTraining } from "@/lib/catalog";

interface Badge {
  id: string;
  requirement_type: string;
}

/**
 * Medalhas a mostrar: as já ganhas primeiro, depois as que é possível ganhar.
 * As de uma categoria só aparecem quando essa categoria já tem treinos.
 */
export function visibleBadges<T extends Badge>(badges: T[], earnedIds: Set<string>, catalog: CatalogTraining[]): T[] {
  const categories = new Set(catalog.map((tr) => tr.category_slug));
  const possible = (b: T) => {
    const category = b.requirement_type.match(/^category_(.+)$/)?.[1];
    return !category || categories.has(category);
  };
  return badges
    .filter((b) => earnedIds.has(b.id) || possible(b))
    .sort((a, b) => Number(earnedIds.has(b.id)) - Number(earnedIds.has(a.id)));
}
