// Rosa's walking tour (chapter 1), on screen.
//
// While you walk: Rosa's bubble at the bottom, with what she says and the row
// of stops, the next one lit. The orange marker on the floor shows where to
// go, and Rosa waits beside it.
// At the marker: the picture card, a drawing of the place with its parts
// numbered, what it is, when people use it, and when you will. "Next place"
// sends Rosa on to the next stop.
//
// The tour itself is data (tour.ts); the room store holds where you are in it.
import { useEffect } from "react";
import { Portrait } from "@/ui/Portrait";
import { BANK_CAST } from "@/ui/characters";
import { Icon } from "@/ui/Icon";
import { audio } from "@/framework/audio/audioManager";
import { endTour, TOUR, type TourStop } from "./tour";
import { useRoomStore } from "./roomStore";
import { TourPicture } from "./TourPictures";

export function WalkingTour() {
  const tour = useRoomStore((s) => s.tour);
  const near = useRoomStore((s) => s.nearStationId);
  const stop = tour ? TOUR[tour.stop] : null;

  // Stepping onto the marker opens the stop's card.
  useEffect(() => {
    if (!tour || tour.card || !stop || near !== stop.station) return;
    audio.play("ui_open");
    useRoomStore.getState().setTour({ ...tour, card: true });
  }, [tour, stop, near]);

  // The marker sits on the stop you're walking to.
  useEffect(() => {
    if (stop) useRoomStore.getState().setGuideStation(stop.station);
  }, [stop]);

  if (!tour || !stop) return null;
  const last = tour.stop === TOUR.length - 1;

  const next = () => {
    if (last) {
      audio.play("ui_confirm");
      endTour(true);
      useRoomStore
        .getState()
        .say(
          "Rosa: \u201cThat's the whole bank. Your first step is an account: Daniel at New Accounts will set it up. I've marked his desk for you.\u201d",
        );
      return;
    }
    audio.play("ui_click");
    const n = tour.stop + 1;
    useRoomStore.getState().setTour({ ...tour, stop: n, card: false });
    useRoomStore.getState().setRosaGoal(TOUR[n].station);
  };

  return tour.card ? (
    <TourCard stop={stop} index={tour.stop} last={last} onNext={next} />
  ) : (
    <WalkBubble
      stop={stop}
      index={tour.stop}
      onEnd={tour.replay ? () => endTour(false) : undefined}
    />
  );
}

/** The row of stops: done ones ticked, the current one lit. */
function StopRow({ index }: { index: number }) {
  return (
    <ol className="flex flex-wrap gap-1" aria-label="Tour stops">
      {TOUR.map((s, i) => (
        <li
          key={s.station}
          title={s.title}
          aria-current={i === index ? "step" : undefined}
          className={`grid h-6 w-6 place-items-center rounded-full text-[10px] font-bold ${
            i < index
              ? "bg-[#e3f3e6] text-[#1f5a2f]"
              : i === index
                ? "bg-[#f08c00] text-white"
                : "bg-surface-2 text-muted"
          }`}
        >
          {i < index ? "✓" : i + 1}
        </li>
      ))}
    </ol>
  );
}

