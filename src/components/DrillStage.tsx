import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Maximize, Minimize, Music, Pause, Play, RotateCcw, SkipForward, Volume2, VolumeX, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import { useBackToClose } from "@/hooks/useBackToClose";
import type { DrillPhase } from "@/hooks/useDrillTimer";
import { useViewport } from "@/hooks/useViewport";
import { preference } from "@/lib/preference";
import { cn } from "@/lib/utils";

const HIDE_AFTER_MS = 3000;
/** Com o telemóvel ao alto, os vídeos deitados abrem logo rodados, a encher o ecrã. */
const turnPreference = preference("gk-stage-turned", true);

interface Props {
  title: string;
  phase: DrillPhase;
  set: number;
  sets: number;
  left: number;
  /** Duração da fase, para a barra. */
  total: number;
  paused: boolean;
  /** Sem vídeo fica só o tempo, em grande. */
  video: ReactNode;
  /** O vídeo foi filmado com o telemóvel deitado. */
  wide: boolean;
  sound: boolean;
  music: boolean;
  onSound: () => void;
  onMusic: () => void;
  onPause: () => void;
  onResume: () => void;
  onSkip: () => void;
  onRestart: () => void;
  onClose: () => void;
}

/** O exercício em ecrã inteiro: só o vídeo, o tempo e os comandos. */
export function DrillStage(props: Props) {
  const { title, phase, set, sets, left, total, paused, video, wide, sound, music } = props;
  const { t } = useLanguage();
  const [turned, setTurned] = useState(turnPreference.isOn);
  const screen = useViewport();
  const canTurn = !!video && wide && screen.height > screen.width;
  const rotated = canTurn && turned;
  const width = rotated ? screen.height : screen.width;
  const height = rotated ? screen.width : screen.height;
  const lying = width > height;

  const isRest = phase === "rest";
  const showVideo = phase === "exercise" && !!video;
  const { idle, wake } = useIdle(showVideo && !paused && lying);
  // Com o ecrã deitado os comandos ficam por cima do vídeo, por isso desaparecem até se tocar no ecrã.
  const controls = cn("transition-opacity duration-300", idle && "pointer-events-none opacity-0");
  useBackToClose(props.onClose);

  const turn = () => {
    turnPreference.set(!turned);
    setTurned(!turned);
  };

  const frame: CSSProperties & Record<`--${string}`, string> = {
    width,
    height,
    // Ao rodar, o lado de cima do telemóvel passa a ser o lado esquerdo da imagem.
    "--top": rotated ? "var(--safe-right)" : "var(--safe-top)",
    "--right": rotated ? "var(--safe-bottom)" : "var(--safe-right)",
    "--bottom": rotated ? "var(--safe-left)" : "var(--safe-bottom)",
    "--left": rotated ? "var(--safe-top)" : "var(--safe-left)",
    transformOrigin: "0 0",
    transform: rotated ? `translateX(${screen.width}px) rotate(90deg)` : undefined,
  };

  return (
    <Dialog.Root open onOpenChange={(open) => !open && props.onClose()}>
      <Dialog.Portal>
        <Dialog.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            (event.currentTarget as HTMLElement).focus();
          }}
          onPointerDown={wake}
          onPointerMove={wake}
          className="fixed inset-0 z-50 overflow-hidden bg-black text-foreground outline-none animate-in fade-in-0"
        >
          <div className="absolute left-0 top-0" style={frame}>
            <div className="absolute inset-0">{video}</div>

            {!showVideo && (
              <div
                className={cn(
                  "absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black bg-gradient-to-br via-black to-black p-6 text-center",
                  isRest ? "from-secondary/40" : "from-primary/35",
                )}
              >
                <p className={cn("text-base font-bold uppercase tracking-[0.2em]", isRest ? "text-secondary" : "text-primary")}>
                  {paused ? t("player.paused") : phase === "countdown" ? t("player.getReady") : isRest ? t("player.rest") : title}
                </p>
                <span className="font-display font-bold leading-none tabular-nums" style={{ fontSize: Math.min(width * 0.5, height * 0.42) }}>
                  {left}
                </span>
                <p className="min-h-12 max-w-64 text-base text-muted-foreground">
                  {isRest ? t("player.nextSet", { set: set + 1, total: sets }) : canTurn && !turned && t("player.turnHint")}
                </p>
              </div>
            )}
            {showVideo && (
              <div
                className={cn(
                  "pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/85 to-transparent",
                  controls,
                )}
              />
            )}
            {showVideo && paused && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/60 font-display text-2xl">{t("player.paused")}</div>
            )}

            <header
              className={cn(
                "absolute inset-x-0 top-0 flex items-center gap-2 bg-gradient-to-b from-black/80 to-transparent pb-6 pl-[calc(1rem+var(--left))] pr-[calc(1rem+var(--right))] pt-[calc(0.75rem+var(--top))]",
                controls,
              )}
            >
              <IconButton label={t("player.exit")} onClick={props.onClose}>
                <X className="h-5 w-5" />
              </IconButton>
              <div className="min-w-0 flex-1 px-1">
                <Dialog.Title className="truncate font-display text-base leading-tight">{title}</Dialog.Title>
                <p className="text-xs text-muted-foreground">{t("player.set", { set, total: sets })}</p>
              </div>
              <IconButton label={t("player.sound")} pressed={sound} onClick={props.onSound}>
                {sound ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}
              </IconButton>
              <IconButton label={t("player.music")} pressed={music} onClick={props.onMusic}>
                <Music className="h-5 w-5" />
                {!music && <span className="absolute h-6 w-0.5 -rotate-45 rounded-full bg-current" />}
              </IconButton>
            </header>

            <footer
              className={cn(
                "absolute inset-x-0 bottom-0 flex gap-3 pb-[calc(1rem+var(--bottom))] pl-[calc(1rem+var(--left))] pr-[calc(1rem+var(--right))]",
                lying ? "items-end justify-between" : "flex-col",
              )}
            >
              <div className="flex items-end justify-between gap-3">
                <span
                  className={cn(
                    "font-display font-bold leading-none tabular-nums drop-shadow-[0_2px_10px_rgba(0,0,0,0.9)]",
                    !showVideo && "invisible",
                  )}
                  style={{ fontSize: lying ? Math.min(width * 0.14, height * 0.22) : Math.min(width * 0.3, height * 0.18) }}
                  aria-hidden
                >
                  {left}
                  <span className="text-[0.4em]">s</span>
                </span>
                {canTurn && !turned && (
                  <Button variant="outline" className="h-11 bg-black/40" onClick={turn}>
                    <Maximize className="h-5 w-5" /> {t("player.bigger")}
                  </Button>
                )}
              </div>
              <div className={cn("overflow-hidden bg-white/20", lying ? "absolute inset-x-0 bottom-0 h-1.5" : "h-2.5 rounded-full")}>
                <div
                  className={cn("h-full transition-[width] duration-300", isRest ? "bg-secondary" : "bg-primary")}
                  style={{ width: `${total > 0 ? (left / total) * 100 : 0}%` }}
                />
              </div>
              <div className={cn("flex gap-2", controls)}>
                <Button className="h-12 min-w-0 flex-1 px-6 text-base" onClick={paused ? props.onResume : props.onPause}>
                  {paused ? <Play className="h-5 w-5" /> : <Pause className="h-5 w-5" />}
                  {paused ? t("player.resume") : t("player.pause")}
                </Button>
                <Button size="icon" className="h-12 w-12 shrink-0" variant="outline" onClick={props.onSkip} aria-label={t("player.skip")}>
                  <SkipForward className="h-5 w-5" />
                </Button>
                <Button size="icon" className="h-12 w-12 shrink-0" variant="outline" onClick={props.onRestart} aria-label={t("player.restart")}>
                  <RotateCcw className="h-5 w-5" />
                </Button>
                {rotated && (
                  <Button size="icon" className="h-12 w-12 shrink-0" variant="outline" onClick={turn} aria-label={t("player.upright")}>
                    <Minimize className="h-5 w-5" />
                  </Button>
                )}
              </div>
            </footer>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Fica verdadeiro quando ninguém mexe no ecrã durante uns segundos. */
function useIdle(active: boolean) {
  const [idle, setIdle] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout>>();

  const wake = useCallback(() => {
    clearTimeout(timeout.current);
    setIdle(false);
    if (active) timeout.current = setTimeout(() => setIdle(true), HIDE_AFTER_MS);
  }, [active]);

  useEffect(() => {
    wake();
    return () => clearTimeout(timeout.current);
  }, [wake]);

  return { idle, wake };
}

function IconButton({ label, pressed, onClick, children }: { label: string; pressed?: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      className={cn(
        "relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition",
        pressed ? "border-primary/60 bg-primary/30" : "border-white/20 bg-black/40 text-foreground/80",
      )}
    >
      {children}
    </button>
  );
}
