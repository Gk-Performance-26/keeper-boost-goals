import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { TrainingCard } from "@/components/TrainingCard";
import { Button } from "@/components/ui/button";
import { useTrainingCatalog } from "@/hooks/useTrainingCatalog";
import { useLanguage } from "@/contexts/LanguageContext";
import { EXPERIENCE_LEVELS, ExperienceLevel } from "@/lib/gamification";

const GROUP_ORDER = [
  { key: "aquecimento", emoji: "🔥", step: 1 },
  { key: "fisico", emoji: "💪", step: 2 },
  { key: "tecnico", emoji: "⚽", step: 3 },
  { key: "alongamento", emoji: "🧘", step: 4 },
] as const;

const TrainingLevelPage = () => {
  const { level } = useParams<{ level: ExperienceLevel }>();
  const { t } = useLanguage();
  const { data: catalog } = useTrainingCatalog();

  if (!EXPERIENCE_LEVELS.some((l) => l.value === level)) return <Navigate to="/trainings" replace />;

  const groups = GROUP_ORDER.map((g) => ({
    ...g,
    items: (catalog ?? []).filter((tr) => tr.level === level && tr.training_group === g.key),
  }));

  return (
    <div className="space-y-6 px-5 pt-16 pb-10">
      <header className="flex items-center gap-3">
        <Link to="/trainings">
          <Button size="icon" variant="ghost">
            <ArrowLeft className="h-5 w-5" />
          </Button>
        </Link>
        <h1 className="font-display text-2xl">{t(`level.${level}`)}</h1>
      </header>

      <div className="space-y-5">
        {groups.map((g) => (
          <section key={g.key} className="space-y-2">
            <div className="flex items-center gap-3">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/20 font-display text-sm font-bold text-primary">
                {g.step}
              </span>
              <span className="text-2xl" aria-hidden>
                {g.emoji}
              </span>
              <h2 className="font-display text-lg">{t(`trainings.group.${g.key}`)}</h2>
            </div>
            {g.items.length > 0 ? (
              g.items.map((tr) => <TrainingCard key={tr.id} training={tr} />)
            ) : (
              <p className="rounded-xl border border-dashed border-border/60 bg-muted/20 py-4 text-center text-xs text-muted-foreground">
                {t("trainings.emptyGroup")}
              </p>
            )}
          </section>
        ))}
      </div>

      <Link to="/trainings" className="block">
        <Button className="w-full" size="lg">
          {t("trainings.more")}
        </Button>
      </Link>
    </div>
  );
};

export default TrainingLevelPage;
