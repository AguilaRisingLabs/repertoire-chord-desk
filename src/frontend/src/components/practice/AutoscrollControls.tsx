import { Button } from "@/components/ui/button";
import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type Speed = "slow" | "medium" | "fast";

/** Pixels per second scrolled at each speed. */
const SPEED_PX_PER_SECOND: Record<Speed, number> = {
  slow: 18,
  medium: 36,
  fast: 72,
};

const SPEED_OPTIONS: { value: Speed; label: string }[] = [
  { value: "slow", label: "Slow" },
  { value: "medium", label: "Medium" },
  { value: "fast", label: "Fast" },
];

/**
 * A simple autoscroll bar for the practice sheet. It starts paused; Play
 * scrolls the page smoothly downward at the chosen speed, Pause stops it, and
 * changing speed while playing takes effect on the next frame. The animation
 * loop is cancelled on unmount.
 */
export function AutoscrollControls() {
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState<Speed>("medium");

  // Read the live speed inside the animation loop without restarting it.
  const speedRef = useRef<Speed>(speed);
  speedRef.current = speed;

  useEffect(() => {
    if (!playing) return;

    let frame = 0;
    let last = performance.now();

    const step = (now: number) => {
      const elapsed = (now - last) / 1000;
      last = now;
      const delta = SPEED_PX_PER_SECOND[speedRef.current] * elapsed;
      const maxScroll =
        document.documentElement.scrollHeight - window.innerHeight;

      if (window.scrollY >= maxScroll - 1) {
        setPlaying(false);
        return;
      }
      window.scrollBy(0, delta);
      frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [playing]);

  return (
    <div
      data-ocid="practice.autoscroll_bar"
      className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-card px-4 py-3 shadow-subtle"
    >
      <span className="label-eyebrow">Autoscroll</span>

      <div className="flex items-center gap-2">
        <Button
          type="button"
          size="sm"
          data-ocid="practice.autoscroll_play_button"
          onClick={() => setPlaying(true)}
          disabled={playing}
          className="h-9 rounded-md"
        >
          <Play className="size-4" aria-hidden="true" />
          Play
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          data-ocid="practice.autoscroll_pause_button"
          onClick={() => setPlaying(false)}
          disabled={!playing}
          className="h-9 rounded-md"
        >
          <Pause className="size-4" aria-hidden="true" />
          Pause
        </Button>
      </div>

      <fieldset className="flex items-center gap-1 rounded-md border border-border bg-background p-0.5">
        <legend className="sr-only">Autoscroll speed</legend>
        {SPEED_OPTIONS.map((option) => (
          <button
            key={option.value}
            type="button"
            data-ocid={`practice.autoscroll_speed.${option.value}`}
            aria-pressed={speed === option.value}
            onClick={() => setSpeed(option.value)}
            className={
              speed === option.value
                ? "rounded-sm bg-primary px-2.5 py-1 text-xs font-semibold text-primary-foreground transition-smooth"
                : "rounded-sm px-2.5 py-1 text-xs font-medium text-muted-foreground transition-smooth hover:text-foreground"
            }
          >
            {option.label}
          </button>
        ))}
      </fieldset>

      <span
        data-ocid="practice.autoscroll_state"
        aria-live="polite"
        className="ml-auto text-sm font-medium text-foreground"
      >
        {playing ? "Playing" : "Paused"}
      </span>
    </div>
  );
}
