import { useEffect, useState } from "react";
import { playMusic } from "@/lib/music";

/** Toca a música de fundo enquanto `playing` for verdade e a app estiver à vista. */
export function useExerciseMusic(playing: boolean) {
  const [visible, setVisible] = useState(() => !document.hidden);

  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);

  useEffect(() => (playing && visible ? playMusic() : undefined), [playing, visible]);
}
