// Looking after an account at Daniel's desk: switching its type, a lost card,
// and the scam text brought in to be checked (docs/PRD_Building_Bank.md §4.5,
// docs/Bank_Journey_Script.md chapters 2, 5 and 9).
//
// Daniel explains; he never advises. Each screen says what changes and what
// can't be undone, and leaves the choice with the player (the cast.ts rule).
import { useState } from "react";
import { Modal } from "@/ui/Modal";
import { Portrait } from "@/ui/Portrait";
import { BANK_CAST } from "@/ui/characters";
import { audio } from "@/framework/audio/audioManager";
import { events } from "@/framework/events";
import {
  answerScam,
  blockCard,
  changeAccountType,
  usableCard,
  useBankStore,
} from "@/framework/bank/bankStore";
import { DANIEL_REPORTED, SCAM_SENDER, SCAM_SIGNS, SCAM_TEXT } from "./scam";
import { useRoomStore } from "./roomStore";
import { WorkButton } from "@/ui/Working";

const primary =
  "rounded-full bg-gold px-5 py-2 text-sm font-semibold text-ink hover:brightness-110 disabled:opacity-60";
const secondary =
  "rounded-full border border-line/70 px-4 py-2 text-sm text-muted hover:border-gold/60 hover:text-text";

function DanielSays({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <Portrait look={BANK_CAST.daniel.look} artId="bank_daniel" className="h-14 w-auto shrink-0" />
      <p className="text-sm leading-relaxed text-text">{children}</p>
    </div>
  );
}

const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");

// ── Account type ─────────────────────────────────────────────────────────────

const TYPES = {
  savings: {
    name: "Savings",
    line: "For keeping and growing your own money. It pays interest every month, and the interest earns interest too.",
  },
  current: {
    name: "Current",
    line: "For businesses that pay and get paid all day. It pays no interest.",
  },
} as const;

