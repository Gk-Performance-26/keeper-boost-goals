import { useState } from "react";
import { Check } from "lucide-react";
import { GameHeader } from "@/components/game/GameHeader";
import { useLanguage } from "@/contexts/LanguageContext";
import { GOAL_TYPES, MATCH_CHECKS, loadMatchDay, saveMatchDay, type MatchDay } from "@/lib/game";
import { cn } from "@/lib/utils";

const GameMatchDay = () => {
  const { t } = useLanguage();
  const [{ done, goal }, setMatchDay] = useState(loadMatchDay);

  const update = (next: MatchDay) => {
    setMatchDay(next);
    saveMatchDay(next);
  };

  return (
    <div className="space-y-7 px-5 pt-20 pb-10">
      <GameHeader title={t("game.matchDay")} back="/game" />

      <section className="space-y-3">
        <h2 className="font-display text-lg">{t("game.before")}</h2>
        <div className="space-y-2.5">
          {MATCH_CHECKS.map((id) => {
            const checked = done.includes(id);
            return (
              <button
                key={id}
                type="button"
                role="checkbox"
                aria-checked={checked}
                onClick={() => update({ goal, done: checked ? done.filter((d) => d !== id) : [...done, id] })}
                className="flex min-h-[3.625rem] w-full items-center gap-3.5 rounded-2xl border border-border bg-card px-4 text-left font-semibold transition hover:border-primary/40"
              >
                <span
                  className={cn(
                    "flex h-[1.625rem] w-[1.625rem] flex-shrink-0 items-center justify-center rounded-[0.5rem] border-2 transition",
                    checked ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/60",
                  )}
                >
                  {checked && <Check className="h-4 w-4" strokeWidth={4} />}
                </span>
                {t(`game.check.${id}`)}
              </button>
            );
          })}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-display text-lg">{t("game.goalQuestion")}</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {GOAL_TYPES.map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={goal === id}
              onClick={() => update({ done, goal: goal === id ? null : id })}
              className={cn(
                "min-h-[3.625rem] rounded-2xl border px-3 font-semibold transition",
                goal === id ? "border-primary bg-primary/25" : "border-border bg-card hover:border-primary/40",
              )}
            >
              {t(`game.goal.${id}`)}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          {goal && <p className="rounded-2xl bg-primary/20 p-4 font-semibold">{t(`game.week.${goal}`)}</p>}
        </div>
      </section>
    </div>
  );
};

export default GameMatchDay;
