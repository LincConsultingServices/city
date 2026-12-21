// The scam text, out in the city (docs/Bank_Journey_Script.md, chapter 9).
//
// It arrives the way a real one does: while you are busy with something else.
// A phone buzzes, a notification sits in the corner until you read it, and the
// message itself waits for an answer. There is nothing to type in it, ever (see
// scam.ts): replying is one button, and what happens next is the bank stepping in.
import { useEffect, useRef, useState } from "react";
import { Modal } from "@/ui/Modal";
import { Portrait } from "@/ui/Portrait";
import { BANK_CAST } from "@/ui/characters";
import { audio } from "@/framework/audio/audioManager";
import { answerScam, useBankStore } from "@/framework/bank/bankStore";
import type { ScamAction } from "@/framework/api";
import { hydrateSession } from "@/framework/session/sync";
import { BANK_BUILDING_ID, loadBankProgress, useBankProgress } from "./chapters";
import { DANIEL_REPLIED, FLAGGED_NOTE, SCAM_SENDER, SCAM_TEXT, scamWaiting } from "./scam";

const primary =
  "rounded-full bg-gold px-5 py-2 text-sm font-semibold text-ink hover:brightness-110 disabled:opacity-60";
const secondary =
  "rounded-full border border-line/70 px-4 py-2 text-sm text-muted hover:border-gold/60 hover:text-text disabled:opacity-60";

/** How often the street checks whether the text has arrived. */
const CHECK_EVERY_MS = 20_000;

export function ScamText() {
  const account = useBankStore((s) => s.account);
  const monthHours = useBankStore((s) => s.rules?.monthHours);
  const [now, setNow] = useState(() => Date.now());
  const [open, setOpen] = useState(false);
  const [answered, setAnswered] = useState<ScamAction | null>(null);
  const buzzed = useRef(false);

  useEffect(() => {
    const t = window.setInterval(() => setNow(Date.now()), CHECK_EVERY_MS);
    return () => window.clearInterval(t);
  }, []);

  // The chapters you have done in the bank decide when it comes, so read them
  // here too: a player who reloads on the street has not been inside yet.
  const borrowingDone = useBankProgress((s) => s.chapters.has(8));
  const stillComing = Boolean(account?.cardIssuedAt) && !account?.scam;
  useEffect(() => {
    if (!stillComing) return;
    let live = true;
    loadBankProgress();
    void hydrateSession(BANK_BUILDING_ID)
      .then(() => live && loadBankProgress())
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [stillComing]);

  const waiting = scamWaiting(account, monthHours, now, borrowingDone);

  // One buzz when it arrives, not one per check.
  useEffect(() => {
    if (waiting && !buzzed.current) {
      buzzed.current = true;
      audio.play("phone_buzz", { volume: 0.9 });
    }
  }, [waiting]);

  if (answered) return <Answered action={answered} onClose={() => setAnswered(null)} />;
  if (!waiting) return null;

  return (
    <>
      {!open && (
        <button
          onClick={() => {
            audio.play("ui_open");
            setOpen(true);
          }}
          aria-label={`New text message from ${SCAM_SENDER}. Read it`}
          className="pointer-events-auto absolute right-4 top-20 z-30 w-72 animate-slide-up rounded-2xl border border-line/70 bg-surface/95 p-3 text-left shadow-xl backdrop-blur hover:border-gold/60"
        >
          <span className="flex items-center justify-between text-[11px] uppercase tracking-widest text-muted">
            <span>Messages · now</span>
            <span className="rounded-full bg-gold px-1.5 text-[10px] font-bold text-ink">1</span>
          </span>
          <span className="mt-1 block text-sm font-semibold text-text">{SCAM_SENDER}</span>
          <span className="mt-0.5 line-clamp-2 text-xs leading-snug text-muted">{SCAM_TEXT}</span>
          <span className="mt-2 block text-right text-xs font-semibold text-gold">Read</span>
        </button>
      )}
      {open && (
        <Phone
          onClose={() => setOpen(false)}
          onAnswered={(a) => {
            setOpen(false);
            setAnswered(a);
          }}
        />
      )}
    </>
  );
}

/** The message, open on the phone, with the three things you can do about it. */
function Phone({
  onClose,
  onAnswered,
}: {
  onClose: () => void;
  onAnswered: (a: ScamAction) => void;
}) {
  const busy = useBankStore((s) => s.busy);
  const [error, setError] = useState<string | null>(null);

  const act = async (action: ScamAction) => {
    setError(null);
    try {
      await answerScam(action);
      audio.play(action === "replied" ? "ui_error" : "ui_confirm");
      onAnswered(action);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    }
  };

  return (
    <Modal onClose={onClose} width="sm">
      <div className="rounded-[1.75rem] border-4 border-[#1b1f27] bg-[#0f1218] p-3 shadow-inner">
        <div className="flex justify-between px-2 text-[10px] text-[#8b93a3]">
          <span>9:41</span>
          <span>●●● 4G</span>
        </div>
        <div className="mt-2 border-b border-white/10 pb-2 text-center">
          <p className="text-sm font-semibold text-white">{SCAM_SENDER}</p>
          <p className="text-[10px] text-[#8b93a3]">Text message · Today</p>
        </div>
        <div className="mt-3 max-w-[85%] rounded-2xl rounded-bl-sm bg-[#262b35] px-3 py-2 text-sm leading-relaxed text-white">
          {SCAM_TEXT}
        </div>
        <p className="mt-1 pl-1 text-[10px] text-[#8b93a3]">now</p>
      </div>

      <p className="mt-4 text-sm text-muted">What do you do?</p>
      {error && <p className="mt-2 text-sm text-danger">{error}</p>}
      <div className="mt-3 grid gap-2">
        <button className={secondary} disabled={busy} onClick={() => void act("replied")}>
          Reply
        </button>
        <button className={secondary} disabled={busy} onClick={() => void act("ignored")}>
          Ignore it
        </button>
        <button className={secondary} disabled={busy} onClick={() => void act("flagged")}>
          Report it to the bank
        </button>
      </div>
      <p className="mt-3 text-center text-xs text-muted">
        Not now? Close this. The message stays on your phone.
      </p>
    </Modal>
  );
}

/** What happens after each answer. */
function Answered({ action, onClose }: { action: ScamAction; onClose: () => void }) {
  return (
    <Modal onClose={onClose} width="sm">
      {action === "replied" && (
        <>
          <p className="rounded-xl border border-line/60 bg-surface-2/60 p-3 text-center text-xs text-muted">
            Not sent. Meridian Bank has blocked this sender.
          </p>
          <div className="mt-4 flex gap-3">
            <Portrait
              look={BANK_CAST.daniel.look}
              artId="bank_daniel"
              className="h-16 w-auto shrink-0"
            />
            <div>
              <p className="text-xs uppercase tracking-widest text-muted">Daniel · Meridian Bank</p>
              <p className="mt-1 text-sm leading-relaxed text-text">“{DANIEL_REPLIED}”</p>
            </div>
          </div>
        </>
      )}
      {action === "ignored" && (
        <p className="text-sm leading-relaxed text-text">
          You delete the message. Whatever it was, it wasn&apos;t worth answering.
        </p>
      )}
      {action === "flagged" && <p className="text-sm leading-relaxed text-text">{FLAGGED_NOTE}</p>}
      <div className="mt-5 flex justify-end">
        <button autoFocus className={primary} onClick={onClose}>
          OK
        </button>
      </div>
    </Modal>
  );
}
