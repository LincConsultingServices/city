// Sitting in the waiting area: what you are waiting for, and how long is left.
//
// The bench is where the "Next" card sends a player whose cheque is clearing,
// and where the ticket machine's queue makes sense, so it shows whichever of
// those is on. Getting up is always one key, or a step in any direction.
import { useEffect, useState } from "react";
import { ticketLabel, type Queue } from "./roomStore";
import { queueLine, timeLeft } from "./waiting";

export function WaitingSeat({
  queue,
  clearsAt,
  onStand,
}: {
  queue: Queue;
  clearsAt: Date | null;
  onStand: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!clearsAt) return;
    setNow(Date.now());
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [clearsAt?.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps

  const turn = queueLine(queue);
  const due = clearsAt !== null && clearsAt.getTime() <= now;

  return (
    <div className="pointer-events-none absolute bottom-24 left-1/2 z-10 -translate-x-1/2 animate-slide-up">
      <div className="pointer-events-auto w-[min(22rem,calc(100vw-2rem))] rounded-2xl border border-gold/60 bg-surface/95 px-5 py-3 text-text shadow-lg backdrop-blur">
        <p className="text-[11px] uppercase tracking-widest text-muted">Waiting area</p>
        {turn && (
          <div className="mt-1.5">
            <p className="flex justify-between text-sm tabular-nums">
              <span>
                Now serving <b>{ticketLabel(queue.serving, queue.service)}</b>
              </span>
              <span>
                Yours <b className="text-gold">{ticketLabel(queue.ticket!, queue.service)}</b>
              </span>
            </p>
            <p className="mt-0.5 text-xs text-muted">{turn}</p>
          </div>
        )}
        {clearsAt && (
          <div className="mt-1.5">
            <p className="flex justify-between text-sm">
              <span>Your cheque clears in</span>
              <b className="tabular-nums text-gold">
                {due ? "any moment" : timeLeft(clearsAt, now)}
              </b>
            </p>
            <p className="mt-0.5 text-xs text-muted">
              Meridian is collecting the money from the other bank.
            </p>
          </div>
        )}
        {!turn && !clearsAt && (
          <p className="mt-1.5 text-sm leading-relaxed">
            You're not waiting for anything just now. For window 1 or 2, take a ticket from the
            machine by the door.
          </p>
        )}
        <button onClick={onStand} className="mt-2.5 flex items-center gap-2 text-sm">
          <span className="rounded bg-gold px-1.5 py-0.5 text-xs font-semibold text-ink">E</span>
          <span className="font-semibold text-gold">stand up</span>
        </button>
      </div>
    </div>
  );
}
