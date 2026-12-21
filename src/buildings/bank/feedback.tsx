// Money you can watch move. When cash crosses the counter, coins fly between
// your wallet and your account, the balance counts to its new figure, and a
// receipt feeds out of Mei's printer — so the numbers on the slip become
// something that happened, not just something that changed.
//
// All of it respects reduced motion: the figures land at once and nothing flies.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useCountUp } from "./money";
import { prefersReducedMotion } from "@/lib/motion";
import { audio } from "@/framework/audio/audioManager";
import type { StatementLine } from "@/framework/api";

const COINS = 6;
/** A coin's width, so it lands inside the lane rather than past it. */
const COIN_PX = 14;

/**
 * Your wallet on one side, your account on the other, and the money crossing
 * between them. A deposit flies right, a withdrawal flies left.
 */
export function MoneyMove({
  amount,
  walletBefore,
  balanceBefore,
  direction,
}: {
  amount: number;
  walletBefore: number;
  balanceBefore: number;
  direction: "in" | "out";
}) {
  const reduced = prefersReducedMotion();
  const sign = direction === "in" ? 1 : -1;
  const walletAfter = walletBefore - sign * amount;
  const balanceAfter = balanceBefore + sign * amount;
  // The figures move while the coins are in the air.
  const wallet = useCountUp(walletAfter, walletBefore, 900, 150);
  const balance = useCountUp(balanceAfter, balanceBefore, 900, 350);
  // How far the coins fly: the width of the lane between the two figures.
  const lane = useRef<HTMLDivElement>(null);
  const [laneW, setLaneW] = useState(0);
  useLayoutEffect(() => setLaneW(lane.current?.offsetWidth ?? 0), []);

  useEffect(() => {
    if (reduced) return;
    // A clink as each of the first few coins lands.
    const ts = [0, 1, 2].map((i) =>
      window.setTimeout(
        () => audio.play("bank_coin", { volume: 0.5, rate: 0.95 + i * 0.06 }),
        650 + i * 140,
      ),
    );
    return () => ts.forEach((t) => window.clearTimeout(t));
  }, [reduced]);

  return (
    <div
      className="relative mt-4 flex items-center justify-between rounded-2xl border border-line/60 bg-surface-2/70 px-4 py-3"
      aria-label={
        direction === "in"
          ? `$${amount} moved from your wallet into your account`
          : `$${amount} moved from your account into your wallet`
      }
    >
      <Pot label="Your wallet" value={wallet} accent={direction === "out"} />
      <div ref={lane} className="relative h-10 flex-1" aria-hidden>
        <p className="absolute inset-x-0 top-0 flex items-center justify-center gap-1 text-xs font-semibold tabular-nums text-gold">
          ${amount.toLocaleString("en-US")}
          <svg
            viewBox="0 0 16 8"
            className={`h-2 w-4 ${direction === "out" ? "-order-1 rotate-180" : ""}`}
            aria-hidden
          >
            <path
              d="M0 4h13M10 1l3 3-3 3"
              fill="none"
              stroke="currentColor"
              strokeWidth={1.6}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </p>
        {!reduced &&
          laneW > 0 &&
          Array.from({ length: COINS }, (_, i) => (
            <span
              key={i}
              className="absolute top-5 inline-block h-3.5 w-3.5 animate-coin-fly rounded-full border border-[#a77816] bg-gradient-to-br from-[#ffe08a] to-[#d9a520] shadow"
              style={
                {
                  left: direction === "in" ? 0 : undefined,
                  right: direction === "in" ? undefined : 0,
                  "--fly-x": `${sign * (laneW - COIN_PX)}px`,
                  animationDelay: `${i * 110}ms`,
                } as React.CSSProperties
              }
            />
          ))}
      </div>
      <Pot label="Your account" value={balance} accent={direction === "in"} />
    </div>
  );
}

function Pot({ label, value, accent }: { label: string; value: number; accent: boolean }) {
  return (
    <div className="w-24 shrink-0 text-center">
      <p className="text-[10px] uppercase tracking-widest text-muted">{label}</p>
      <p
        className={`mt-0.5 font-display text-2xl tabular-nums ${accent ? "text-gold" : "text-text"}`}
      >
        ${Math.round(value).toLocaleString("en-US")}
      </p>
    </div>
  );
}

const RECEIPT_TITLE: Record<string, string> = {
  deposit: "CASH DEPOSIT",
  withdrawal: "CASH WITHDRAWAL",
};

/** The little slip Mei's printer feeds out: what happened, and where it left you. */
export function Receipt({ line, accountNumber }: { line: StatementLine; accountNumber: string }) {
  useEffect(() => {
    if (!prefersReducedMotion()) audio.play("bank_print", { volume: 0.6 });
  }, []);
  const at = new Date(line.at);
  const when = Number.isNaN(at.getTime())
    ? ""
    : `${at.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" })} ${at.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}`;
  return (
    <div className="mx-auto mt-4 w-60 animate-print-out rounded-b-md border border-t-0 border-[#d9d4c7] bg-[#fdfcf8] px-4 pb-3 pt-3 font-mono text-[11px] leading-relaxed text-[#2a2f38] shadow-md motion-reduce:animate-none">
      <p className="text-center font-semibold tracking-widest">MERIDIAN BANK</p>
      <p className="text-center text-[10px] text-[#6b7280]">Downtown branch · Window 1</p>
      <p className="mt-2 border-t border-dashed border-[#c9c3b4] pt-2">{when}</p>
      <p>A/C ····{accountNumber.slice(-4)}</p>
      <p className="mt-1 font-semibold">{RECEIPT_TITLE[line.kind] ?? line.kind.toUpperCase()}</p>
      <div className="flex justify-between">
        <span>Amount</span>
        <span className="tabular-nums">${Math.abs(line.amount)}</span>
      </div>
      <div className="flex justify-between">
        <span>Fee</span>
        <span className="tabular-nums">$0</span>
      </div>
      <div className="flex justify-between border-t border-dashed border-[#c9c3b4] pt-1 font-semibold">
        <span>Balance</span>
        <span className="tabular-nums">${line.balanceAfter}</span>
      </div>
      <p className="mt-2 text-center text-[10px] text-[#6b7280]">Thank you for banking with us</p>
    </div>
  );
}
