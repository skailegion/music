import { useEffect } from "react";
import { usePlayerStore } from "../store/usePlayerStore";

export function useGlobalShortcuts(seekBy: (delta: number) => void) {
  const togglePlay = usePlayerStore((s) => s.togglePlay);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable);

      if (isInput) return;

      if (e.code === "Space") {
        e.preventDefault();
        togglePlay();
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        seekBy(5);
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        seekBy(-5);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [togglePlay, seekBy]);
}

