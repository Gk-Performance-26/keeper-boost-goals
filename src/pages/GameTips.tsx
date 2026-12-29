import { GameHeader } from "@/components/game/GameHeader";
import { useLanguage } from "@/contexts/LanguageContext";

const GameTips = () => {
  const { t } = useLanguage();
  const tips = [
    { when: t("game.before"), tip: t("game.tip.before") },
    { when: t("game.during"), tip: t("game.tip.during") },
    { when: t("game.after"), tip: t("game.tip.after") },
  ];

  return (
    <div className="space-y-7 px-5 pt-20 pb-10">
      <GameHeader title={t("game.tips")} back="/game" />
      <ol className="space-y-3.5">
        {tips.map(({ when, tip }) => (
          <li key={when} className="space-y-1 rounded-[1.25rem] border border-border bg-card p-5">
            <p className="text-sm font-semibold text-primary-glow">{when}</p>
            <p className="font-display text-xl font-bold leading-snug tracking-tight">{tip}</p>
          </li>
        ))}
      </ol>
    </div>
  );
};

export default GameTips;
