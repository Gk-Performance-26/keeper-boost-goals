import { useState } from "react";
import { ImageIcon, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLanguage } from "@/contexts/LanguageContext";
import { createThumbnailForTraining } from "@/lib/thumbnails";

interface Props {
  trainings: { id: string; video_type: string; thumbnail_url: string | null; is_published: boolean }[];
  onDone: () => void;
}

/** Cria, de uma vez, as fotos leves dos treinos que só têm a capa grande. */
export function ThumbnailsCard({ trainings, onDone }: Props) {
  const { t } = useLanguage();
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  // A função que abre a capa só trabalha com treinos publicados.
  const missing = trainings.filter((tr) => tr.video_type === "image" && !tr.thumbnail_url && tr.is_published);

  if (missing.length === 0 && !progress) return null;

  const create = async () => {
    let failed = 0;
    const total = missing.length;
    setProgress({ done: 0, total });
    for (const [i, tr] of missing.entries()) {
      try {
        await createThumbnailForTraining(tr.id);
      } catch (e) {
        failed++;
        console.error("thumbnail failed", tr.id, e);
      }
      setProgress({ done: i + 1, total });
    }
    setProgress(null);
    onDone();
    if (failed > 0) toast.error(t("admin.thumbsFailed", { count: failed }));
    else toast.success(t("admin.thumbsDone"));
  };

  return (
    <Card className="border-primary/40 bg-primary/5">
      <CardContent className="flex items-center gap-3 p-4">
        <ImageIcon className="h-6 w-6 flex-shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold">{t("admin.thumbsTitle", { count: missing.length })}</p>
          <p className="text-xs text-muted-foreground">
            {progress ? t("admin.thumbsWorking", progress) : t("admin.thumbsDesc")}
          </p>
        </div>
        <Button size="sm" onClick={create} disabled={!!progress}>
          {progress ? <Loader2 className="h-4 w-4 animate-spin" /> : t("admin.thumbsCreate")}
        </Button>
      </CardContent>
    </Card>
  );
}
