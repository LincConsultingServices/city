// The "Next stage" card: a large, centred card shown once before a new stage,
// saying what the player is about to do and what finishes it.
//
// It belongs to no one building. Colours come from the theme tokens, so inside
// the bank it is Meridian blue and anywhere else it takes that place's accent.
// It is a pause, not a gate: the button, Escape or a click outside all carry on.
// A stage nobody has to do can offer a second, quieter button to skip it.
import { useEffect, type ReactNode } from "react";
import { audio } from "@/framework/audio/audioManager";
import { Icon } from "./Icon";
import { StageIcon } from "./StageIcon";
import type { StageIconName } from "./stageIcons";

export interface StageIntroCardProps {
  /** "Chapter 3", "Level 2"… */
  eyebrow: string;
  title: string;
  blurb: string;
  steps: readonly { icon: StageIconName; text: string }[];
  tip?: string;
  /** Who the stage is spent with. */
  portrait?: ReactNode;
  /** Under the portrait: "Mei Lin · teller, window 1". */
  host?: string;
  /** The picture on the right of the header. Defaults to the first step's. */
  hero?: StageIconName;
  onGo: () => void;
  /** For a stage that can be skipped. */
  skip?: { label: string; onSkip: () => void };
}

export function StageIntroCard({
  eyebrow,
  title,
  blurb,
  steps,
  tip,
  portrait,
  host,
  hero,
  onGo,
  skip,
}: StageIntroCardProps) {
  useEffect(() => {
    audio.play("ui_open");
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onGo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onGo]);

  const go = () => {
    audio.play("ui_close");
    onGo();
  };

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-30 grid animate-fade-in place-items-center overflow-y-auto bg-scrim/60 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={go}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="stage-intro-title"
        onClick={(e) => e.stopPropagation()}
        className="relative mt-6 w-full max-w-3xl animate-pop-in"
      >
        {/* The ribbon, sitting on the card's top edge. */}
        <div className="absolute -top-6 left-1/2 z-10 -translate-x-1/2">
          <div className="flex items-center gap-3 whitespace-nowrap rounded-2xl border-2 border-white/70 bg-gold px-7 py-2.5 font-display text-2xl font-bold text-ink shadow-lg">
            <span aria-hidden="true">›</span>
            Next Stage
            <span aria-hidden="true">‹</span>
          </div>
        </div>

        <div className="relative overflow-hidden rounded-[2rem] border-4 border-white/80 bg-surface shadow-2xl">
          {/* Header: who, what, why. */}
          <div className="flex items-center gap-5 px-6 pb-4 pt-12 sm:px-8">
            {portrait && (
              <div className="hidden shrink-0 flex-col items-center sm:flex">
                <div className="h-36 w-32 overflow-hidden">{portrait}</div>
                {host && (
                  <p className="mt-1 max-w-[9rem] text-center text-[11px] text-muted">{host}</p>
                )}
              </div>
            )}
            <div className="min-w-0 flex-1 border-line sm:border-l sm:pl-6">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">
                {eyebrow}
              </p>
              <h2
                id="stage-intro-title"
                className="mt-1 font-display text-3xl font-bold leading-tight text-text sm:text-4xl"
              >
                {title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-text sm:text-base">{blurb}</p>
            </div>
            <div className="relative hidden shrink-0 md:block" aria-hidden="true">
              <div className="grid h-28 w-28 place-items-center rounded-full bg-surface-2">
                <StageIcon name={hero ?? steps[0]?.icon ?? "star"} className="h-20 w-20" />
              </div>
              <span className="absolute -right-1 top-1 h-3 w-1.5 rotate-[30deg] rounded-full bg-[#f0a020]" />
              <span className="absolute right-3 -top-2 h-3 w-1.5 rotate-[10deg] rounded-full bg-[#f0a020]" />
            </div>
          </div>

          {/* What you'll do. */}
          <div className="relative mx-4 mt-3 rounded-2xl bg-surface-2 px-4 pb-4 pt-7 sm:mx-8">
            <p className="absolute -top-4 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-gold px-5 py-1.5 text-sm font-semibold text-ink shadow">
              In this stage, you will:
            </p>
            <ol className="grid gap-3 sm:grid-cols-3 sm:gap-0 sm:divide-x sm:divide-line">
              {steps.map((s, i) => (
                <li key={i} className="flex items-center gap-3 sm:px-3">
                  <span className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-surface shadow-sm">
                    <StageIcon name={s.icon} className="h-10 w-10" />
                  </span>
                  <span className="text-sm font-medium leading-snug text-text">{s.text}</span>
                </li>
              ))}
            </ol>
          </div>

          {tip && (
            <p className="mx-4 mt-4 flex items-start gap-3 rounded-2xl border border-[#f3d79a] bg-[#fff8e8] px-4 py-3 text-sm leading-relaxed text-text sm:mx-10">
              <Icon name="info" className="mt-0.5 h-5 w-5 text-[#d48a00]" />
              <span>
                <strong className="font-semibold">Tip:</strong> {tip}
              </span>
            </p>
          )}

          <div className="relative z-10 flex flex-wrap items-center justify-center gap-3 px-6 pb-8 pt-5">
            <button
              autoFocus
              onClick={go}
              className="flex items-center gap-3 rounded-full bg-gold px-12 py-3.5 font-display text-xl font-bold text-ink shadow-lg ring-4 ring-gold/20 transition hover:brightness-110 focus:outline-none focus-visible:ring-gold/50"
            >
              OK, Let&apos;s Go
              <Icon name="arrow-right" className="h-5 w-5" />
            </button>
            {skip && (
              <button
                onClick={() => {
                  audio.play("ui_close");
                  skip.onSkip();
                }}
                className="rounded-full border border-line bg-surface px-6 py-3 text-base font-semibold text-text hover:border-gold/60"
              >
                {skip.label}
              </button>
            )}
          </div>

          {/* The wave along the bottom edge. */}
          <svg
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full"
            viewBox="0 0 400 40"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              d="M0 22 C80 6 160 40 240 22 S360 8 400 20 V40 H0Z"
              fill="rgb(var(--c-gold))"
              opacity=".12"
            />
            <path
              d="M0 30 C90 16 170 44 260 28 S370 22 400 30 V40 H0Z"
              fill="rgb(var(--c-gold))"
              opacity=".18"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}
