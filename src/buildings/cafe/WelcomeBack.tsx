// Coming back to a career left part-way.
//
// The career is eleven stages long, so most players play it over several
// visits — and walking back in after a few days, the room gave no sign of where
// they had got to beyond a posting on the chip. This says it: what you are,
// what you did last, what is waiting, and that leaving is always safe.
//
// Shown once a visit, on the way in, only when there is something to recap
// (moments.ts `recapFor`).
import type { Recap } from "./moments";

export function WelcomeBack({
  name,
  recap,
  onClose,
}: {
  name: string;
  recap: Recap;
  onClose: () => void;
}) {
  return (
    <div className="pointer-events-auto absolute inset-0 z-40 grid animate-fade-in place-items-center bg-ink/60 p-4 backdrop-blur-[2px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="welcome-back-title"
        className="w-[min(26rem,100%)] animate-pop-in rounded-2xl border-2 border-[#d9c9a3]/60 bg-[#151a24]/95 p-6 shadow-[0_28px_60px_-24px_rgb(0_0_0/0.9)]"
      >
        <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold/80">
          {recap.posting}
        </p>
        <h2 id="welcome-back-title" className="mt-1 font-display text-2xl font-semibold text-gold">
          Welcome back{name ? `, ${name}` : ""}
        </h2>

        <dl className="mt-4 space-y-3 text-sm leading-relaxed">
          {recap.last && (
            <div>
              <dt className="text-xs uppercase tracking-widest text-muted">Last time</dt>
              <dd className="text-text">{recap.last}</dd>
            </div>
          )}
          <div>
            <dt className="text-xs uppercase tracking-widest text-muted">Up next</dt>
            <dd className="text-text">{recap.next}</dd>
          </div>
        </dl>

        <p className="mt-4 text-xs leading-relaxed text-muted">
          The café keeps your place whenever you leave — even halfway through an answer.
        </p>

        <button
          autoFocus
          onClick={onClose}
          className="mt-5 w-full rounded-lg bg-gold px-5 py-2.5 text-sm font-medium text-ink transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 active:scale-[0.98]"
        >
          Carry on
        </button>
      </div>
    </div>
  );
}
