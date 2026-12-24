// The café's year, month by month: twelve thin bars of what was left over.
// Shown once, in the report at the door.
//
// One series, so one colour and no legend. A month that lost money hangs below
// the line and is not coloured as bad: the number says it. The month's figure
// is on hover and on keyboard focus, and in a table for anybody who can't see
// the bars.
import { useState } from "react";
import type { CafeBooks } from "@/framework/api";
import { money, nextLine, yearLine } from "./books";
import { ROLE_LABEL } from "./journey";

const HEIGHT = 96;
const JOBS = [ROLE_LABEL.employee, ROLE_LABEL.branch_manager, ROLE_LABEL.ceo];

export function YearBooks({ books }: { books: CafeBooks }) {
  const months = books.byMonth;
  const [at, setAt] = useState<number | null>(null);
  const hi = Math.max(0, ...months);
  const lo = Math.min(0, ...months);
  const span = hi - lo || 1;
  const zero = (hi / span) * HEIGHT;
  const next = nextLine(books);

  return (
    <section
      aria-labelledby="books-h"
      className="mt-6 rounded-xl border border-line/70 bg-surface-2/50 p-4"
    >
      <h3 id="books-h" className="text-xs uppercase tracking-widest text-muted">
        The café&rsquo;s money
      </h3>
      <dl className="mt-3 grid grid-cols-3 gap-3">
        <Sum label="Money in" value={books.yearIn} />
        <Sum label="Money out" value={books.yearOut} />
        <Sum label="Left over" value={books.yearLeft} />
      </dl>
      <p className="mt-3 text-sm leading-relaxed text-text">{yearLine(books)}</p>
      {next && <p className="mt-1 text-sm leading-relaxed text-muted">{next}</p>}

      {months.length > 1 && (
        <figure className="mt-4">
          <figcaption className="flex items-baseline justify-between gap-3 text-xs text-muted">
            <span>Left over each month</span>
            <span className="tabular-nums text-text" aria-hidden>
              {at === null ? " " : `Month ${at + 1}: ${money(months[at])}`}
            </span>
          </figcaption>
          <div
            className="relative mt-2 grid"
            style={{ height: HEIGHT, gridTemplateColumns: `repeat(${months.length}, 1fr)` }}
            onMouseLeave={() => setAt(null)}
          >
            <span aria-hidden className="absolute inset-x-0 h-px bg-line" style={{ top: zero }} />
            {months.map((m, i) => {
              const h = Math.max((Math.abs(m) / span) * HEIGHT, 1.5);
              return (
                <button
                  key={i}
                  type="button"
                  aria-label={`Month ${i + 1}: ${money(m)} left over`}
                  onMouseEnter={() => setAt(i)}
                  onFocus={() => setAt(i)}
                  onBlur={() => setAt(null)}
                  onClick={() => setAt(i)}
                  className="group relative h-full cursor-default focus-visible:outline-none"
                >
                  <span
                    aria-hidden
                    className={`absolute left-1/2 w-3.5 -translate-x-1/2 bg-gold group-focus-visible:ring-2 group-focus-visible:ring-gold/50 ${
                      m < 0 ? "rounded-b" : "rounded-t"
                    } ${at === null || at === i ? "opacity-80" : "opacity-40"}`}
                    style={{ height: h, top: m < 0 ? zero : zero - h }}
                  />
                </button>
              );
            })}
          </div>
          <div
            aria-hidden
            className="mt-1.5 grid text-center text-[11px] text-muted"
            style={{ gridTemplateColumns: `repeat(${Math.ceil(months.length / 4)}, 1fr)` }}
          >
            {JOBS.slice(0, Math.ceil(months.length / 4)).map((j) => (
              <span key={j}>{j}</span>
            ))}
          </div>
        </figure>
      )}
    </section>
  );
}

function Sum({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="mt-0.5 font-display text-lg tabular-nums text-text">{money(value)}</dd>
    </div>
  );
}
