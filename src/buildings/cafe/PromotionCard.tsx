// A promotion, marked.
//
// The career's biggest moments are the three times it moves you up — hired,
// running the branch, running the business — and until now they passed with
// nothing but a new posting on the chip. This stops the room for a breath: you
// in your new clothes, what the new job is, somebody who works there saying
// something about it, and a chime. The room's own reaction (everybody looking
// up) is the canvas's half of this, in CafeCanvas.
//
// Taking the job was the player's choice — every gate offers it whatever the
// interview went like — so celebrating it says nothing about how they did.
import { Portrait } from "@/ui/Portrait";
import { playerOutfitFor } from "@/ui/characters";
import { currentIdentity, lookOf, useIdentity } from "@/framework/player/identity";
import { ROLE_LABEL } from "./journey";
import { speakerFor } from "./cast";
import type { Promotion } from "./moments";

export function PromotionCard({
  promotion,
  onClose,
}: {
  promotion: Promotion;
  onClose: () => void;
}) {
  const identity = useIdentity((s) => s.identity) ?? currentIdentity();
  const you = lookOf(identity, playerOutfitFor(promotion.role));
  const colleague = speakerFor(promotion.from);

  return (
    <div className="pointer-events-auto absolute inset-0 z-40 grid animate-fade-in place-items-center bg-ink/70 p-4 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="promo-title"
        className="relative w-[min(30rem,100%)] animate-pop-in overflow-hidden rounded-2xl border-2 border-gold/60 bg-[#151a24] text-center shadow-[0_28px_60px_-24px_rgb(0_0_0/0.9)]"
      >
        {/* A warm glow behind you, and a few sparks over it. Decorative. */}
        <div
          aria-hidden
          className="relative h-48 bg-gradient-to-b from-gold/25 via-gold/5 to-transparent"
        >
          {[
            [12, 18, 0],
            [82, 24, 0.6],
            [24, 62, 1.1],
            [74, 58, 0.3],
            [50, 10, 0.9],
          ].map(([x, y, d]) => (
            <span
              key={`${x}-${y}`}
              style={{ left: `${x}%`, top: `${y}%`, animationDelay: `${d}s` }}
              className="absolute h-1.5 w-1.5 animate-soft-pulse rounded-full bg-gold"
            />
          ))}
          <Portrait
            look={you}
            className="absolute bottom-0 left-1/2 h-44 w-auto -translate-x-1/2 drop-shadow-[0_14px_24px_rgb(0_0_0/0.5)]"
          />
        </div>

        <div className="px-7 pb-7 pt-4">
          <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold/80">
            Promotion · {ROLE_LABEL[promotion.role]}
          </p>
          <h2 id="promo-title" className="mt-2 font-display text-3xl font-semibold text-gold">
            {promotion.title}
          </h2>
          <p className="mx-auto mt-3 max-w-sm text-sm leading-relaxed text-text">
            {promotion.blurb}
          </p>

          {colleague && (
            <figure className="mt-5 flex items-center gap-3 rounded-xl border border-line/70 bg-surface-2/50 p-3 text-left">
              <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-surface-2">
                <Portrait
                  look={colleague.look}
                  artId={colleague.id}
                  className="absolute -top-4 left-1/2 h-[7.5rem] w-auto max-w-none -translate-x-1/2"
                />
              </div>
              <div>
                <blockquote className="text-sm leading-snug text-text">
                  “{promotion.quote}”
                </blockquote>
                <figcaption className="mt-1 text-xs text-muted">
                  {colleague.name}
                  {colleague.role ? `, ${colleague.role}` : ""}
                </figcaption>
              </div>
            </figure>
          )}

          <button
            autoFocus
            onClick={onClose}
            className="mt-6 rounded-lg bg-gold px-6 py-2.5 text-sm font-medium text-ink transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 active:scale-[0.98]"
          >
            Let&apos;s go
          </button>
        </div>
      </div>
    </div>
  );
}
