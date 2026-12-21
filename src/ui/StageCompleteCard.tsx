// The "Stage complete" card: shown once, when every task of a stage is done,
// before the next stage's card. Same look as StageIntroCard: theme colours, so
// it takes the accent of whichever building it is in.
import { useEffect } from "react";
import { audio } from "@/framework/audio/audioManager";
import { Icon } from "./Icon";

export interface StageCompleteCardProps {
  /** "Chapter 3". */
  eyebrow: string;
  title: string;
  /** What was done, ticked. */
  done: readonly string[];
  /** One line on what comes next. */
  next?: string;
  onGo: () => void;
}

export function StageCompleteCard({ eyebrow, title, done, next, onGo }: StageCompleteCardProps) {
  useEffect(() => {
    audio.play("ui_confirm");
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onGo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onGo]);

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-30 grid animate-fade-in place-items-center overflow-y-auto bg-scrim/60 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={onGo}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="stage-done-title"
        onClick={(e) => e.stopPropagation()}
        className="relative mt-6 w-full max-w-xl animate-pop-in"
      >
        <div className="absolute -top-6 left-1/2 z-10 -translate-x-1/2">
          <div className="flex items-center gap-2 whitespace-nowrap rounded-2xl border-2 border-white/70 bg-[#2f8f4e] px-7 py-2.5 font-display text-2xl font-bold text-white shadow-lg">
            ✓ Stage complete
          </div>
        </div>
        <div className="overflow-hidden rounded-[2rem] border-4 border-white/80 bg-surface px-7 pb-7 pt-12 text-center shadow-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">{eyebrow}</p>
          <h2 id="stage-done-title" className="mt-1 font-display text-3xl font-bold text-text">
            {title}
          </h2>
          <ul className="mx-auto mt-4 max-w-sm space-y-2 text-left">
            {done.map((d) => (
              <li key={d} className="flex items-start gap-2.5 text-sm text-text">
                <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#e3f3e6] text-xs font-bold text-[#1f5a2f]">
                  ✓
                </span>
                {d}
              </li>
            ))}
          </ul>
          {next && <p className="mt-4 text-sm text-muted">{next}</p>}
          <button
            autoFocus
            onClick={onGo}
            className="mx-auto mt-5 flex items-center gap-3 rounded-full bg-gold px-10 py-3 font-display text-lg font-bold text-ink shadow-lg hover:brightness-110"
          >
            Next stage
            <Icon name="arrow-right" className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
