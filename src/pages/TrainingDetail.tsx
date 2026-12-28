import { useEffect, useState } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { VideoPlayer } from "@/components/VideoPlayer";
import { DrillPlayer } from "@/components/DrillPlayer";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ArrowLeft, Check, Clock, Crown, Loader2, Lock, Sparkles, Trophy } from "lucide-react";
import { CategoryIcon } from "@/components/CategoryIcon";
import { useSubscription } from "@/hooks/useSubscription";
import { useTrainingCatalog } from "@/hooks/useTrainingCatalog";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTranslatedTexts } from "@/hooks/useTranslatedTexts";
import { unlockSound } from "@/lib/cues";
import { drillPrescription, type Drill, type VideoSource } from "@/lib/drills";
import { categoryLabel } from "@/lib/labels";
import { webPrice } from "@/lib/pricing";
import { isNativePurchasesSupported } from "@/lib/revenuecat";
import { logUsage } from "@/lib/usage";
import { cn } from "@/lib/utils";

const TrainingDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isActive: hasSub } = useSubscription();
  const { t, lang } = useLanguage();
  const [done, setDone] = useState<Set<number>>(new Set());
  const [openDrill, setOpenDrill] = useState<number | null>(null);
  const [showCompleteDialog, setShowCompleteDialog] = useState(false);

  const { data: catalog, isLoading: catalogLoading } = useTrainingCatalog();
  const { data: training, isLoading } = useQuery({
    queryKey: ["training", id, hasSub],
    enabled: !!id,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("trainings")
        .select("*, categories(*)")
        .eq("id", id!)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const drills = (training?.drills as unknown as Drill[]) || [];
  const equipment = training?.equipment ?? [];
  const summary = catalog?.find((tr) => tr.id === id);
  const translated = useTranslatedTexts([
    training?.title ?? summary?.title ?? "",
    training?.description ?? "",
    ...drills.map((d) => d.title ?? ""),
    ...drills.map((d) => d.reps ?? ""),
    ...equipment,
  ]);

  const trainingId = training?.id;
  useEffect(() => {
    if (trainingId) logUsage("training_open", trainingId);
  }, [trainingId]);

  if (isLoading || (!training && catalogLoading)) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const backButton = (
    <button
      onClick={() => navigate(-1)}
      className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft className="h-4 w-4" /> {t("common.back")}
    </button>
  );

  // Um treino premium sem acesso não vem do servidor: mostra-se só o convite.
  if (!training) {
    if (!summary?.locked) return <p className="p-8 pt-24 text-center">{t("common.notFound")}</p>;
    return (
      <div className="space-y-5 px-5 pt-16 pb-6">
        {backButton}
        <Card className="gradient-card border-primary/40 shadow-glow">
          <CardContent className="flex flex-col items-center gap-3 p-6 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/20">
              <Lock className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">{t("training.premiumContent")}</p>
              <h1 className="font-display text-xl">{translated[0] || summary.title}</h1>
              {!isNativePurchasesSupported() && (
                <p className="mt-1 text-sm text-muted-foreground">
                  {t("training.subscribeCta", { price: webPrice("monthly", lang) })}
                </p>
              )}
            </div>
            <Link to="/subscription" className="w-full">
              <Button size="lg" className="w-full shadow-glow">
                <Crown className="h-4 w-4" /> {t("training.becomePremium")}
              </Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isLocked = (d: Drill) => !!d.is_premium && !hasSub;
  const accessible = drills.flatMap((d, i) => (isLocked(d) ? [] : [i]));
  const lockedCount = drills.length - accessible.length;
  const doneCount = accessible.filter((i) => done.has(i)).length;
  const allDone = doneCount === accessible.length;

  const n = drills.length;
  const title = translated[0] || training.title;
  const drillTitle = (i: number) => translated[2 + i] || drills[i].title;
  const drillReps = (i: number) => translated[2 + n + i] || drills[i].reps;
  const equipmentLabel = (i: number) => translated[2 + 2 * n + i] || equipment[i];
  const description =
    translated[1] ||
    training.description ||
    (n > 0 ? t("training.includes", { list: drills.map((_, i) => drillTitle(i)).join(", ") }) : "");

  const finish = () => navigate(`/trainings/${training.id}/complete`, { state: { finished: true } });

  const open = (i: number | null) => {
    setOpenDrill(i);
    if (i === null) return;
    setTimeout(() => document.getElementById(`drill-${i}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 100);
  };

  /** Toque da pessoa: aproveita-se para o telemóvel deixar tocar os sinais sonoros. */
  const toggleOpen = (i: number) => {
    unlockSound();
    open(openDrill === i ? null : i);
  };

  const toggleDone = (i: number) =>
    setDone((current) => {
      const next = new Set(current);
      if (!next.delete(i)) next.add(i);
      return next;
    });

  const handleDrillDone = (i: number) => {
    logUsage("drill_done", training.id);
    const next = new Set(done).add(i);
    setDone(next);
    if (accessible.every((index) => next.has(index))) {
      open(null);
      setShowCompleteDialog(true);
    } else {
      open(accessible.find((index) => index > i && !next.has(index)) ?? accessible.find((index) => !next.has(index)) ?? null);
    }
  };

  return (
    <div className="space-y-5 px-5 pt-16 pb-6">
      {backButton}

      <VideoPlayer
        trainingId={training.id}
        url={training.video_url}
        type={training.video_type as VideoSource}
        introUrl={training.intro_video_url}
        introType={training.intro_video_type as VideoSource | null}
        onEnded={() => accessible.length > 0 && open(accessible[0])}
      />

      <header className="space-y-2">
        <div className="flex items-center gap-2 text-xs">
          {training.categories && (
            <span
              className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-semibold uppercase tracking-wider"
              style={{
                backgroundColor: `hsl(var(--${training.categories.color_token}) / 0.18)`,
                color: `hsl(var(--${training.categories.color_token}))`,
              }}
            >
              <CategoryIcon name={training.categories.icon} className="h-3 w-3" />
              {categoryLabel(t, training.categories.slug, training.categories.name)}
            </span>
          )}
          <span className="rounded-full bg-muted px-2.5 py-1">{t(`level.${training.level}`)}</span>
        </div>
        <h1 className="font-display text-2xl">{title}</h1>
        {description && <p className="break-words text-sm text-muted-foreground">{description}</p>}
        <div className="flex items-center gap-4 text-sm">
          <span className="flex items-center gap-1 text-muted-foreground">
            <Clock className="h-4 w-4" /> {training.duration_minutes} {t("common.minutesShort")}
          </span>
          <span className="flex items-center gap-1 text-primary">
            <Sparkles className="h-4 w-4" /> {training.xp_reward} XP
          </span>
        </div>
      </header>

      {equipment.length > 0 && (
        <Card className="gradient-card border-border/60">
          <CardContent className="p-4">
            <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">{t("training.equipment")}</p>
            <div className="flex flex-wrap gap-1.5">
              {equipment.map((e, i) => (
                <span key={e} className="rounded-full bg-muted px-2.5 py-1 text-xs">
                  {equipmentLabel(i)}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <section className="space-y-2">
        <h2 className="font-display text-lg">{t("training.drills")}</h2>
        <div className="space-y-2">
          {drills.map((d, i) => {
            if (isLocked(d)) {
              return (
                <Link
                  key={i}
                  to="/subscription"
                  className="flex w-full items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-3 text-left transition hover:border-primary/60 hover:bg-primary/10"
                >
                  <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full border-2 border-primary/40 bg-primary/10 text-primary">
                    <Lock className="h-3.5 w-3.5" />
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-1.5">
                      <p className="font-semibold opacity-80">{drillTitle(i)}</p>
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-primary">
                        <Crown className="h-2.5 w-2.5" /> {t("trainings.premium")}
                      </span>
                    </div>
                    <p className="text-xs text-primary">{t("training.subscribeToUnlock")}</p>
                  </div>
                </Link>
              );
            }
            const hasVideo = !!(d.exercise_video_url || d.intro_video_url);
            const isOpen = openDrill === i;
            const isDone = done.has(i);
            return (
              <div
                key={i}
                id={`drill-${i}`}
                className={cn(
                  "rounded-xl border transition",
                  isDone ? "border-primary/40 bg-primary/10" : "border-border bg-muted/30",
                )}
              >
                <div className="flex items-center gap-3 p-3">
                  <button
                    type="button"
                    onClick={() => toggleDone(i)}
                    className={cn(
                      "flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full border-2 transition",
                      isDone ? "border-primary bg-primary text-primary-foreground" : "border-border",
                    )}
                    aria-label={isDone ? t("training.markUndone") : t("training.markDone")}
                  >
                    {isDone && <Check className="h-4 w-4" />}
                  </button>
                  <button type="button" onClick={() => toggleOpen(i)} className="min-w-0 flex-1 text-left">
                    <p className={cn("font-semibold", isDone && "line-through opacity-70")}>{drillTitle(i)}</p>
                    <p className="text-xs text-muted-foreground">{drillPrescription(d, t, drillReps(i))}</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleOpen(i)}
                    className="flex-shrink-0 rounded-full bg-primary/15 px-3 py-1.5 text-[11px] font-semibold text-primary hover:bg-primary/25"
                  >
                    {isOpen ? t("training.hideVideo") : hasVideo ? t("training.watchDrill") : t("training.timer")}
                  </button>
                </div>
                {isOpen && (
                  <div className="px-3 pb-3">
                    <DrillPlayer
                      trainingId={training.id}
                      drillIndex={i}
                      drill={d}
                      title={drillTitle(i)}
                      onStart={() => logUsage("drill_start", training.id)}
                      onDone={() => handleDrillDone(i)}
                      onClose={() => open(null)}
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {lockedCount > 0 && (
          <p className="pt-1 text-center text-[11px] text-muted-foreground">
            {lockedCount} {t("training.lockedDrills")}
          </p>
        )}
      </section>

      <Button size="lg" className="w-full shadow-glow" disabled={!allDone} onClick={finish}>
        {allDone ? t("training.finish") : t("training.tickAll", { done: doneCount, total: accessible.length })}
      </Button>

      <Dialog open={showCompleteDialog} onOpenChange={setShowCompleteDialog}>
        <DialogContent className="max-w-sm gradient-card border-primary/40 shadow-glow p-0 overflow-hidden">
          <div className="space-y-5 p-6 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-primary/20 shadow-glow">
              <Trophy className="h-8 w-8 text-primary" />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">{t("training.doneEyebrow")}</p>
              <DialogTitle className="font-display text-2xl leading-tight">{t("training.doneTitle")}</DialogTitle>
              <DialogDescription className="text-sm text-muted-foreground">{t("training.doneDesc")}</DialogDescription>
            </div>
            <div className="flex flex-col gap-2">
              <Button size="lg" className="w-full shadow-glow" onClick={finish}>
                {t("training.finish")}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setShowCompleteDialog(false)}>
                {t("common.close")}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default TrainingDetail;
