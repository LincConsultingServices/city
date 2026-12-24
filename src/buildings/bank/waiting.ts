// The words of the waiting area (WaitingSeat.tsx).
import type { Queue } from "./roomStore";

/** Time left as m:ss, never below zero. */
export function timeLeft(until: Date, now: number): string {
  const s = Math.max(0, Math.ceil((until.getTime() - now) / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** The line about your ticket, or null when you aren't in the queue. */
export function queueLine(q: Queue): string | null {
  if (q.ticket === null) return null;
  if (q.calledTo !== null) return `It's your turn. Please go to window ${q.calledTo}.`;
  const ahead = q.ticket - q.serving - 1;
  if (ahead <= 0) return "You're next.";
  return `${ahead} ${ahead === 1 ? "person" : "people"} ahead of you.`;
}
