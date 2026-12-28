import type { Ref } from "react";
import type { VideoSource } from "@/lib/drills";

interface Props {
  url: string;
  type: VideoSource;
  autoplay?: boolean;
  /** Vídeo de demonstração em ciclo, sem som nem comandos. */
  loop?: boolean;
  /** Ocupa todo o espaço que houver, sem cortar nada da imagem. */
  fill?: boolean;
  videoRef?: Ref<HTMLVideoElement>;
  /** Diz se o vídeo foi filmado com o telemóvel deitado, assim que se sabe. */
  onShape?: (wide: boolean) => void;
  onEnded?: () => void;
  onError?: () => void;
}

function embedUrl(url: string, type: VideoSource, autoplay: boolean, loop: boolean): string {
  if (!autoplay && !loop) return url;
  const separator = url.includes("?") ? "&" : "?";
  if (type === "youtube") {
    const id = url.match(/(?:embed\/|v=|youtu\.be\/)([\w-]+)/)?.[1];
    const loopParams = loop ? `&loop=1${id ? `&playlist=${id}` : ""}` : "";
    return `${url}${separator}autoplay=1&rel=0&playsinline=1&mute=1${loopParams}`;
  }
  return `${url}${separator}autoplay=1&muted=1${loop ? "&loop=1" : ""}`;
}

/** Mostra uma imagem, um vídeo carregado ou um vídeo do YouTube/Vimeo. */
export function MediaView({ url, type, autoplay = false, loop = false, fill = false, videoRef, onShape, onEnded, onError }: Props) {
  const frame = fill ? "h-full w-full bg-black object-contain" : "aspect-video w-full overflow-hidden rounded-2xl bg-black object-cover";

  if (type === "image") {
    return <img src={url} alt="" onError={onError} className={frame} />;
  }
  if (type === "upload") {
    return (
      <video
        ref={videoRef}
        src={url}
        controls={!loop}
        autoPlay={autoplay}
        loop={loop}
        muted={loop}
        playsInline
        preload="auto"
        onLoadedMetadata={(event) => onShape?.(event.currentTarget.videoWidth > event.currentTarget.videoHeight)}
        onEnded={onEnded}
        onError={onError}
        className={frame}
      />
    );
  }
  return (
    <div className={frame}>
      <iframe
        src={embedUrl(url, type, autoplay, loop)}
        title="Video"
        className="h-full w-full"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
      />
    </div>
  );
}
