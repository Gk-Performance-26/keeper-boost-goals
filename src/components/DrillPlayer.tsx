import { useEffect, useRef, useState } from "react";
import { Loader2, Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MediaView } from "@/components/MediaView";
import { useDrillTimer, type DrillPhase } from "@/hooks/useDrillTimer";
import { useSignedVideoUrl } from "@/hooks/useSignedVideoUrl";
import { useLanguage } from "@/contexts/LanguageContext";
import { COUNTDOWN_SECONDS, drillTiming, type Drill } from "@/lib/drills";
import { isSoundOn, playCue, setSoundOn, unlockSound } from "@/lib/cues";
import { useKeepAwake } from "@/lib/keepAwake";
import { cn } from "@/lib/utils";

interface Props {
  trainingId: string;
  drillIndex: number;
  drill: Drill;
  onStart?: () => void;
  /** O temporizador chegou ao fim. */
  onDone: () => void;
}

/**
 * Um exercício do princípio ao fim: explicação em vídeo, contagem, séries e descansos.
 * Sem vídeo (ou se o vídeo não abrir) funciona só com o temporizador.
 */
export function DrillPlayer({ trainingId, drillIndex, drill, onStart, onDone }: Props) {
  const { t } = useLanguage();
  const { seconds, sets, rest } = drillTiming(drill);

  const [explaining, setExplaining] = useState(!!drill.intro_video_url);
  const [failed, setFailed] = useState(false);
  const [sound, setSound] = useState(isSoundOn);
  const loopVideo = useRef<HTMLVideoElement>(null);

  const explanation = useSignedVideoUrl({
    trainingId,
    drillIndex,
    field: "drill_intro",
    type: drill.intro_video_type ?? "upload",
    fallbackUrl: drill.intro_video_url,
  });
  const ownExercise = useSignedVideoUrl({
    trainingId,
    drillIndex,
    field: "drill_exercise",
    type: drill.exercise_video_type ?? "upload",
    fallbackUrl: drill.exercise_video_url,
  });
  // Sem vídeo próprio do exercício, repete-se o da explicação durante as séries.
  const exercise = drill.exercise_video_url ? ownExercise : explanation;
  const exerciseType = (drill.exercise_video_url ? drill.exercise_video_type : drill.intro_video_type) ?? "upload";
  const hasVideo = !!(drill.exercise_video_url || drill.intro_video_url);

  const timer = useDrillTimer({
    seconds,
    sets,
    rest,
    countdownSeconds: COUNTDOWN_SECONDS,
    onSecond: (left) => left <= 3 && playCue("tick"),
    onPhase: (phase: DrillPhase) => {
      if (phase === "exercise") playCue("go");
      if (phase === "rest") playCue("rest");
      if (phase === "done") {
        playCue("done");
        onDone();
      }
    },
  });
  const { phase, set, left, paused, running } = timer;

  useKeepAwake(explaining || running || paused, `${explaining}-${phase}-${set}-${paused}`);

  useEffect(() => {
    const video = loopVideo.current;
    if (!video) return;
    if (paused) video.pause();
    else void video.play().catch(() => {});
  }, [paused, phase, set]);

  const begin = () => {
    unlockSound();
    setExplaining(false);
    timer.start();
    onStart?.();
  };

  const showExplanation = () => {
    timer.stop();
    setFailed(false);
    setExplaining(true);
  };

  const toggleSound = () => {
    unlockSound();
    setSoundOn(!sound);
    setSound(!sound);
  };

  const media = explaining ? explanation : exercise;
  const mediaBroken = failed || media.isError;
  const showMedia = hasVideo && !mediaBroken && (explaining || phase === "exercise" || phase === "idle");
  const total = { idle: seconds, countdown: COUNTDOWN_SECONDS, exercise: seconds, rest, done: 1 }[phase];
  const isRest = phase === "rest";

  return (
    <div className="space-y-3">
      {drill.intro_video_url && (
        <div className="flex items-center gap-2">
          <Tab active={explaining} onClick={showExplanation}>
            {t("training.introVideo")}
          </Tab>
          <Tab active={!explaining} onClick={() => explaining && begin()}>
            {t("training.exerciseVideo")}
          </Tab>
        </div>
      )}

      {showMedia ? (
        media.isLoading || !media.data ? (
          <div className="flex aspect-video w-full items-center justify-center rounded-2xl bg-black">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <div className="relative">
            <MediaView
              key={explaining ? "explanation" : `exercise-${set}`}
              url={media.data}
              type={explaining ? drill.intro_video_type ?? "upload" : exerciseType}
              autoplay={explaining || phase === "exercise"}
              loop={!explaining && phase === "exercise"}
              videoRef={explaining ? undefined : loopVideo}
              onEnded={explaining ? begin : undefined}
              onError={() => setFailed(true)}
            />
            {paused && (
              <div className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/60 font-display text-lg">
                {t("player.paused")}
              </div>
            )}
          </div>
        )
      ) : (
        <div
          className={cn(
            "flex aspect-video w-full flex-col items-center justify-center gap-1 rounded-2xl bg-gradient-to-br via-black to-black p-4 text-center",
            isRest ? "from-secondary/30" : "from-primary/25",
          )}
        >
          <p className={cn("text-xs font-bold uppercase tracking-[0.2em]", isRest ? "text-secondary" : "text-primary")}>
            {paused
              ? t("player.paused")
              : phase === "countdown"
                ? t("player.getReady")
                : isRest
                  ? t("player.rest")
                  : phase === "done"
                    ? t("player.done")
                    : t("player.set", { set, total: sets })}
          </p>
          <span className="font-display text-7xl font-bold leading-none tabular-nums">{phase === "done" ? "✓" : left}</span>
          {isRest && (
            <p className="text-sm text-muted-foreground">{t("player.nextSet", { set: set + 1, total: sets })}</p>
          )}
          {mediaBroken && (explaining || phase === "idle") && (
            <p className="text-xs text-muted-foreground">
              {t("player.unsupported")} {t("player.timerOnly")}
            </p>
          )}
        </div>
      )}

      {explaining || phase === "idle" ? (
        <Button size="lg" className="w-full shadow-glow" onClick={begin}>
          <Play className="h-4 w-4" /> {explaining ? t("player.startNow") : t("player.start")}
        </Button>
      ) : (
        <div className="space-y-3 rounded-2xl border border-border/60 bg-muted/20 p-3">
          <div className="flex items-end justify-between gap-3">
            <span className="font-display text-4xl font-bold leading-none tabular-nums" aria-hidden>
              {left}
              <span className="text-lg text-muted-foreground">s</span>
            </span>
            <span className="text-sm text-muted-foreground">
              {isRest ? t("player.rest") : t("player.set", { set, total: sets })}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-muted">
            <div
              className={cn("h-full transition-[width] duration-300", isRest ? "bg-secondary" : "bg-primary")}
              style={{ width: `${total > 0 ? (left / total) * 100 : 0}%` }}
            />
          </div>
          <div className="flex gap-2">
            <Button className="h-11 min-w-0 flex-1 px-3" onClick={paused ? timer.resume : timer.pause}>
              {paused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
              {paused ? t("player.resume") : t("player.pause")}
            </Button>
            <Button size="icon" className="h-11 w-11 shrink-0" variant="outline" onClick={timer.skip} aria-label={t("player.skip")}>
              <SkipForward className="h-5 w-5" />
            </Button>
            <Button size="icon" className="h-11 w-11 shrink-0" variant="outline" onClick={begin} aria-label={t("player.restart")}>
              <RotateCcw className="h-5 w-5" />
            </Button>
            <Button
              size="icon"
              className="h-11 w-11 shrink-0"
              variant="outline"
              onClick={toggleSound}
              aria-label={sound ? t("player.soundOff") : t("player.soundOn")}
            >
              {sound ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function Tab({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "rounded-full px-3 py-1.5 text-xs font-semibold transition",
        active ? "bg-primary text-primary-foreground shadow-glow" : "bg-muted/50 text-muted-foreground hover:bg-muted",
      )}
    >
      {children}
    </button>
  );
}
