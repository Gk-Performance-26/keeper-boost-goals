import { useEffect, useRef, useState, type ReactNode } from "react";
import { Loader2, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DrillStage } from "@/components/DrillStage";
import { MediaView } from "@/components/MediaView";
import { useDrillTimer, type DrillPhase } from "@/hooks/useDrillTimer";
import { useExerciseMusic } from "@/hooks/useExerciseMusic";
import { useSignedVideoUrl } from "@/hooks/useSignedVideoUrl";
import { useLanguage } from "@/contexts/LanguageContext";
import { COUNTDOWN_SECONDS, drillTiming, type Drill } from "@/lib/drills";
import { playCue, soundPreference, unlockSound } from "@/lib/cues";
import { useKeepAwake } from "@/lib/keepAwake";
import { musicPreference, preloadMusic } from "@/lib/music";
import { cn } from "@/lib/utils";

interface Props {
  trainingId: string;
  drillIndex: number;
  drill: Drill;
  title: string;
  onStart?: () => void;
  /** O temporizador chegou ao fim. */
  onDone: () => void;
  /** Saiu do exercício a meio. */
  onClose: () => void;
}

/**
 * Um exercício do princípio ao fim: explicação em vídeo na página e, ao começar,
 * contagem, séries e descansos em ecrã inteiro.
 * Sem vídeo (ou se o vídeo não abrir) funciona só com o temporizador.
 */
export function DrillPlayer({ trainingId, drillIndex, drill, title, onStart, onDone, onClose }: Props) {
  const { t } = useLanguage();
  const { seconds, sets, rest } = drillTiming(drill);

  const [explaining, setExplaining] = useState(!!drill.intro_video_url);
  const [brokenUrl, setBrokenUrl] = useState<string>();
  const [sound, setSound] = useState(soundPreference.isOn);
  const [music, setMusic] = useState(musicPreference.isOn);
  const musicPlays = sound && music;
  const [wide, setWide] = useState(true);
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
  const works = (video: typeof exercise) => hasVideo && !video.isError && (!video.data || video.data !== brokenUrl);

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
  const started = running || paused;

  useExerciseMusic(musicPlays && phase === "exercise" && !paused);
  useKeepAwake(explaining || started, `${explaining}-${phase}-${set}-${paused}`);

  // O vídeo já anda por trás da contagem e do descanso, para cada série abrir logo e do princípio.
  useEffect(() => {
    if (phase === "exercise" && loopVideo.current) loopVideo.current.currentTime = 0;
  }, [phase, set]);
  useEffect(() => {
    if (paused) loopVideo.current?.pause();
    else void loopVideo.current?.play().catch(() => {});
  }, [paused, phase]);

  const begin = () => {
    unlockSound();
    if (musicPlays) preloadMusic();
    setExplaining(false);
    timer.start();
    onStart?.();
  };

  const changeSound = (on: boolean) => {
    unlockSound();
    soundPreference.set(on);
    setSound(on);
  };

  const toggleMusic = () => {
    if (!sound) changeSound(true); // sem som não havia música para ouvir
    musicPreference.set(!musicPlays);
    setMusic(!musicPlays);
  };

  const preview = explaining ? explanation : exercise;
  const total = { idle: seconds, countdown: COUNTDOWN_SECONDS, exercise: seconds, rest, done: 1 }[phase];

  return (
    <div className="space-y-3">
      {drill.intro_video_url && (
        <div className="flex items-center gap-2">
          <Tab active={explaining}>{t("training.introVideo")}</Tab>
          <Tab active={!explaining} onClick={begin}>
            {t("training.exerciseVideo")}
          </Tab>
        </div>
      )}

      {started ? (
        <div className="aspect-video w-full rounded-2xl bg-black" />
      ) : works(preview) ? (
        preview.data ? (
          <MediaView
            key={explaining ? "explanation" : "exercise"}
            url={preview.data}
            type={explaining ? drill.intro_video_type ?? "upload" : exerciseType}
            autoplay={explaining}
            onShape={setWide}
            onEnded={explaining ? begin : undefined}
            onError={() => setBrokenUrl(preview.data)}
          />
        ) : (
          <div className="flex aspect-video w-full items-center justify-center rounded-2xl bg-black">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        )
      ) : (
        <div className="flex aspect-video w-full flex-col items-center justify-center gap-1 rounded-2xl bg-gradient-to-br from-primary/25 via-black to-black p-4 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary">{t("player.set", { set, total: sets })}</p>
          <span className="font-display text-7xl font-bold leading-none tabular-nums">{seconds}</span>
          {hasVideo && (
            <p className="text-xs text-muted-foreground">
              {t("player.unsupported")} {t("player.timerOnly")}
            </p>
          )}
        </div>
      )}

      <Button size="lg" className="w-full shadow-glow" onClick={begin}>
        <Play className="h-4 w-4" /> {explaining ? t("player.startNow") : t("player.start")}
      </Button>

      {started && (
        <DrillStage
          title={title}
          phase={phase}
          set={set}
          sets={sets}
          left={left}
          total={total}
          paused={paused}
          video={
            works(exercise) && exercise.data && (exerciseType === "upload" || phase === "exercise") ? (
              <MediaView
                fill
                loop
                autoplay
                url={exercise.data}
                type={exerciseType}
                videoRef={loopVideo}
                onShape={setWide}
                onError={() => setBrokenUrl(exercise.data)}
              />
            ) : null
          }
          wide={wide}
          sound={sound}
          music={musicPlays}
          onSound={() => changeSound(!sound)}
          onMusic={toggleMusic}
          onPause={timer.pause}
          onResume={timer.resume}
          onSkip={timer.skip}
          onRestart={begin}
          onClose={onClose}
        />
      )}
    </div>
  );
}

function Tab({ active, onClick, children }: { active: boolean; onClick?: () => void; children: ReactNode }) {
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
