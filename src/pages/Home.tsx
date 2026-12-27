import { useMemo, useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useProfile } from "@/hooks/useProfile";
import { LevelBar } from "@/components/LevelBar";
import { StreakBadge } from "@/components/StreakBadge";
import { XpRing } from "@/components/XpRing";
import { TrainingCard } from "@/components/TrainingCard";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Progress as ProgressBar } from "@/components/ui/progress";
import { NamePrompt } from "@/components/NamePrompt";
import { SocialLinks } from "@/components/SocialLinks";
import { CalendarDays, ChevronRight, Sparkles, Trophy, Check } from "lucide-react";
import { format, isToday } from "date-fns";
import { pt, enUS } from "date-fns/locale";
import gkLogo from "@/assets/gk-logo.jpg";
import { useSessions } from "@/hooks/useSessions";
import { useSubscription } from "@/hooks/useSubscription";
import { useTrainingCatalog } from "@/hooks/useTrainingCatalog";
import { useWeeklyChallenge } from "@/hooks/useWeeklyChallenge";
import { useWeeklyPlan } from "@/hooks/useWeeklyPlan";
import { recommendTrainings } from "@/lib/recommend";
import type { PlayingStyle } from "@/lib/gamification";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTranslatedTexts } from "@/hooks/useTranslatedTexts";

