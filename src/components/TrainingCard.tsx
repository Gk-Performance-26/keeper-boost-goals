import { Link } from "react-router-dom";
import { Check, Clock, Lock } from "lucide-react";
import { CategoryIcon } from "./CategoryIcon";
import { cn } from "@/lib/utils";
import { categoryLabel } from "@/lib/labels";
import type { CatalogTraining } from "@/lib/catalog";
import { useThumbnailUrls } from "@/hooks/useThumbnailUrls";
import { useTrainingCatalog } from "@/hooks/useTrainingCatalog";
import { useTranslatedText } from "@/hooks/useTranslatedTexts";
import { useLanguage } from "@/contexts/LanguageContext";

interface Props {
  training: CatalogTraining;
  /** Mostra um visto: já foi feito (usado no plano da semana). */
  done?: boolean;
}

export function TrainingCard({ training, done }: Props) {
  const { t } = useLanguage();
  const title = useTranslatedText(training.title);
  const { locked } = training;
  const color = training.category_color_token || "primary";
  // Todas as fotos da lista vêm num só pedido, partilhado por todos os cartões.
  const { data: catalog } = useTrainingCatalog();
  const photo = useThumbnailUrls((catalog ?? []).map((tr) => tr.thumbnail_url))[training.thumbnail_url ?? ""];

  return (
    <Link
      to={locked ? "/subscription" : `/trainings/${training.id}`}
      className={cn(
        "group relative block overflow-hidden rounded-2xl border p-3 shadow-card transition gradient-card",
        locked
          ? "border-primary/30 hover:border-primary/60"
          : "border-border/60 hover:border-primary/40 hover:shadow-glow",
      )}
    >
      <div className="flex items-center gap-3">
        <div
          className="relative flex h-20 w-20 flex-shrink-0 items-center justify-center overflow-hidden rounded-xl"
          style={{ backgroundColor: `hsl(var(--${color}) / 0.18)`, color: `hsl(var(--${color}))` }}
        >
          {photo ? (
            <img
              src={photo}
              alt=""
              loading="lazy"
              decoding="async"
              className={cn("h-full w-full object-cover", locked && "opacity-40")}
            />
          ) : (
            !locked && <CategoryIcon name={training.category_icon || "Target"} className="h-7 w-7" />
          )}
          {locked && <Lock className="absolute h-6 w-6 text-foreground" />}
          {done && !locked && (
            <span className="absolute inset-0 flex items-center justify-center bg-background/60">
              <Check className="h-8 w-8 text-primary" />
            </span>
          )}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
              {categoryLabel(t, training.category_slug, training.category_name)}
            </p>
            {training.is_premium && (
              <span className="flex-shrink-0 rounded-full bg-primary/20 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary">
                {t("trainings.premium")}
              </span>
            )}
          </div>
          <h3 className={cn("line-clamp-2 font-display text-base font-bold leading-snug", locked && "opacity-80")}>
            {title || training.title}
          </h3>
          <div className="mt-1.5 flex items-center gap-3 text-xs text-muted-foreground">
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {training.duration_minutes} {t("common.minutesShort")}
            </span>
            <span className="rounded-full bg-muted px-2 py-0.5 text-[10px]">{t(`level.${training.level}`)}</span>
          </div>
          {locked && (
            <p className="mt-1.5 text-[11px] font-semibold text-primary">{t("training.unlockWithPremium")} →</p>
          )}
        </div>
      </div>
    </Link>
  );
}