export function ChangeAccountType({ onClose }: { onClose: () => void }) {
  const account = useBankStore((s) => s.account);
  const busy = useBankStore((s) => s.busy);
  const bp = useBankStore((s) => s.rules?.products?.savings?.interestBp ?? 100);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!account) return null;

  const now = account.type;
  const to = now === "savings" ? "current" : "savings";
  const rate = `${bp / 100}%`;
  // The same sum the bank does at the month's end (bank.Interest).
  const monthly = Math.floor((Math.max(0, account.balance) * bp) / 10_000);

  if (done) {
    return (
      <Modal onClose={onClose} width="sm">
        <DanielSays>
          {`"Done. Your account is a ${now} account now. It's in your passbook, and it counts from the end of this month."`}
        </DanielSays>
        <div className="mt-5 flex justify-end">
          <button autoFocus className={primary} onClick={onClose}>
            Thank you
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal onClose={onClose} width="md">
      <DanielSays>
        {`"You can change your account type once, and it's free. After that, it stays as it is. Here's what each one does."`}
      </DanielSays>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {(["savings", "current"] as const).map((t) => (
          <div
            key={t}
            className={`rounded-xl border p-3 ${t === now ? "border-gold/70 bg-gold/5" : "border-line/70"}`}
          >
            <p className="flex items-baseline justify-between">
              <span className="font-semibold text-text">{TYPES[t].name}</span>
              {t === now && (
                <span className="text-[10px] uppercase tracking-widest text-gold">Yours now</span>
              )}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-muted">
              {t === "savings" ? `${rate} a month. ` : ""}
              {TYPES[t].line}
            </p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-sm leading-relaxed text-muted">
        {to === "current"
          ? `At today's balance, savings would pay about $${monthly} at the end of this month. A current account pays nothing.`
          : `At today's balance, a savings account would pay about $${monthly} at the end of this month.`}{" "}
        Months that have already ended stay as they were.
      </p>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <button className={secondary} onClick={onClose}>
          Keep it {now}
        </button>
        <WorkButton
          working={`Changing to a ${to} account…`}
          className={primary}
          disabled={busy}
          onClick={async () => {
            setError(null);
            try {
              await changeAccountType(to);
              audio.play("ui_confirm");
              setDone(true);
            } catch (e) {
              setError(errorText(e));
            }
          }}
        >
          Switch to {to}
        </WorkButton>
      </div>
    </Modal>
  );
}

// ── A lost card ──────────────────────────────────────────────────────────────

export function LostCard({ onClose }: { onClose: () => void }) {
  const account = useBankStore((s) => s.account);
  const busy = useBankStore((s) => s.busy);
  const [sure, setSure] = useState(false);
  const [blocked, setBlocked] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const last4 = usableCard(account);

  if (blocked) {
    return (
      <Modal onClose={onClose} width="sm">
        <DanielSays>
          {`"Card ending ${blocked} is blocked. Nobody can use it now, not even with the PIN. Your money is safe in your account, and Mei at window 1 can still pay you cash. Shall I get you a new card?"`}
        </DanielSays>
        <div className="mt-5 flex justify-end gap-2">
          <button className={secondary} onClick={onClose}>
            Not now
          </button>
          <button
            autoFocus
            className={primary}
            onClick={() => {
              audio.play("ui_open");
              useRoomStore.getState().setPanel({ kind: "open_account" });
            }}
          >
            Get a new card
          </button>
        </div>
      </Modal>
    );
  }
  if (!last4) return null;

  return (
    <Modal onClose={onClose} width="sm">
      <DanielSays>
        {`"If your card is lost or stolen, tell us straight away. The sooner it's blocked, the less anyone can do with it. Blocking is instant, and it's for good: even if the card turns up tomorrow, it stays blocked. You get a new card with a new number, and you choose a new PIN."`}
      </DanielSays>
      {sure && (
        <p className="mt-4 rounded-xl border border-gold/40 bg-gold/5 p-3 text-sm text-text">
          Block card •••• {last4}? This can&apos;t be undone.
        </p>
      )}
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <button className={secondary} onClick={onClose}>
          {sure ? "Keep my card" : "I still have it"}
        </button>
        <WorkButton
          working="Blocking your card…"
          className={primary}
          disabled={busy}
          onClick={async () => {
            if (!sure) {
              setSure(true);
              return;
            }
            setError(null);
            try {
              await blockCard();
              audio.play("ui_confirm");
              setBlocked(last4);
            } catch (e) {
              setError(errorText(e));
            }
          }}
        >
          {sure ? `Yes, block •••• ${last4}` : "Block my card"}
        </WorkButton>
      </div>
    </Modal>
  );
}

// ── The scam text, brought in ────────────────────────────────────────────────

export function ReportScam({ onClose }: { onClose: () => void }) {
  const busy = useBankStore((s) => s.busy);
  const [shown, setShown] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const show = async () => {
    setError(null);
    try {
      const badge = await answerScam("reported");
      setShown(true);
      if (badge) {
        events.emit("badge_awarded", {
          id: "BADGE-BANK-SCAM",
          name: "Scam Spotter",
          description: "Reported a scam message to the bank instead of answering it",
          tier: "BANK",
        });
      } else {
        audio.play("ui_confirm");
      }
    } catch (e) {
      setError(errorText(e));
    }
  };

  return (
    <Modal onClose={onClose} width="md">
      <p className="text-xs uppercase tracking-widest text-muted">
        You show Daniel the text from {SCAM_SENDER}
      </p>
      <div className="mt-2 rounded-2xl rounded-bl-sm bg-[#262b35] px-3 py-2 text-sm leading-relaxed text-white">
        {SCAM_TEXT}
      </div>

      {!shown ? (
        <>
          {error && <p className="mt-2 text-sm text-danger">{error}</p>}
          <div className="mt-5 flex justify-end gap-2">
            <button className={secondary} onClick={onClose}>
              Not now
            </button>
            <WorkButton
              working="Daniel is reading it…"
              autoFocus
              className={primary}
              disabled={busy}
              onClick={() => show()}
            >
              Show Daniel
            </WorkButton>
          </div>
        </>
      ) : (
        <>
          <div className="mt-4">
            <DanielSays>{`"${DANIEL_REPORTED}"`}</DanielSays>
          </div>
          <ul className="mt-4 grid gap-2">
            {SCAM_SIGNS.map((s) => (
              <li key={s.sign} className="rounded-xl border border-line/60 bg-surface-2/50 p-3">
                <p className="text-sm font-semibold text-text">{s.sign}</p>
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{s.detail}</p>
              </li>
            ))}
          </ul>
          <div className="mt-5 flex justify-end">
            <button autoFocus className={primary} onClick={onClose}>
              Thank you
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