const Home = () => {
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { isTrialActive, hasPaidSub, trialDaysLeft } = useSubscription();
  const { t, lang } = useLanguage();

  // Trial welcome banner: shown once per user (per device) on first Home visit,
  // then dismissed forever. Independent of trial status so it always shows the
  // first time after signup / login (Google, Apple, email).
  const trialBannerKey = user ? `trial-welcome-dismissed-${user.id}` : null;
  const [showTrialBanner, setShowTrialBanner] = useState(false);

  useEffect(() => {
    // Wait for the user and the paid-sub check to settle.
    if (!trialBannerKey || !user) {
      setShowTrialBanner(false);
      return;
    }
    // Don't show to users who already pay — they don't need a trial pitch.
    // Also don't show if the trial has already ended — only new users in their
    // active trial window should see the welcome modal.
    if (hasPaidSub || !isTrialActive) {
      setShowTrialBanner(false);
      return;
    }
    const alreadyDismissed = localStorage.getItem(trialBannerKey) === "1";
    setShowTrialBanner(!alreadyDismissed);
  }, [trialBannerKey, user, hasPaidSub, isTrialActive]);

  const dismissTrialBanner = () => {
    if (trialBannerKey) localStorage.setItem(trialBannerKey, "1");
    setShowTrialBanner(false);
  };

  const { data: catalog } = useTrainingCatalog();
  const { data: sessions } = useSessions();
  const { data: challenge } = useWeeklyChallenge();
  const plan = useWeeklyPlan();

  const recommended = useMemo(
    () =>
      catalog && profile
        ? recommendTrainings(
            catalog,
            {
              id: profile.user_id,
              level: profile.experience_level,
              styles: profile.playing_styles as PlayingStyle[],
              goal: profile.training_goal,
            },
            sessions ?? [],
          )
        : [],
    [catalog, profile, sessions],
  );

  const todayXp = (sessions ?? [])
    .filter((s) => isToday(new Date(s.completed_at)))
    .reduce((sum, s) => sum + s.xp_earned, 0);

  const [challengeTitle, challengeDesc] = useTranslatedTexts([challenge?.title, challenge?.description]);

  if (!profile) return null;

  return (
    <div className="space-y-6 px-5 pt-24">
      {/* Brand hero */}
      <div className="relative -mx-5 -mt-8 overflow-hidden px-5 pt-6 pb-8">
        {/* Glow background */}
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(ellipse at 50% 30%, hsl(var(--primary) / 0.35) 0%, hsl(var(--primary) / 0.12) 35%, transparent 70%)",
          }}
        />
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            {/* Outer glow ring */}
            <div
              aria-hidden
              className="absolute inset-0 -m-3 rounded-full blur-2xl"
              style={{ background: "hsl(var(--primary) / 0.45)" }}
            />
            <div
              aria-hidden
              className="absolute inset-0 -m-1 rounded-3xl"
              style={{
                background:
                  "conic-gradient(from 180deg at 50% 50%, hsl(var(--primary)) 0deg, transparent 120deg, hsl(var(--primary)) 240deg, transparent 360deg)",
                opacity: 0.4,
                filter: "blur(8px)",
              }}
            />
            <div className="relative h-40 w-64 overflow-hidden rounded-3xl shadow-glow ring-1 ring-primary/40">
              <img
                src={gkLogo}
                alt="GK Performance Hub"
                className="h-full w-full object-cover scale-110"
                style={{ objectPosition: "center 80%" }}
              />
            </div>
          </div>
          <SocialLinks />
        </div>
      </div>

      {/* Header */}
      <header className="flex items-start justify-between">
        <div>
          <p className="text-sm text-muted-foreground">
            {format(new Date(), lang === "pt" ? "EEEE, d 'de' LLLL" : "EEEE, d LLLL", { locale: lang === "pt" ? pt : enUS })}
          </p>
          <h1 className="font-display text-3xl">
            {t("home.greeting")}, {profile.display_name?.split(" ")[0] || t("profile.fallbackName")} 🧤
          </h1>
        </div>
        <StreakBadge streak={profile.current_streak} />
      </header>

      {!profile.display_name && <NamePrompt />}

      {/* Trial welcome modal — shows once automatically after first login */}
      <Dialog open={showTrialBanner} onOpenChange={(open) => { if (!open) dismissTrialBanner(); }}>
        <DialogContent className="max-w-sm gradient-card border-primary/40 shadow-glow p-0 overflow-hidden">
          <div className="space-y-5 p-6 text-center">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">
                {t("sub.trialModalEyebrow")}
              </p>
              <DialogTitle className="font-display text-2xl leading-tight">{t("sub.trialModalTitle")}</DialogTitle>
            </div>

            <ul className="space-y-2.5 text-left">
              {[t("sub.benefit1"), t("sub.benefit2"), t("sub.benefit4")].map((b) => (
                <li key={b} className="flex items-start gap-2.5 text-sm">
                  <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-primary" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>

            <div className="rounded-xl bg-primary/10 px-4 py-3">
              <p className="font-display text-3xl text-primary">{trialDaysLeft}</p>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">
                {trialDaysLeft === 1 ? t("sub.trialDayLeft") : t("sub.trialDaysLeft")}
              </p>
            </div>

            <Button size="lg" className="w-full shadow-glow" onClick={dismissTrialBanner}>
              {t("sub.trialModalCta")}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* XP / Level summary */}
      <Card className="gradient-card border-border/60 shadow-card">
        <CardContent className="flex items-center gap-4 p-4">
          <XpRing current={todayXp} goal={profile.daily_xp_goal} />
          <div className="flex-1 space-y-2">
            <p className="text-xs uppercase tracking-wider text-muted-foreground">{t("home.dailyGoal")}</p>
            <LevelBar totalXp={profile.total_xp} />
          </div>
        </CardContent>
      </Card>

      {/* Weekly plan */}
      {plan && (
        <Link to="/plan" className="block">
          <Card className="gradient-card border-primary/40 shadow-card transition hover:border-primary/70">
            <CardContent className="flex items-center gap-3 p-4">
              <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-primary/20 text-primary">
                <CalendarDays className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] uppercase tracking-wider text-primary">{t("plan.title")}</p>
                <p className="font-display text-base font-bold">
                  {plan.today.focus
                    ? t("home.planToday", { focus: t(`plan.focus.${plan.today.focus}`) })
                    : t("home.planRest")}
                </p>
                {plan.today.trainings.length > 0 && (
                  <p className="text-xs text-muted-foreground">
                    {plan.today.doneIds.size === plan.today.trainings.length
                      ? t("home.planDone")
                      : t("home.planCount", { done: plan.today.doneIds.size, total: plan.today.trainings.length })}
                  </p>
                )}
              </div>
              <ChevronRight className="h-5 w-5 flex-shrink-0 text-muted-foreground" />
            </CardContent>
          </Card>
        </Link>
      )}

      {/* Weekly challenge */}
      {challenge && (
        <Card className="border-secondary/40 bg-gradient-to-br from-secondary/15 to-transparent">
          <CardContent className="space-y-3 p-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-secondary/20 text-secondary">
                <Trophy className="h-6 w-6" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[11px] uppercase tracking-wider text-muted-foreground">{t("home.weeklyChallenge")}</p>
                <p className="font-display text-base font-bold">{challengeTitle || challenge.title}</p>
                <p className="text-xs text-muted-foreground">
                  {challenge.completed
                    ? t("home.challengeDone", { xp: challenge.xp_bonus })
                    : challengeDesc || challenge.description}
                </p>
              </div>
            </div>
            <div className="space-y-1">
              <ProgressBar
                value={challenge.completed ? 100 : (challenge.current_count / challenge.target_count) * 100}
                className="h-2 bg-muted"
              />
              <div className="flex justify-between text-[11px] text-muted-foreground">
                <span>
                  {t("home.challengeCount", {
                    current: challenge.completed ? challenge.target_count : challenge.current_count,
                    target: challenge.target_count,
                  })}
                </span>
                <span>{t("home.challengeReward", { xp: challenge.xp_bonus })}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Recommended */}
      <section className="space-y-3 pt-6">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg">
            <Sparkles className="mr-1.5 inline h-4 w-4 text-primary" />
            {t("home.todayPicks")}
          </h2>
          <Link to="/trainings" className="flex items-center text-xs text-muted-foreground hover:text-foreground">
            {t("common.all")} <ChevronRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="space-y-3">
          {recommended.map((tr) => (
            <TrainingCard key={tr.id} training={tr} />
          ))}
        </div>
      </section>

      <Link to="/trainings" className="block">
        <Button size="lg" className="w-full shadow-glow">
          {t("home.browseAll")}
        </Button>
      </Link>
    </div>
  );
};

export default Home;
