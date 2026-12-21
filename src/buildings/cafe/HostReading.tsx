// The wait while a stage settles, in the room rather than over it.
//
// `ui/Waiting` is a cup on a dark screen, and that stays for the stages nobody
// runs. But an interview is somebody reading what you wrote, and a shift ends
// with somebody cashing up — so when a stage has a host, the host is who you
// see, sitting across the box from you, saying so in their own words.
//
// What they say describes what is happening and nothing else (moments.ts). The
// lines stop at the last rather than cycling: a loop reads as stuck, a line
// that settles reads as slow.
import { useEffect, useState } from "react";
import { speakerFor, type CastId } from "./cast";
import { Sheet } from "./Sheet";
import type { Stage } from "./journey";

export function HostReading({ stage, lines }: { stage: Stage; lines: readonly string[] }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    // Keyed on the count, not the array: the caller builds a fresh one each
    // render, and restarting the timer on every render would never let it fire.
    const count = lines.length;
    const id = window.setInterval(() => setStep((n) => (n + 1 < count ? n + 1 : n)), 4200);
    return () => window.clearInterval(id);
  }, [lines.length]);

  const speaker = stage.hostNpc ? speakerFor(stage.hostNpc as CastId) : null;

  return (
    <Sheet label={`${speaker?.name ?? "Somebody"} is reading`} speaker={speaker} line={lines[step]}>
      <div role="status" className="flex items-center gap-2 text-xs text-muted">
        <span aria-hidden className="flex gap-1">
          {[0, 0.2, 0.4].map((d) => (
            <span
              key={d}
              style={{ animationDelay: `${d}s` }}
              className="h-1.5 w-1.5 animate-pulse rounded-full bg-gold/70"
            />
          ))}
        </span>
        <span className="sr-only">{lines[step]}</span>
        <span aria-hidden>One moment</span>
      </div>
    </Sheet>
  );
}
