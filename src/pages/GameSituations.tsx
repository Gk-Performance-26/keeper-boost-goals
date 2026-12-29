import { Link } from "react-router-dom";
import { Lock } from "lucide-react";
import { GameHeader } from "@/components/game/GameHeader";
import { SituationThumb } from "@/components/game/diagrams";
import { useSubscription } from "@/hooks/useSubscription";
import { useLanguage } from "@/contexts/LanguageContext";
import { SITUATIONS } from "@/lib/game";

const GameSituations = () => {
  const { t } = useLanguage();
  const { isActive, isLoading } = useSubscription();

  return (
    <div className="space-y-6 px-5 pt-20 pb-10">
      <GameHeader title={t("game.situations")} back="/game" />
      <div className="grid grid-cols-2 gap-3">
        {SITUATIONS.map(({ id, premium }) => {
          const locked = premium && !isActive && !isLoading;
          return (
            <Link
              key={id}
              to={locked ? "/subscription" : `/game/situations/${id}`}
              className="flex h-40 flex-col justify-between gap-3 rounded-[1.25rem] border border-border bg-card px-3 pb-3.5 pt-4 transition hover:border-primary/40"
            >
              <SituationThumb id={id} className="min-h-0 w-full flex-1" />
              <span className="flex items-center justify-between gap-2 text-[15px] font-semibold leading-tight">
                {t(`game.${id}.title`)}
                {locked && <Lock role="img" aria-label={t("trainings.premium")} className="h-4 w-4 flex-shrink-0 text-primary-glow" />}
              </span>
            </Link>
          );
        })}
      </div>
    </div>
  );
};

export default GameSituations;
