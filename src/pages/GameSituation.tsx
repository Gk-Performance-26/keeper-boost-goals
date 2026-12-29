import { Link, Navigate, useParams } from "react-router-dom";
import { GameHeader } from "@/components/game/GameHeader";
import { SituationDiagram } from "@/components/game/diagrams";
import { Button } from "@/components/ui/button";
import { useProfile } from "@/hooks/useProfile";
import { useSubscription } from "@/hooks/useSubscription";
import { useTrainingCatalog } from "@/hooks/useTrainingCatalog";
import { useLanguage } from "@/contexts/LanguageContext";
import { findSituation, trainingFor } from "@/lib/game";

const GameSituation = () => {
  const { id } = useParams();
  const { t } = useLanguage();
  const { data: profile } = useProfile();
  const { isActive, isLoading } = useSubscription();
  const { data: catalog } = useTrainingCatalog();

  const situation = findSituation(id);
  if (!situation) return <Navigate to="/game/situations" replace />;
  if (situation.premium && !isActive) return isLoading ? null : <Navigate to="/subscription" replace />;

  const training = catalog && profile ? trainingFor(situation.category, catalog, profile.experience_level) : null;

  return (
    <div className="space-y-7 px-5 pt-20 pb-10">
      <GameHeader title={t(`game.${situation.id}.title`)} back="/game/situations" />

      <SituationDiagram id={situation.id} className="w-full rounded-[1.25rem] border border-border bg-card py-4" />

      <ol className="space-y-4">
        {[1, 2, 3].map((n) => (
          <li key={n} className="flex items-center gap-3.5 text-lg font-semibold leading-snug">
            <span
              aria-hidden
              className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-primary/25 font-display text-base font-bold text-primary-glow"
            >
              {n}
            </span>
            {t(`game.${situation.id}.${n}`)}
          </li>
        ))}
      </ol>

      {/* Enquanto não houver um treino desta categoria, o botão leva à lista de treinos. */}
      {catalog && (
        <Button asChild className="h-14 w-full rounded-2xl text-base font-bold shadow-glow">
          <Link to={training ? `/trainings/${training.id}` : "/trainings"}>
            {training ? t("game.train") : t("game.allTrainings")}
          </Link>
        </Button>
      )}
    </div>
  );
};

export default GameSituation;
