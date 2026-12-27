import type { CatalogTraining, TrainingGroup } from "@/lib/catalog";
import type { ExperienceLevel } from "@/lib/gamification";

let n = 0;
export function training(overrides: Partial<CatalogTraining> = {}): CatalogTraining {
  n += 1;
  return {
    id: `t${String(n).padStart(3, "0")}`,
    title: `Treino ${n}`,
    description: null,
    level: "beginner",
    duration_minutes: 10,
    xp_reward: 50,
    training_group: "fisico",
    category_slug: "fisico",
    category_name: "Physical",
    category_icon: "Target",
    category_color_token: "primary",
    warmup_subcategory_id: null,
    stretching_subcategory_id: null,
    thumbnail_url: null,
    drill_count: 3,
    is_premium: false,
    locked: false,
    ...overrides,
  };
}

/** [grupo, nível, categoria, premium] dos 30 treinos publicados em dezembro de 2026. */
const REAL: [TrainingGroup, ExperienceLevel, string, boolean][] = [
  ["fisico", "beginner", "fisico", false], ["fisico", "intermediate", "fisico", false], ["fisico", "intermediate", "fisico", false],
  ["fisico", "advanced", "fisico", true], ["fisico", "pro", "fisico", true],
  ["tecnico", "intermediate", "distribution", false], ["tecnico", "advanced", "fisico", true], ["tecnico", "pro", "fisico", true],
  ["aquecimento", "beginner", "fisico", true], ["aquecimento", "beginner", "fisico", false], ["aquecimento", "beginner", "fisico", false],
  ["aquecimento", "beginner", "fisico", false], ["aquecimento", "beginner", "reflexes", false], ["aquecimento", "beginner", "fisico", false],
  ["aquecimento", "intermediate", "fisico", false], ["aquecimento", "intermediate", "fisico", true], ["aquecimento", "intermediate", "diving", true],
  ["aquecimento", "advanced", "fisico", false], ["aquecimento", "advanced", "fisico", false], ["aquecimento", "advanced", "fisico", true],
  ["aquecimento", "advanced", "fisico", true], ["aquecimento", "pro", "fisico", true],
  ["alongamento", "beginner", "fisico", false], ["alongamento", "beginner", "fisico", false], ["alongamento", "beginner", "fisico", false],
  ["alongamento", "beginner", "fisico", false], ["alongamento", "beginner", "fisico", true], ["alongamento", "beginner", "fisico", true],
  ["alongamento", "intermediate", "fisico", false], ["alongamento", "intermediate", "fisico", true],
];

export const realCatalog = (premiumAccess: boolean): CatalogTraining[] =>
  REAL.map(([training_group, level, category_slug, is_premium]) =>
    training({ training_group, level, category_slug, is_premium, locked: is_premium && !premiumAccess }),
  );
