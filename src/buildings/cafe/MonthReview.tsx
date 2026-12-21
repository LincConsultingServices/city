// The end of a month on a level: what the business did over it.
//
// ADR-007 §11 says revenue is shown at stage boundaries — the close of L1, L2
// and L3 — as that stage's total, and nowhere else. The boundary was there; the
// showing was not. Until now a player worked a whole level and walked straight
// into their review without ever seeing what the café made of it.
//
// What is on it, and what is kept off it:
//   - the month's change and where the business stands overall, signed but
//     never coloured — a red number is a verdict, and a month is four
//     decisions folded together precisely so that it is not one;
//   - a small line of where it stood after each level played;
//   - the room as it is now, in plain sentences (moments.ts).
// Nothing per decision, and no word for how the month went.
import { speakerFor, type CastId } from "./cast";
import { Sheet } from "./Sheet";
import type { Stage } from "./journey";
import type { World } from "./world";
import { roomLines, signedMoney, type TrailPoint } from "./moments";

export interface MonthReviewData {
  stage: Stage;
  /** Null when the close never reached the server: the room still has its say. */
  figures: { month: number; overall: number } | null;
  trail: TrailPoint[];
  world: World;
}

export function MonthReview({ data, onClose }: { data: MonthReviewData; onClose: () => void }) {
  const { stage, figures, trail, world } = data;
  const speaker = stage.hostNpc ? speakerFor(stage.hostNpc as CastId) : null;
  const lines = roomLines(world, figures?.overall);

  return (
    <Sheet
      label={`The end of the month: ${stage.title}`}
      speaker={speaker}
      line={
        figures
          ? "Here's how the month went."
          : "The figures haven't come through yet — they'll follow. Here's the room, anyway."
      }
      head={
        <p className="text-xs uppercase tracking-widest text-muted">
          End of the month · {stage.title}
        </p>
      }
    >
      {figures && (
        <dl className="grid grid-cols-2 gap-3">
          <Figure label="This month" value={signedMoney(figures.month)} />
          <Figure label="Since you were hired" value={signedMoney(figures.overall)} />
        </dl>
      )}

      {trail.length > 1 && <Trail points={trail} />}

      {lines.length > 0 && (
        <>
          <h3 className="mt-5 text-xs uppercase tracking-widest text-muted">The café now</h3>
          <ul className="mt-2 space-y-1 text-sm leading-relaxed text-text">
            {lines.map((l) => (
              <li key={l} className="flex gap-2">
                <span aria-hidden className="text-gold/70">
                  ·
                </span>
                {l}
              </li>
            ))}
          </ul>
        </>
      )}

      <button
        autoFocus
        onClick={onClose}
        className="mt-6 rounded-lg bg-gold px-5 py-2 text-sm font-medium text-ink transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 active:scale-[0.98]"
      >
        On to the next thing
      </button>
    </Sheet>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line/70 bg-surface-2/50 p-3">
      <dt className="text-xs uppercase tracking-widest text-muted">{label}</dt>
      <dd className="mt-1 font-display text-2xl tabular-nums text-text">{value}</dd>
    </div>
  );
}

/**
 * Where the business stood after each level: one series, so one hue and no
 * legend; thin bars from a zero line, rounded only at the data end; the value
 * beside each in the text colour. Negative totals grow left of the line.
 */
function Trail({ points }: { points: readonly TrailPoint[] }) {
  const values = points.map((p) => p.revenue);
  const lo = Math.min(0, ...values);
  const hi = Math.max(0, ...values);
  const span = hi - lo || 1;
  const zero = ((0 - lo) / span) * 100;

  return (
    <figure className="mt-5">
      <figcaption className="text-xs uppercase tracking-widest text-muted">
        Where the business stood after each level
      </figcaption>
      <div className="mt-3 space-y-2.5">
        {points.map((p) => {
          const at = ((p.revenue - lo) / span) * 100;
          const left = Math.min(at, zero);
          const width = Math.max(Math.abs(at - zero), 0.8);
          const negative = p.revenue < 0;
          return (
            <div key={p.stageId} className="grid grid-cols-[7.5rem_1fr_4.5rem] items-center gap-3">
              <span className="truncate text-xs text-muted">{p.title}</span>
              <div className="relative h-2.5" title={`${p.title}: ${signedMoney(p.revenue)}`}>
                {/* The zero line, recessive. */}
                <span
                  aria-hidden
                  className="absolute inset-y-[-3px] w-px bg-line"
                  style={{ left: `${zero}%` }}
                />
                <span
                  aria-hidden
                  className={`absolute inset-y-0 bg-gold/75 ${negative ? "rounded-l" : "rounded-r"}`}
                  style={{ left: `${left}%`, width: `${width}%` }}
                />
              </div>
              <span className="text-right text-xs tabular-nums text-text">
                {signedMoney(p.revenue)}
              </span>
            </div>
          );
        })}
      </div>
    </figure>
  );
}
