// "Yes, that click landed." One loading animation for the whole game, always
// with words that say what is happening ("Blocking your card…", not "Loading").
//
// The words are the caller's, because only the caller knows the situation. The
// colours are the theme's, so the same button is gold in the city, green in the
// café and blue in the bank.
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from "react";

/** Past this, the wait is worth admitting to. */
const SLOW_MS = 8000;

/** The turning ring. Takes the colour of the words beside it. */
export function Spinner({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={`inline-block shrink-0 animate-spin rounded-full border-2 border-current border-t-transparent ${className}`}
    />
  );
}

/** Three dots, for a person taking something in: people don't spin. */
export function ThinkingDots() {
  return (
    <span aria-hidden className="inline-flex items-center gap-1.5">
      {[0, 0.16, 0.32].map((delay) => (
        <span
          key={delay}
          style={{ animationDelay: `${delay}s` }}
          className="h-2.5 w-2.5 animate-think rounded-full bg-gold"
        />
      ))}
    </span>
  );
}

/** A wait with nothing to click: a list on its way, a door opening. */
export function WorkingLine({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <p role="status" className={`flex items-center gap-2.5 text-sm text-muted ${className}`}>
      <Spinner />
      <span>{children}</span>
    </p>
  );
}

/**
 * A button that does something slow. While its `onClick` promise is unsettled it
 * shows the animation and `working`, and further clicks do nothing — a second
 * click on "Pay" is a second payment. The buttons beside it go pale meanwhile
 * (index.css, `aria-busy`).
 *
 * `on` is for work started some other way, such as Enter in the box above it.
 */
export function WorkButton({
  working,
  onClick,
  on = false,
  disabled,
  className = "",
  children,
  ...rest
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> & {
  working: string;
  onClick: () => unknown;
  on?: boolean;
}) {
  const [running, setRunning] = useState(false);
  const [slow, setSlow] = useState(false);
  const inFlight = useRef(false);
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const busy = running || on;
  useEffect(() => {
    if (!busy) return;
    const t = window.setTimeout(() => setSlow(true), SLOW_MS);
    return () => {
      window.clearTimeout(t);
      setSlow(false);
    };
  }, [busy]);

  const click = () => {
    if (inFlight.current || on) return;
    const result = onClick();
    if (!(result instanceof Promise)) return;
    inFlight.current = true;
    setRunning(true);
    const over = () => {
      inFlight.current = false;
      if (alive.current) setRunning(false);
    };
    result.then(over, over);
  };

  return (
    <button
      type="button"
      {...rest}
      onClick={click}
      // Not `disabled` while working: that would drop the keyboard's place and
      // fade the one button that has something to say.
      disabled={disabled && !busy}
      aria-disabled={busy || undefined}
      aria-busy={busy || undefined}
      className={`${className} ${busy ? "cursor-progress" : ""}`}
    >
      {busy ? (
        <span className="inline-flex items-center justify-center gap-2">
          <Spinner className="h-[1em] w-[1em]" />
          <span role="status">{slow ? "Still working…" : working}</span>
        </span>
      ) : (
        children
      )}
    </button>
  );
}
