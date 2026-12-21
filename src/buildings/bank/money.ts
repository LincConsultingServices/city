// Small helpers for showing money move: a figure that counts to its new value,
// and the words an interest line is shown in.
import { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "@/lib/motion";

/** Count from one figure to another, easing out. Lands on `to` exactly. */
export function useCountUp(to: number, from: number = to, ms = 900, delayMs = 0): number {
  const [shown, setShown] = useState(from);
  const fromRef = useRef(from);
  useEffect(() => {
    const start = fromRef.current;
    fromRef.current = to;
    if (start === to || prefersReducedMotion()) {
      setShown(to);
      return;
    }
    let raf = 0;
    let t0 = 0;
    const step = (now: number) => {
      if (!t0) t0 = now;
      const p = Math.min(1, Math.max(0, (now - t0 - delayMs) / ms));
      const eased = 1 - (1 - p) ** 3;
      setShown(Math.round(start + (to - start) * eased));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, ms, delayMs]);
  return shown;
}

/** "+$3 interest — your money earned this", in the words the passbook uses. */
export const interestLine = (amount: number) => `+$${amount} interest — your money earned this`;
