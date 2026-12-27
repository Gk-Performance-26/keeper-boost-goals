import { useState } from "react";
import { Loader2 } from "lucide-react";
import { MediaView } from "@/components/MediaView";
import { useSignedVideoUrl } from "@/hooks/useSignedVideoUrl";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";
import type { VideoSource } from "@/lib/drills";

interface Props {
  trainingId: string;
  url: string;
  type: VideoSource;
  introUrl?: string | null;
  introType?: VideoSource | null;
  /** Chamado quando acaba o vídeo principal (ou o de explicação, se só houver esse passo). */
  onEnded?: () => void;
}

/** Capa ou vídeo principal de um treino, com vídeo de explicação opcional. */
export function VideoPlayer({ trainingId, url, type, introUrl, introType, onEnded }: Props) {
  const { t } = useLanguage();
  const [showIntro, setShowIntro] = useState(!!introUrl);
  const [failed, setFailed] = useState(false);

  const signed = useSignedVideoUrl({
    trainingId,
    field: showIntro ? "intro" : "main",
    type: showIntro ? introType ?? "upload" : type,
    fallbackUrl: showIntro ? introUrl : url,
  });

  const select = (intro: boolean) => {
    setFailed(false);
    setShowIntro(intro);
  };

  return (
    <div className="space-y-2">
      {introUrl && (
        <div className="flex items-center gap-2">
          {[true, false].map((intro) => (
            <button
              key={String(intro)}
              type="button"
              onClick={() => select(intro)}
              className={cn(
                "rounded-full px-3 py-1.5 text-xs font-semibold transition",
                showIntro === intro
                  ? "bg-primary text-primary-foreground shadow-glow"
                  : "bg-muted/50 text-muted-foreground hover:bg-muted",
              )}
            >
              {intro ? t("training.introVideo") : t("training.exerciseVideo")}
            </button>
          ))}
        </div>
      )}
      {signed.isLoading ? (
        <div className="flex aspect-video w-full items-center justify-center rounded-2xl bg-black">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
        </div>
      ) : failed || signed.isError || !signed.data ? (
        <div className="flex aspect-video w-full items-center justify-center rounded-2xl bg-black p-4 text-center text-sm text-muted-foreground">
          {t("player.loadError")}
        </div>
      ) : (
        <MediaView
          key={signed.data}
          url={signed.data}
          type={showIntro ? introType ?? "upload" : type}
          autoplay={showIntro}
          onEnded={() => (showIntro ? select(false) : onEnded?.())}
          onError={() => setFailed(true)}
        />
      )}
    </div>
  );
}
