import { Link } from "react-router-dom";
import { SectionArt } from "@/components/game/diagrams";
import { useLanguage } from "@/contexts/LanguageContext";

const Game = () => {
  const { t } = useLanguage();
  const sections = [
    { to: "/game/situations", art: "situations", label: t("game.situations") },
    { to: "/game/tips", art: "tips", label: t("game.tips") },
    { to: "/game/match-day", art: "matchDay", label: t("game.matchDay") },
  ] as const;

  return (
    <div className="space-y-6 px-5 pt-20 pb-10">
      <h1 className="font-display text-3xl">{t("game.title")}</h1>
      <div className="space-y-3.5">
        {sections.map(({ to, art, label }) => (
          <Link
            key={to}
            to={to}
            className="flex h-40 items-center justify-between gap-3 rounded-[1.25rem] border border-border bg-card px-5 transition hover:border-primary/40"
          >
            <span className="w-min font-display text-[1.375rem] font-bold leading-tight tracking-tight">{label}</span>
            <SectionArt section={art} className="h-24 min-w-0" />
          </Link>
        ))}
      </div>
    </div>
  );
};

export default Game;
