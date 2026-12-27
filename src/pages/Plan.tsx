import { Link } from "react-router-dom";
import { ArrowLeft, Loader2, Moon } from "lucide-react";
import { format } from "date-fns";
import { enUS, pt } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { TrainingCard } from "@/components/TrainingCard";
import { useLanguage } from "@/contexts/LanguageContext";
import { useProfile } from "@/hooks/useProfile";
import { useWeeklyPlan } from "@/hooks/useWeeklyPlan";
import { cn } from "@/lib/utils";

const Plan = () => {
  const { t, lang } = useLanguage();
  const { data: profile } = useProfile();
  const plan = useWeeklyPlan();

  if (!profile || !plan) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 px-5 pt-16 pb-10">
      <header className="space-y-1">
        <div className="flex items-center gap-3">
          <Link to="/">
            <Button size="icon" variant="ghost" aria-label={t("common.back")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <h1 className="font-display text-2xl">{t("plan.title")}</h1>
        </div>
        <p className="text-sm text-muted-foreground">
          {t("plan.subtitle", { level: t(`level.${profile.experience_level}`).toLowerCase() })}
          {" · "}
          <Link to="/onboarding" className="text-primary underline underline-offset-2">
            {t("plan.changeLevel")}
          </Link>
        </p>
      </header>

      <div className="space-y-4">
        {plan.days.map((day) => (
          <section
            key={day.date.toISOString()}
            className={cn(
              "space-y-3 rounded-2xl border p-4",
              day.isToday ? "border-primary/60 bg-primary/5" : "border-border/60 bg-muted/10",
            )}
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-base font-bold first-letter:uppercase">
                {format(day.date, "EEEE", { locale: lang === "pt" ? pt : enUS })}
                {day.focus && <span className="font-normal text-muted-foreground"> · {t(`plan.focus.${day.focus}`)}</span>}
              </h2>
              {day.isToday && (
                <span className="rounded-full bg-primary px-2.5 py-0.5 text-[11px] font-bold text-primary-foreground">
                  {t("plan.today")}
                </span>
              )}
            </div>
            {day.focus ? (
              day.trainings.map((tr) => <TrainingCard key={tr.id} training={tr} done={day.doneIds.has(tr.id)} />)
            ) : (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Moon className="h-4 w-4" /> {t("plan.rest")}. {t("plan.restDesc")}
              </p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
};

export default Plan;
