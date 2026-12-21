// "Check my passbook": take the passbook out of your pocket while filling in a
// form, the way you would at a real counter, and copy the number off its first
// page. That page also carries your specimen signature, the one every slip and
// cheque is checked against. It opens beside the form instead of replacing it,
// and it never fills anything in: copying, and checking, is the lesson.
import { useState } from "react";
import { useBankStore } from "@/framework/bank/bankStore";
import { audio } from "@/framework/audio/audioManager";

const SIGNATURE_FONT = '"Segoe Script", "Brush Script MT", "Snell Roundhand", cursive';

/** 4012345678 → "4012 3456 78": easier to copy, and the forms ignore spaces. */
function groupDigits(n: string): string {
  return n.replace(/(\d{4})(?=\d)/g, "$1 ");
}

export function PassbookPeek({ startOpen = false }: { startOpen?: boolean }) {
  const account = useBankStore((s) => s.account);
  const [open, setOpen] = useState(startOpen);
  if (!account) return null;

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          audio.play("ui_open");
          setOpen(true);
        }}
        className="mt-3 inline-flex items-center gap-2 rounded-full border border-[#1666c5]/40 bg-[#eef4fc] px-3 py-1.5 text-xs font-semibold text-[#0f4c98] hover:bg-[#e2ecfa]"
      >
        <span
          aria-hidden
          className="inline-block h-4 w-3 rounded-sm bg-gradient-to-br from-[#2a78d6] to-[#0f4c98]"
        />
        Check my passbook
      </button>
    );
  }

  return (
    <div className="mt-3 flex animate-fade-in flex-wrap items-stretch gap-3 rounded-xl bg-gradient-to-br from-[#2a78d6] to-[#0f4c98] p-3 text-white shadow-md">
      <div className="min-w-0 flex-1">
        <p className="text-[10px] uppercase tracking-widest text-[#cfe3fb]">
          Meridian Bank · Passbook · page 1
        </p>
        <p className="mt-1 truncate font-display text-base">{account.holder}</p>
        <p className="mt-1 text-[11px] text-[#cfe3fb]">Account no.</p>
        <p
          className="font-mono text-lg tabular-nums tracking-wider"
          aria-label={`Account number ${account.accountNumber.split("").join(" ")}`}
        >
          {groupDigits(account.accountNumber)}
        </p>
        <p className="mt-1 text-[11px] capitalize text-[#cfe3fb]">
          {account.type} · Downtown branch
        </p>
      </div>
      {account.signature && (
        <div className="flex min-w-[10rem] flex-1 flex-col justify-end">
          <p className="text-[11px] text-[#cfe3fb]">Specimen signature</p>
          <p
            className="truncate rounded-md bg-white/95 px-2 py-1 text-lg text-[#22252c]"
            style={{ fontFamily: SIGNATURE_FONT }}
          >
            {account.signature}
          </p>
        </div>
      )}
      <button
        type="button"
        onClick={() => {
          audio.play("ui_close");
          setOpen(false);
        }}
        className="self-start rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold hover:bg-white/25"
      >
        Put it away
      </button>
    </div>
  );
}
