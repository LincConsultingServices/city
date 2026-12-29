// A place up close, the first time you use it: a drawing with its parts
// numbered, what it is, and when people use it (places.ts). The button leads
// straight on to the place itself; Escape closes the card and leaves it at that.
import { useEffect } from "react";
import { Icon } from "@/ui/Icon";
import type { Place } from "./places";
import { TourPicture } from "./TourPictures";

export function PlaceCard({
  place,
  onUse,
  onClose,
}: {
  place: Place;
  onUse: () => void;
  onClose: () => void;
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="pointer-events-auto absolute inset-0 z-30 grid animate-fade-in place-items-center overflow-y-auto bg-scrim/50 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="place-card-title"
        className="relative mt-6 w-full max-w-4xl animate-pop-in"
      >
        <div className="absolute -top-5 left-1/2 z-10 -translate-x-1/2">
          <div className="whitespace-nowrap rounded-2xl border-2 border-white/70 bg-gold px-6 py-2 font-display text-xl font-bold text-ink shadow-lg">
            First time here
          </div>
        </div>
        <div className="overflow-hidden rounded-[2rem] border-4 border-white/80 bg-surface shadow-2xl">
          <div className="grid gap-5 p-5 pt-9 md:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] md:p-7 md:pt-10">
            <div>
              <div className="overflow-hidden rounded-2xl border border-line bg-surface-2">
                <TourPicture station={place.station} className="block h-auto w-full" />
              </div>
              <p className="mt-3 rounded-xl bg-surface-2 px-3 py-2 text-xs leading-relaxed text-text">
                <span className="font-semibold">When people use it: </span>
                {place.when}
              </p>
            </div>
            <div className="min-w-0">
              <h2
                id="place-card-title"
                className="font-display text-3xl font-bold leading-tight text-text"
              >
                {place.title}
              </h2>
              {place.who && <p className="text-sm text-muted">{place.who}</p>}
              <p className="mt-2 text-sm leading-relaxed text-text">{place.what}</p>
              <ol className="mt-3 space-y-1.5">
                {place.parts.map((p, i) => (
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
            </div>
          </div>
          <div className="flex justify-end border-t border-line px-5 py-4 md:px-7">
            <button
              autoFocus
              onClick={onUse}
              className="flex shrink-0 items-center gap-2 rounded-full bg-gold px-7 py-2.5 font-display text-lg font-bold text-ink shadow-lg hover:brightness-110"
            >
              Got it
              <Icon name="arrow-right" className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