/** While you walk: Rosa's line, the stops, and where to go. */
function WalkBubble({ stop, index, onEnd }: { stop: TourStop; index: number; onEnd?: () => void }) {
  const rosa = BANK_CAST.rosa;
  return (
    <div className="pointer-events-auto absolute bottom-6 left-1/2 z-30 w-[min(44rem,calc(100vw-2rem))] -translate-x-1/2 animate-slide-up">
      <div className="flex gap-4 rounded-2xl border border-gold/50 bg-surface/95 p-4 shadow-xl backdrop-blur">
        <Portrait look={rosa.look} artId="bank_rosa" className="h-20 w-auto shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-base font-semibold text-gold">
            {rosa.name}
            <span className="ml-2 text-[10px] font-normal uppercase tracking-widest text-muted">
              the tour · stop {index + 1} of {TOUR.length}
            </span>
          </p>
          <p key={index} className="mt-1 animate-fade-in text-sm leading-relaxed text-text">
            “{stop.walk}”
          </p>
          <p className="mt-2 flex items-center gap-2 text-xs font-semibold text-[#b86200]">
            <span className="inline-block h-2.5 w-2.5 animate-pulse rounded-full bg-[#f08c00]" />
            Walk to the orange marker at the {stop.title.toLowerCase()} (WASD or click).
          </p>
          <div className="mt-2 flex items-center justify-between gap-3">
            <StopRow index={index} />
            {onEnd && (
              <button
                onClick={() => {
                  audio.play("ui_close");
                  onEnd();
                }}
                className="shrink-0 rounded-full px-3 py-1 text-xs text-muted hover:text-text"
              >
                End the tour
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** At the marker: the picture card for this place. */
function TourCard({
  stop,
  index,
  last,
  onNext,
}: {
  stop: TourStop;
  index: number;
  last: boolean;
  onNext: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" || e.key === "Escape") {
        e.preventDefault();
        onNext();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onNext]);

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 grid animate-fade-in place-items-center overflow-y-auto bg-scrim/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-card-title"
        className="relative mt-6 w-full max-w-4xl animate-pop-in"
      >
        <div className="absolute -top-5 left-1/2 z-10 -translate-x-1/2">
          <div className="flex items-center gap-2 whitespace-nowrap rounded-2xl border-2 border-white/70 bg-gold px-6 py-2 font-display text-xl font-bold text-ink shadow-lg">
            Stop {index + 1} of {TOUR.length}
          </div>
        </div>
        <div className="overflow-hidden rounded-[2rem] border-4 border-white/80 bg-surface shadow-2xl">
          <div className="grid gap-5 p-5 pt-9 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:p-7 md:pt-10">
            <div>
              <div className="overflow-hidden rounded-2xl border border-line bg-surface-2">
                <TourPicture station={stop.station} className="block h-auto w-full" />
              </div>
              <p className="mt-3 rounded-xl bg-surface-2 px-3 py-2 text-xs leading-relaxed text-text">
                <span className="font-semibold">When people use it: </span>
                {stop.when}
              </p>
            </div>
            <div className="min-w-0">
              <h2
                id="tour-card-title"
                className="font-display text-3xl font-bold leading-tight text-text"
              >
                {stop.title}
              </h2>
              {stop.who && <p className="text-sm text-muted">{stop.who}</p>}
              <p className="mt-2 text-sm leading-relaxed text-text">{stop.what}</p>
              <ol className="mt-3 space-y-1.5">
                {stop.parts.map((p, i) => (
                  <li key={p.label} className="flex gap-2.5 text-sm leading-snug">
                    <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-[#f08c00] text-[11px] font-bold text-white">
                      {i + 1}
                    </span>
                    <span>
                      <strong className="font-semibold text-text">{p.label}.</strong>{" "}
                      <span className="text-text">{p.text}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <p className="mt-3 flex items-start gap-2 rounded-xl border border-[#f3d79a] bg-[#fff8e8] px-3 py-2 text-sm leading-relaxed text-text">
                <Icon name="info" className="mt-0.5 h-4 w-4 shrink-0 text-[#d48a00]" />
                <span>
                  <strong className="font-semibold">You&apos;ll use it: </strong>
                  {stop.journey}
                </span>
              </p>
            </div>
          </div>
          <div className="flex items-center justify-between gap-3 border-t border-line px-5 py-4 md:px-7">
            <StopRow index={index} />
            <button
              autoFocus
              onClick={onNext}
              className="flex shrink-0 items-center gap-2 rounded-full bg-gold px-7 py-2.5 font-display text-lg font-bold text-ink shadow-lg hover:brightness-110"
            >
              {last ? "Finish the tour" : "Got it, next place"}
              <Icon name="arrow-right" className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
