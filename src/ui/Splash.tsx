// The wait before the street: the city at sunrise, its name, and how far the
// loading has got when that is known.
import { MorningCity } from "./MorningCity";
import { WorkingLine } from "./Working";

export function Splash({ line, pct }: { line: string; pct?: number }) {
  return (
    <div className="theme-morning absolute inset-0 z-20 grid place-items-center overflow-hidden bg-surface text-text">
      <MorningCity className="absolute inset-0 h-full w-full" />
      <div className="relative w-[min(26rem,86vw)] rounded-3xl border border-line/70 bg-surface p-8 text-center shadow-2xl">
        <h1 className="font-display text-4xl font-semibold tracking-wide text-title">CEO CITY</h1>
        {pct === undefined ? (
          <WorkingLine className="mt-3 justify-center">{line}</WorkingLine>
        ) : (
          <p className="mt-2 text-sm text-muted">{line}</p>
        )}
        {pct !== undefined && (
          <>
            <div
              className="mt-5 h-2 w-full overflow-hidden rounded-full bg-line/60"
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Loading the city"
            >
              <div
                className="h-full rounded-full bg-gold transition-[width] duration-200 ease-out"
                style={{ width: `${pct}%` }}
              />
            </div>
            <p className="mt-2 text-xs tabular-nums text-muted">{pct}%</p>
          </>
        )}
      </div>
    </div>
  );
}
