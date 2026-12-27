import { useState } from "react";
import { Navigate, useLocation, useNavigate, useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { useInvalidateProfile, useProfile } from "@/hooks/useProfile";
import { useTrainingCatalog } from "@/hooks/useTrainingCatalog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Slider } from "@/components/ui/slider";
import { useToast } from "@/hooks/use-toast";
import { Award, Flame, Loader2, Sparkles, Star, Target, TrendingUp, Trophy } from "lucide-react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";
import { categoryLabel, labelOr } from "@/lib/labels";
import { trainingTip } from "@/lib/tips";
import { logUsage } from "@/lib/usage";
import { useLanguage } from "@/contexts/LanguageContext";

/** Resposta de complete_session. */
interface Result {
  xp_earned: number;
  bonus_xp?: number;
  current_streak: number;
  level?: number;
  level_up?: boolean;
  new_badges?: { slug: string; name: string }[];
  completed_goals?: { title: string; xp: number }[];
  challenge?: {
    current_count: number;
    target_count: number;
    xp_bonus: number;
    just_completed: boolean;
  } | null;
}

const CompleteSession = () => {
  const { id } = useParams();
  const location = useLocation();
  const { user } = useAuth();
  const { data: profile } = useProfile();
  const { data: catalog } = useTrainingCatalog();
  const invalidateProfile = useInvalidateProfile();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const navigate = useNavigate();
  const { t } = useLanguage();

  const [notes, setNotes] = useState("");
  const [rating, setRating] = useState(4);
  const [score, setScore] = useState<number | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const { data: training } = useQuery({
    queryKey: ["training-summary", id],
    enabled: !!id,
    queryFn: async () => {
      const { data } = await supabase
        .from("trainings")
        .select("id, title, level, xp_reward, category_id, categories(slug, name, color_token)")
        .eq("id", id!)
        .maybeSingle();
      return data;
    },
  });

  // Só se chega aqui depois de fazer os exercícios.
  if (!(location.state as { finished?: boolean } | null)?.finished) {
    return <Navigate to={`/trainings/${id}`} replace />;
  }

  if (!training) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-primary" />
      </div>
    );
  }

  const category = training.categories;

  const submit = async () => {
    if (!user || !profile) return;
    setSubmitting(true);
    try {
      const { data, error } = await supabase.rpc("complete_session", {
        _training_id: training.id,
        _rating: rating,
        _notes: notes || null,
        _skill_scores: score !== null && training.category_id ? [{ category_id: training.category_id, score }] : [],
      });
      if (error) throw error;
      setResult(data as unknown as Result);
      logUsage("training_done", training.id);
      invalidateProfile();
      ["sessions", "skill-scores", "user-badges", "user-goals", "weekly-challenge", "leaderboard"].forEach((key) =>
        queryClient.invalidateQueries({ queryKey: [key] }),
      );
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : t("complete.couldNotSave");
      toast({ title: t("complete.saveFailed"), description: msg, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  if (result) {
    const xp = result.xp_earned + (result.bonus_xp ?? 0);
    const { challenge } = result;
    const highlights = [
      result.level_up && { icon: TrendingUp, text: t("complete.levelUp", { level: result.level ?? 1 }) },
      ...(result.new_badges ?? []).map((b) => ({
        icon: Award,
        text: t("complete.newBadge", { name: labelOr(t, `badge.${b.slug}.name`, b.name) }),
      })),
      ...(result.completed_goals ?? []).map((g) => ({ icon: Target, text: t("complete.goalDone", { title: g.title, xp: g.xp }) })),
      challenge && challenge.current_count > 0 && {
        icon: Trophy,
        text: challenge.just_completed
          ? t("complete.challengeDone", { xp: challenge.xp_bonus })
          : t("complete.challengeCount", { current: challenge.current_count, target: challenge.target_count }),
      },
    ].filter((h): h is { icon: typeof Award; text: string } => !!h);

    return (
      <div className="space-y-6 px-5 pt-20 pb-6">
        <motion.div
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          className="flex flex-col items-center gap-3 text-center"
        >
          <div className="flex h-24 w-24 items-center justify-center rounded-full gradient-primary shadow-glow">
            <Trophy className="h-12 w-12 text-primary-foreground" />
          </div>
          <h1 className="font-display text-3xl">{t("complete.sessionComplete")}</h1>
          <p className="text-2xl font-bold text-gradient-primary">+{xp} XP</p>
          <p className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Flame className="h-4 w-4 text-secondary" /> {t("complete.streakDays")}: {result.current_streak}d
          </p>
          {result.xp_earned === 0 && <p className="text-sm text-muted-foreground">{t("complete.already")}</p>}
        </motion.div>

        {highlights.length > 0 && (
          <Card className="gradient-card border-primary/40">
            <CardContent className="space-y-3 p-4">
              {highlights.map(({ icon: Icon, text }) => (
                <p key={text} className="flex items-center gap-3 text-sm font-semibold">
                  <Icon className="h-5 w-5 flex-shrink-0 text-primary" /> {text}
                </p>
              ))}
            </CardContent>
          </Card>
        )}

        <Card className="gradient-card border-border/60">
          <CardContent className="space-y-2 p-4">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">{t("complete.coachFeedback")}</p>
            <p className="text-sm">
              {trainingTip(
                { id: training.id, level: training.level, category_slug: category?.slug, category_name: category?.name },
                score,
                catalog ?? [],
                t,
              )}
            </p>
          </CardContent>
        </Card>
        <div className="flex gap-3">
          <Button className="flex-1" variant="outline" onClick={() => navigate("/progress", { replace: true })}>
            {t("complete.seeProgress")}
          </Button>
          <Button className="flex-1 shadow-glow" onClick={() => navigate("/", { replace: true })}>
            {t("complete.doneBtn")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 px-5 pt-16 pb-6">
      <header>
        <p className="text-xs uppercase tracking-wider text-muted-foreground">{t("complete.selfAssessment")}</p>
        <h1 className="font-display text-2xl">{t("complete.howWasIt")}</h1>
      </header>

      <Card className="gradient-card border-border/60">
        <CardContent className="space-y-3 p-4">
          <p className="text-sm font-semibold">{t("complete.overallFeel")}</p>
          <div className="flex justify-between">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" onClick={() => setRating(n)} className="p-1" aria-label={`${n}/5`} aria-pressed={n === rating}>
                <Star
                  className={cn(
                    "h-8 w-8 transition",
                    n <= rating ? "fill-secondary text-secondary" : "text-muted-foreground",
                  )}
                />
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {category && (
        <Card className="gradient-card border-border/60">
          <CardContent className="space-y-4 p-4">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold">
                {t("complete.rateCategory", { category: categoryLabel(t, category.slug, category.name).toLowerCase() })}{" "}
                <span className="text-muted-foreground">{t("complete.scale")}</span>
              </p>
              <span className="font-display text-xl font-bold leading-none" style={{ color: `hsl(var(--${category.color_token}))` }}>
                {score ?? "–"}
              </span>
            </div>
            <Slider
              value={[score ?? 5]}
              onValueChange={([value]) => setScore(value)}
              min={0}
              max={10}
              step={1}
              className={cn(score === null && "opacity-50")}
              aria-label={categoryLabel(t, category.slug, category.name)}
            />
          </CardContent>
        </Card>
      )}

      <Card className="gradient-card border-border/60">
        <CardContent className="space-y-2 p-4">
          <p className="text-sm font-semibold">
            {t("complete.notes")} <span className="font-normal text-muted-foreground">({t("common.optional").toLowerCase()})</span>
          </p>
          <Textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value.slice(0, 500))}
            placeholder={t("complete.notesPlaceholder")}
            rows={3}
          />
          <p className="text-right text-[10px] text-muted-foreground">{notes.length}/500</p>
        </CardContent>
      </Card>

      <Button size="lg" className="w-full shadow-glow" onClick={submit} disabled={submitting}>
        {submitting ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <>
            <Sparkles className="h-4 w-4" /> {t("complete.save")}
          </>
        )}
      </Button>
    </div>
  );
};

export default CompleteSession;
