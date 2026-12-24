// "3 months later": shown when finishing a chapter has moved the calendar on,
// between the Stage complete card and the next stage's. Same look as those two.
import { useEffect } from "react";
import { audio } from "@/framework/audio/audioManager";
import { Icon } from "@/ui/Icon";
import type { TimePassed } from "@/framework/api";
import { bankFinished, useBankStore } from "@/framework/bank/bankStore";
import { bankCalendar } from "@/framework/city/calendar";
import { monthsLater, timeLines } from "./bankTime";

export function TimePassedCard({ passed, onGo }: { passed: TimePassed; onGo: () => void }) {
  const account = useBankStore((s) => s.account);
  const deposits = useBankStore((s) => s.deposits);
  const loans = useBankStore((s) => s.loans);

  useEffect(() => {
    audio.play("ui_confirm");
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      onGo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onGo]);

  if (!account) return null;
  const lines = timeLines(passed, { account, deposits, loans });

  return (
    <div
      className="pointer-events-auto absolute inset-0 z-30 grid animate-fade-in place-items-center overflow-y-auto bg-scrim/70 p-4 backdrop-blur-sm"
      role="presentation"
      onClick={onGo}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="time-passed-title"
        onClick={(e) => e.stopPropagation()}
        className="relative mt-6 w-full max-w-xl animate-pop-in"
      >
        <div className="absolute -top-6 left-1/2 z-10 -translate-x-1/2">
          <h2
            id="time-passed-title"
            className="whitespace-nowrap rounded-2xl border-2 border-white/70 bg-[#0f4c98] px-7 py-2.5 font-display text-2xl font-bold text-white shadow-lg"
          >
            {monthsLater(passed.months)}…
          </h2>
        </div>
        <div className="overflow-hidden rounded-[2rem] border-4 border-white/80 bg-surface px-7 pb-7 pt-12 text-center shadow-2xl">
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-gold">
            {bankCalendar(passed.month)}
          </p>
          <ul className="mx-auto mt-4 max-w-md divide-y divide-line/50 text-left">
            {lines.map((l) => (
              <li
                key={l.text}
                className="flex items-baseline justify-between gap-4 py-2 text-sm text-text"
              >
                <span>{l.text}</span>
                {l.amount !== undefined && (
                  <span className="shrink-0 font-semibold tabular-nums">
                    {l.amount < 0 ? `−$${-l.amount}` : `+$${l.amount}`}
                  </span>
                )}
              </li>
            ))}
            <li className="flex items-baseline justify-between gap-4 py-2 text-sm font-semibold text-text">
              <span>In your account now</span>
              <span className="tabular-nums text-gold">${account.balance}</span>
            </li>
          </ul>
          <p className="mt-3 text-xs text-muted">
            {bankFinished(account)
              ? "Months pass here when you close them."
              : "Time moves on when you finish a chapter, never while you're away."}
          </p>
          <button
            autoFocus
            onClick={onGo}
            className="mx-auto mt-5 flex items-center gap-3 rounded-full bg-gold px-10 py-3 font-display text-lg font-bold text-ink shadow-lg hover:brightness-110"
          >
            Go on
            <Icon name="arrow-right" className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
