// Four months on a level: your pay for them, and what the café made of them.
//
// ADR-007 §11 says the business's money is shown at stage boundaries — the
// close of L1, L2 and L3 — as that stage's total, and nowhere else. Your pay is
// told month by month (§11.5): the level is over, its four decisions are made,
// and this is where you find out what each of them earned.
//
// What is on it, and what is kept off it:
//   - your pay, what each month paid and what happened in it, and where it went;
//   - money in, money out and what was left, signed but never coloured — a red
//     number is a verdict, and the total is four decisions folded together
//     precisely so that it is not one;
//   - a small line of what each level played left over;
//   - the room as it is now, in plain sentences (moments.ts).
// A percentage and a sentence say how a month went. There is no word for it —
// no best, no worst — and no colour, and what might have paid more is not said.
import { useEffect, useRef } from "react";
import type { CafeBooks, Payslip } from "@/framework/api";
import { money, monthName, payslipHead, payslipNote, wageOf } from "./books";
import { speakerFor, type CastId } from "./cast";
import { Sheet } from "./Sheet";
import type { Stage } from "./journey";
import type { World } from "./world";
import { roomLines, type TrailPoint } from "./moments";

export interface MonthReviewData {
  stage: Stage;
  /** Null when the close never reached the server: the room still has its say. */
  books: CafeBooks | null;
  payslip: Payslip | null;
  trail: TrailPoint[];
  world: World;
}

export function MonthReview({ data, onClose }: { data: MonthReviewData; onClose: () => void }) {
  const { stage, books, payslip, trail, world } = data;
  const speaker = stage.hostNpc ? speakerFor(stage.hostNpc as CastId) : null;
  // Enter closes it, but the card opens at the top: the browser's own autofocus
  // scrolls down to the button and takes your pay off the screen.
  const done = useRef<HTMLButtonElement>(null);
  useEffect(() => done.current?.focus({ preventScroll: true }), []);
  const lines = roomLines(world, books ? books.nowLeft - books.startLeft : undefined);

  return (
    <Sheet
      label={`Four months on: ${stage.title}`}
      speaker={speaker}
      line={
        books
          ? "Here's how the last four months went."
          : "The figures haven't come through yet — they'll follow. Here's the room, anyway."
      }
      head={
        <p className="text-xs uppercase tracking-widest text-muted">
          Four months on · {stage.title}
        </p>
      }
    >
      {payslip && (
        <div className="mb-4 rounded-xl border border-gold/40 bg-gold/5 px-4 py-3">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="text-xs uppercase tracking-widest text-gold">Your pay</h3>
            <span className="font-display text-2xl tabular-nums text-text">
              {money(payslip.total)}
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed text-muted">
            {payslipHead(payslip)}. {payslipNote(payslip)}
          </p>
          <Months payslip={payslip} />
        </div>
      )}

      {books && (
        <>
          <h3 className="text-xs uppercase tracking-widest text-muted">
            The café, these four months
          </h3>
          <dl className="mt-2 grid grid-cols-3 gap-3">
            <Figure label="Money in" value={money(books.in)} />
            <Figure label="Money out" value={money(books.out)} />
            <Figure label="Left over" value={money(books.left)} />
          </dl>
          <p className="mt-2 text-xs leading-relaxed text-muted">
            Money out is stock, rent, wages and your own pay. What you decide keeps moving the money
            in for the rest of the year.
          </p>
        </>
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

      {/* Always in view: on a short screen the rest scrolls behind it. */}
      <div className="sticky -bottom-5 -mx-6 rounded-b-2xl mt-4 border-t border-line/40 bg-[#151a24] px-6 pb-5 pt-3">
        <button
          ref={done}
          onClick={onClose}
          className="rounded-lg bg-gold px-5 py-2 text-sm font-medium text-ink transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 active:scale-[0.98]"
        >
          On to the next thing
        </button>
      </div>
    </Sheet>
  );
}

/** What each month paid: its share of the wage, and what happened in it. */
function Months({ payslip }: { payslip: Payslip }) {
  const lines = payslip.lines ?? [];
  const wage = wageOf(payslip);
  if (lines.length === 0) return null;
  return (
    <div className="mt-3 border-t border-gold/25 pt-3">
      {wage !== null && (
        <p className="text-xs leading-relaxed text-muted">
          A full month at this job is {money(wage)}. How each month went decided how much of it you
          earned.
        </p>
      )}
      <ol className="mt-2 divide-y divide-line/40">
        {lines.map((l) => (
          <li key={l.unitId} className="py-2.5">
            <div className="flex items-baseline gap-3 text-sm">
              <span className="min-w-0 flex-1 font-medium text-text">{monthName(l.unitId)}</span>
              <span className="shrink-0 tabular-nums text-gold">{l.percent}%</span>
              <span className="w-14 shrink-0 text-right tabular-nums text-text">
                {money(l.amount)}
              </span>
            </div>
            {l.note && <p className="mt-0.5 pr-28 text-xs leading-relaxed text-muted">{l.note}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-line/70 bg-surface-2/50 p-3">
      <dt className="text-xs uppercase tracking-widest text-muted">{label}</dt>
      <dd className="mt-1 font-display text-xl tabular-nums text-text">{value}</dd>
    </div>
  );
}

/**
 * What each level's four months left over: one series, so one hue and no
 * legend; thin bars from a zero line, rounded only at the data end; the value
 * beside each in the text colour. Negative totals grow left of the line.
 */
function Trail({ points }: { points: readonly TrailPoint[] }) {
  const values = points.map((p) => p.left);
  const lo = Math.min(0, ...values);
  const hi = Math.max(0, ...values);
  const span = hi - lo || 1;
  const zero = ((0 - lo) / span) * 100;

  return (
    <figure className="mt-5">
      <figcaption className="text-xs uppercase tracking-widest text-muted">
        Left over at each level
      </figcaption>
      <div className="mt-3 space-y-2.5">
        {points.map((p) => {
          const at = ((p.left - lo) / span) * 100;
          const left = Math.min(at, zero);
          const width = Math.max(Math.abs(at - zero), 0.8);
          const negative = p.left < 0;
          return (
            <div key={p.stageId} className="grid grid-cols-[7.5rem_1fr_4.5rem] items-center gap-3">
              <span className="truncate text-xs text-muted">{p.title}</span>
              <div className="relative h-2.5" title={`${p.title}: ${money(p.left)}`}>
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
              <span className="text-right text-xs tabular-nums text-text">{money(p.left)}</span>
            </div>
          );
        })}
      </div>
    </figure>
  );
}
