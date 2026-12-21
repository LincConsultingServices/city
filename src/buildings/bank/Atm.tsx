// The ATM, as a machine: a brushed-steel front with the screen in the middle,
// four function keys either side of it, the CASH dispenser beneath, the
// RECEIPT and CARD slots on the right, and a keypad with red CANCEL, yellow
// CLEAR and green ENTER.
//
// You use it the way you use a real one. Insert the card (click the card
// slot), type the PIN on the keypad, choose with the keys beside the screen,
// take your card, take your cash, and take the receipt if you asked for one.
// The PIN is checked by the server; three wrong in a row lock the card for a
// few minutes — protection, never a charge.
//
// The first time (chapter 4) the machine guides you as you go: the part to use
// next lights up, the rest dims, and a short pointer sits beside it
// (atmCoach.ts). After that it is just an ATM.
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Modal } from "@/ui/Modal";
import { audio } from "@/framework/audio/audioManager";
import {
  atmCheckPin,
  atmWithdraw,
  newKey,
  pinRefusal,
  usableCard,
  useBankStore,
} from "@/framework/bank/bankStore";
import type { StatementLine } from "@/framework/api";
import { markTried } from "./nextStep";
import { atmCoach, COACH_STEPS, coachFinished, type CoachSpot } from "./atmCoach";

type Screen =
  | "welcome"
  | "pin"
  | "menu"
  | "balance"
  | "mini"
  | "withdraw"
  | "other"
  | "working"
  | "take_card"
  | "take_cash"
  | "thanks"
  | "locked"
  | "no_card";

/** What each of the eight side keys does on a screen: [L1..L4] and [R1..R4]. */
interface Keys {
  left: (Choice | null)[];
  right: (Choice | null)[];
}
interface Choice {
  label: string;
  run: () => void;
}

const LINE = "text-[13px] leading-tight tracking-wide";

export function Atm({ onClose, coach = false }: { onClose: () => void; coach?: boolean }) {
  const account = useBankStore((s) => s.account);
  const statement = useBankStore((s) => s.statement);
  const busy = useBankStore((s) => s.busy);
  const card = usableCard(account);
  const [screen, setScreen] = useState<Screen>(card ? "welcome" : "no_card");
  const [pin, setPin] = useState("");
  const [entry, setEntry] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [paid, setPaid] = useState<StatementLine | null>(null);
  const [cardIn, setCardIn] = useState(false);
  const [receipt, setReceipt] = useState<string[] | null>(null);
  const [cashOut, setCashOut] = useState<number | null>(null);
  // The guide asks for a receipt, so the last step can show the new balance.
  const [wantReceipt, setWantReceipt] = useState(coach);
  // Decided once, when you walk up: finishing the chapter halfway through a
  // withdrawal must not switch the guide off mid-step.
  const [coaching] = useState(coach && card !== null);
  const [wrongPin, setWrongPin] = useState(false);
  const [nudge, setNudge] = useState<string | null>(null);
  const [shakes, setShakes] = useState(0);

  const balance = account?.balance ?? 0;

  const coachIn = {
    screen,
    pinLength: pin.length,
    wrongPin,
    receiptOut: receipt !== null,
    paid: paid !== null,
    balance,
  };
  const finished = coaching && coachFinished(coachIn);
  const view = coaching && !finished ? atmCoach(coachIn) : null;
  // A nudge ("your card is still in the machine") keeps the part lit.
  const spot: CoachSpot | null = nudge
    ? cashOut !== null
      ? "cash"
      : "card"
    : (view?.spot ?? null);
  const sideSpot = spot === "withdraw_key" || spot === "amount_keys" || spot === "back_key";
  // The side keys dim when something else is next; the screen never does, as
  // the machine talks to you through it.
  const dimKeys = coaching && !finished && spot !== null && !sideSpot;
  /** Classes for a part of the machine: lit when it is next, dimmed when not. */
  const part = (...mine: CoachSpot[]) =>
    !coaching || finished || spot === null
      ? ""
      : mine.includes(spot)
        ? "relative z-10"
        : "opacity-40 transition-opacity";
  const ring = (s: CoachSpot) => (spot === s ? "animate-coach-ring" : "");

  // ── Actions ────────────────────────────────────────────────────────────────

  const insertCard = () => {
    if (screen !== "welcome" || !card) return;
    audio.play("ui_click");
    setCardIn(true);
    setPin("");
    setMessage(null);
    setScreen("pin");
  };

  const ejectCard = (next: Screen) => {
    audio.play("ui_click");
    setScreen(next);
  };

  const checkPin = async () => {
    if (pin.length !== 4) return;
    setMessage(null);
    try {
      await atmCheckPin(pin);
      setWrongPin(false);
      audio.play("ui_confirm");
      setScreen("menu");
    } catch (e) {
      const r = pinRefusal(e);
      setPin("");
      setWrongPin(true);
      setShakes((n) => n + 1);
      audio.play("ui_error");
      if (r?.locked) {
        setScreen("locked");
      } else if (r) {
        setMessage(
          `INCORRECT PIN · ${r.attemptsLeft} ${r.attemptsLeft === 1 ? "TRY" : "TRIES"} LEFT`,
        );
      } else {
        setMessage("SERVICE UNAVAILABLE · TRY AGAIN");
      }
    }
  };

  const withdraw = async (amount: number) => {
    setMessage(null);
    if (amount <= 0 || amount % 10 !== 0 || amount > 500) {
      setMessage("MULTIPLES OF $10, UP TO $500");
      audio.play("ui_error");
      return;
    }
    if (amount > balance) {
      setMessage(`INSUFFICIENT FUNDS · AVAILABLE $${balance}`);
      audio.play("ui_error");
      return;
    }
    setScreen("working");
    try {
      const line = await atmWithdraw(pin, amount, newKey());
      setPaid(line);
      // A real ATM gives the card back before the cash, so it isn't left behind.
      ejectCard("take_card");
    } catch (e) {
      const r = pinRefusal(e);
      audio.play("ui_error");
      if (r?.locked) setScreen("locked");
      else {
        setMessage(e instanceof Error ? e.message.toUpperCase() : "TRANSACTION FAILED");
        setScreen("withdraw");
      }
    }
  };

  const printReceipt = (lines: string[]) => {
    audio.play("ui_click");
    const now = new Date();
    setReceipt([
      "MERIDIAN BANK",
      `${now.toLocaleDateString()} ${now.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`,
      `CARD •••• ${account?.cardLast4 ?? ""}`,
      "------------------------",
      ...lines,
      "------------------------",
      `BALANCE      $${useBankStore.getState().account?.balance ?? balance}`,
    ]);
  };

  const takeCard = () => {
    if (screen !== "take_card") return;
    audio.play("ui_click");
    setCardIn(false);
    if (paid) {
      setCashOut(-paid.amount);
      setScreen("take_cash");
    } else {
      setScreen("thanks");
    }
  };

  const takeCash = () => {
    if (screen !== "take_cash") return;
    audio.play("ui_confirm");
    setCashOut(null);
    // The ATM chapter's "tried": cash out of the machine with your own card.
    markTried("atmcash");
    if (wantReceipt && paid) printReceipt([`WITHDRAWAL   $${-paid.amount}`]);
    setScreen("thanks");
  };

  // Walking off with your card or cash still in the machine: the guide stops
  // you, the way a real ATM beeps. Without the guide you can just go.
  const walkAway = () => {
    if (coaching && (cardIn || screen === "take_card" || cashOut !== null)) {
      audio.play("ui_error");
      setNudge(
        cashOut !== null ? "Your cash is still in the tray!" : "Your card is still in the machine!",
      );
      window.setTimeout(() => setNudge(null), 2200);
      return;
    }
    onClose();
  };

  // ── The keypad ─────────────────────────────────────────────────────────────

  const press = (k: string) => {
    audio.play("ui_click");
    if (k === "cancel") {
      if (cardIn) ejectCard("take_card");
      else walkAway();
      setPaid(null);
      return;
    }
    if (screen === "pin") {
      if (k === "clear") setPin("");
      else if (k === "enter") void checkPin();
      else if (/^\d$/.test(k) && pin.length < 4) setPin(pin + k);
    } else if (screen === "other") {
      if (k === "clear") setEntry("");
      else if (k === "enter") void withdraw(Number(entry));
      else if (/^\d$/.test(k) && entry.length < 4) setEntry(entry + k);
    }
  };

  // Typing works too: digits, Backspace/Delete to clear, Enter, Escape.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (/^\d$/.test(e.key)) press(e.key);
      else if (e.key === "Enter") press("enter");
      else if (e.key === "Backspace" || e.key === "Delete") press("clear");
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // ── What the screen shows, and what the side keys do ───────────────────────

  const none: Keys = { left: [null, null, null, null], right: [null, null, null, null] };
  const keys: Keys = useMemo(() => {
    switch (screen) {
      case "menu":
        return {
          left: [
            { label: "BALANCE", run: () => setScreen("balance") },
            { label: "MINI STATEMENT", run: () => setScreen("mini") },
            null,
            null,
          ],
          right: [
            {
              label: "WITHDRAW CASH",
              run: () => {
                setMessage(null);
                setScreen("withdraw");
              },
            },
            { label: "FAST CASH $100", run: () => void withdraw(100) },
            null,
            { label: "EXIT", run: () => ejectCard("take_card") },
          ],
        };
      case "balance":
        return {
          left: [
            null,
            null,
            null,
            { label: "PRINT RECEIPT", run: () => printReceipt(["BALANCE ENQUIRY"]) },
          ],
          right: [null, null, null, { label: "BACK", run: () => setScreen("menu") }],
        };
      case "mini":
        return {
          left: [
            null,
            null,
            null,
            {
              label: "PRINT RECEIPT",
              run: () =>
                printReceipt(
                  statement
                    .slice(0, 5)
                    .map(
                      (l) =>
                        `${l.kind.toUpperCase().slice(0, 11).padEnd(12)} ${l.amount >= 0 ? "+" : ""}${l.amount}`,
                    ),
                ),
            },
          ],
          right: [null, null, null, { label: "BACK", run: () => setScreen("menu") }],
        };
      case "withdraw":
        return {
          left: [20, 50, 100, 200].map((a) => ({ label: `$${a}`, run: () => void withdraw(a) })),
          right: [
            { label: "$500", run: () => void withdraw(500) },
            {
              label: "OTHER AMOUNT",
              run: () => {
                setEntry("");
                setMessage(null);
                setScreen("other");
              },
            },
            {
              label: wantReceipt ? "RECEIPT: YES" : "RECEIPT: NO",
              run: () => setWantReceipt((w) => !w),
            },
            { label: "BACK", run: () => setScreen("menu") },
          ],
        };
      case "other":
        return {
          ...none,
          right: [null, null, null, { label: "BACK", run: () => setScreen("withdraw") }],
        };
      default:
        return none;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [screen, statement, wantReceipt, balance, pin]);

  const body = (() => {
    switch (screen) {
      case "no_card":
        return (
          <Centre>
            <p>WELCOME TO MERIDIAN</p>
            <p className="mt-3 text-[11px] opacity-80">
              {!account
                ? "OPEN AN ACCOUNT TO GET A CARD"
                : account.cardBlockedAt
                  ? "YOUR CARD IS BLOCKED · ASK AT NEW ACCOUNTS FOR A NEW ONE"
                  : "COLLECT YOUR DEBIT CARD FROM NEW ACCOUNTS"}
            </p>
          </Centre>
        );
      case "welcome":
        return (
          <Centre>
            <p className="text-base">WELCOME TO MERIDIAN</p>
            <p className="mt-3 animate-pulse">PLEASE INSERT YOUR CARD ›</p>
            <p className="mt-4 text-[10px] opacity-70">COVER THE KEYPAD WHEN YOU ENTER YOUR PIN</p>
          </Centre>
        );
      case "pin":
        return (
          <Centre>
            <p>ENTER YOUR PIN</p>
            <p className="mt-3 font-mono text-3xl tracking-[0.5em]">
              {"•".repeat(pin.length).padEnd(4, "_")}
            </p>
            <p className="mt-3 text-[10px] opacity-80">
              PRESS ENTER · CLEAR TO CORRECT · CANCEL FOR CARD
            </p>
            {message && <p className="mt-2 text-[#ffc65c]">{message}</p>}
          </Centre>
        );
      case "menu":
        return <Centre>SELECT A SERVICE</Centre>;
      case "balance":
        return (
          <Centre>
            <p>AVAILABLE BALANCE</p>
            <p className="mt-2 text-3xl">${balance}</p>
          </Centre>
        );
      case "mini":
        return (
          <div className="px-28 pt-3 font-mono text-[11px]">
            <p className="mb-1 text-center">MINI STATEMENT</p>
            {statement.slice(0, 5).map((l) => (
              <p key={l.id} className="flex justify-between">
                <span>{l.kind.toUpperCase().slice(0, 14)}</span>
                <span>{l.amount > 0 ? `+${l.amount}` : l.amount || "0"}</span>
              </p>
            ))}
          </div>
        );
      case "withdraw":
        return (
          <Centre>
            <p>CHOOSE AN AMOUNT</p>
            <p className="mt-1 text-[10px] opacity-80">AVAILABLE ${balance} · NOTES OF $10</p>
            {message && <p className="mt-2 text-[#ffc65c]">{message}</p>}
          </Centre>
        );
      case "other":
        return (
          <Centre>
            <p>ENTER AMOUNT · MULTIPLES OF $10</p>
            <p className="mt-3 font-mono text-3xl">${entry || "0"}</p>
            <p className="mt-2 text-[10px] opacity-80">PRESS ENTER</p>
            {message && <p className="mt-2 text-[#ffc65c]">{message}</p>}
          </Centre>
        );
      case "working":
        return (
          <Centre>
            <p className="animate-pulse">PLEASE WAIT…</p>
          </Centre>
        );
      case "take_card":
        return (
          <Centre>
            <p className="animate-pulse">PLEASE TAKE YOUR CARD</p>
          </Centre>
        );
      case "take_cash":
        return (
          <Centre>
            <p className="animate-pulse">PLEASE TAKE YOUR CASH</p>
          </Centre>
        );
      case "thanks":
        return (
          <Centre>
            <p>THANK YOU FOR BANKING WITH MERIDIAN</p>
            {paid && (
              <p className="mt-2 text-[11px] opacity-80">BALANCE NOW ${paid.balanceAfter}</p>
            )}
          </Centre>
        );
      case "locked":
        return (
          <Centre>
            <p className="text-[#ffc65c]">TOO MANY INCORRECT PINS</p>
            <p className="mt-2 text-[11px]">
              FOR YOUR SAFETY YOUR CARD IS LOCKED FOR A FEW MINUTES. NOTHING IS CHARGED.
            </p>
          </Centre>
        );
    }
  })();

  // ── The machine ────────────────────────────────────────────────────────────

  return (
    <Modal onClose={onClose} width="lg" className="!bg-transparent !p-0 !shadow-none !border-0">
      <div
        className="mx-auto w-full max-w-[560px] rounded-[18px] p-4 text-[#1b1f27] shadow-2xl"
        style={{ background: "linear-gradient(180deg,#d9dde3 0%,#b8bec7 55%,#a7aeb8 100%)" }}
        role="application"
        aria-label="Meridian ATM"
      >
        {coaching && (
          <CoachBar
            step={view?.step ?? null}
            finished={finished}
            nudge={nudge}
            tip={spot === null || spot === "receipt" ? view?.tip : undefined}
          />
        )}
        <div className="grid grid-cols-[1fr_118px] gap-3">
          {/* Left: the screen with its side keys, and the cash dispenser */}
          <div
            className="rounded-xl p-3"
            style={{ background: "linear-gradient(180deg,#c9ced6,#aeb5bf)" }}
          >
            <div
              className={`relative grid grid-cols-[34px_1fr_34px] gap-1.5 ${sideSpot ? "z-10" : ""}`}
            >
              {sideSpot && view && <CoachTip text={view.tip} />}
              <SideKeys
                keys={keys.left}
                side="left"
                dim={dimKeys}
                hot={spot === "amount_keys" ? [0, 1, 2, 3] : []}
              />
              <div
                key={shakes}
                className={`relative h-[230px] overflow-hidden rounded-md border-4 border-[#5d6470] bg-[#0e2a3a] text-[#bfeaf5] shadow-inner ${shakes ? "animate-shake" : ""}`}
              >
                <div className={`absolute inset-0 flex flex-col justify-center ${LINE}`}>
                  {body}
                </div>
                {/* Side-key labels, on the row of the key they belong to */}
                <div className="pointer-events-none absolute inset-y-0 left-1 flex flex-col justify-around py-3">
                  {keys.left.map((k, i) => (
                    <span key={i} className="text-[10px] font-semibold">
                      {k ? `◂ ${k.label}` : ""}
                    </span>
                  ))}
                </div>
                <div className="pointer-events-none absolute inset-y-0 right-1 flex flex-col items-end justify-around py-3">
                  {keys.right.map((k, i) => (
                    <span key={i} className="text-[10px] font-semibold">
                      {k ? `${k.label} ▸` : ""}
                    </span>
                  ))}
                </div>
              </div>
              <SideKeys
                keys={keys.right}
                side="right"
                dim={dimKeys}
                hot={spot === "withdraw_key" ? [0] : spot === "back_key" ? [3] : []}
              />
            </div>
            {/* CASH */}
            <div className={`relative mx-auto mt-3 w-2/3 ${part("cash")}`}>
              <p className="rounded-sm bg-[#1666c5] py-0.5 text-center text-[11px] font-semibold tracking-widest text-white">
                CASH
              </p>
              <button
                aria-label={cashOut ? `Take your cash, $${cashOut}` : "Cash dispenser"}
                onClick={takeCash}
                className={`relative mt-1 block h-7 w-full overflow-visible rounded-sm bg-[#2a2f38] shadow-inner ${ring("cash")}`}
              >
                {cashOut !== null && (
                  <span className="absolute inset-x-6 -top-6 flex h-9 animate-slide-up items-center justify-center rounded-sm border border-[#3f7a4a] bg-[#cfe6c9] text-xs font-semibold text-[#1f4a2a] shadow">
                    ${cashOut} · take it
                  </span>
                )}
              </button>
              {spot === "cash" && <CoachTip text={view?.tip ?? "Take your cash"} below />}
            </div>
          </div>

          {/* Right: receipt, card, the light */}
          <div className="flex flex-col gap-3">
            <div className={`rounded-lg bg-[#c2c8d0] p-2 shadow-inner ${part("receipt")}`}>
              <p className="rounded-sm bg-[#1666c5] py-0.5 text-center text-[10px] font-semibold tracking-widest text-white">
                RECEIPT
              </p>
              <div className="relative mt-1.5 h-2 rounded-sm bg-[#2a2f38]">
                {receipt && (
                  <button
                    onClick={() => setReceipt(null)}
                    aria-label="Take the receipt"
                    className={`absolute left-1/2 top-1 z-10 w-[150px] -translate-x-1/2 animate-slide-up rounded-sm bg-[#fbfaf6] p-2 text-left font-mono text-[9px] leading-tight text-[#22252c] shadow-lg ${ring("receipt")}`}
                  >
                    {receipt.map((r, i) => (
                      <span key={i} className="block whitespace-pre">
                        {r}
                      </span>
                    ))}
                    <span className="mt-1 block text-center text-[8px] text-[#8d96a6]">
                      (click to take)
                    </span>
                  </button>
                )}
              </div>
            </div>
            <div className={`relative rounded-lg bg-[#c2c8d0] p-2 shadow-inner ${part("card")}`}>
              {spot === "card" && <CoachTip text={view?.tip ?? "Take your card"} />}
              <p className="rounded-sm bg-[#1666c5] py-0.5 text-center text-[10px] font-semibold tracking-widest text-white">
                CARD
              </p>
              <button
                onClick={screen === "take_card" ? takeCard : insertCard}
                aria-label={screen === "take_card" ? "Take your card" : "Insert your card"}
                className={`relative mt-1.5 block h-14 w-full rounded-md bg-[#3a404b] shadow-inner ${ring("card")}`}
              >
                <span className="absolute inset-x-3 top-1/2 h-1 -translate-y-1/2 rounded bg-[#0c0e12]" />
                {(screen === "take_card" || (!cardIn && screen === "welcome")) && (
                  <span
                    className={`absolute left-1/2 top-[30%] h-7 w-14 -translate-x-1/2 rounded-sm shadow ${screen === "take_card" ? "animate-slide-up" : "animate-pulse"}`}
                    style={{ background: "linear-gradient(135deg,#3d86d8,#0f4c98)" }}
                  >
                    <span className="absolute left-1 top-1 h-2 w-3 rounded-[2px] bg-[#dfe5ee]" />
                  </span>
                )}
              </button>
            </div>
            <div
              className={`flex flex-1 items-center justify-center rounded-lg bg-[#c2c8d0] p-3 shadow-inner ${part()}`}
            >
              <div
                className={`grid h-14 w-12 place-items-center rounded-md border border-[#8d96a6] bg-[#e6e9ee] ${screen === "welcome" || screen === "take_card" ? "animate-pulse" : ""}`}
              >
                <span className="block h-0 w-0 border-x-[9px] border-b-[14px] border-x-transparent border-b-[#3f9a5a]" />
              </div>
            </div>
          </div>
        </div>

        {/* The keypad */}
        <div
          className={`relative mx-auto mt-4 w-[300px] rounded-lg bg-[#9aa1ab] p-3 shadow-inner ${part("keypad", "enter")} ${ring("keypad")}`}
        >
          {(spot === "keypad" || spot === "enter") && <CoachTip text={view?.tip ?? ""} />}
          <div className="grid grid-cols-4 gap-2">
            {[
              "1",
              "2",
              "3",
              "cancel",
              "4",
              "5",
              "6",
              "clear",
              "7",
              "8",
              "9",
              "enter",
              "",
              "0",
              "",
              "",
            ].map((k, i) =>
              k ? (
                <button
                  key={i}
                  onClick={() => press(k)}
                  disabled={busy}
                  className={`h-9 rounded-md border-b-2 text-sm font-bold shadow active:translate-y-px ${k === "enter" ? ring("enter") : ""} ${
                    k === "cancel"
                      ? "border-[#7a1f1a] bg-[#d33a2f] text-[10px] text-white"
                      : k === "clear"
                        ? "border-[#8a6d12] bg-[#f0c330] text-[10px] text-[#3a2c00]"
                        : k === "enter"
                          ? "border-[#1f5a2f] bg-[#3fa65a] text-[10px] text-white"
                          : "border-[#6d737c] bg-gradient-to-b from-[#f1f3f6] to-[#cfd4db] text-[#2a2f38]"
                  }`}
                >
                  {k === "cancel"
                    ? "CANCEL"
                    : k === "clear"
                      ? "CLEAR"
                      : k === "enter"
                        ? "ENTER"
                        : k}
                </button>
              ) : (
                <span key={i} />
              ),
            )}
          </div>
        </div>

        {/* The guide's side note: what else this screen can do. */}
        {coaching && !finished && view?.note && (
          <p className="mt-3 flex items-start gap-2 rounded-lg bg-white/60 px-3 py-2 text-[11px] leading-snug text-[#1b1f27]">
            <span className="grid h-4 w-4 shrink-0 place-items-center rounded-full bg-[#1666c5] text-[10px] font-bold text-white">
              i
            </span>
            <span>{view.note}</span>
          </p>
        )}
        <div className="mt-3 flex items-center justify-between text-[11px] text-[#3a404b]">
          <span>
            {cardIn
              ? `Card •••• ${account?.cardLast4} inserted`
              : "Click the CARD slot to insert your card"}
          </span>
          <button
            onClick={walkAway}
            className="rounded border border-[#6d737c] px-2 py-0.5 hover:bg-white/40"
          >
            Walk away
          </button>
        </div>
      </div>
    </Modal>
  );
}

/**
 * The guide's strip across the top of the machine: the steps, where you are,
 * and the words for when nothing on the machine is lit (a wait, a nudge).
 */
function CoachBar({
  step,
  finished,
  nudge,
  tip,
}: {
  step: number | null;
  finished: boolean;
  nudge: string | null;
  tip?: string;
}) {
  if (finished) {
    return (
      <p className="mb-3 animate-pop-in rounded-lg bg-[#e3f3e6] px-3 py-2 text-center text-sm font-semibold text-[#1f5a2f]">
        ✓ That&apos;s the ATM. Next time it&apos;s all yours.
      </p>
    );
  }
  return (
    <div className="mb-3">
      <ol className="flex flex-wrap justify-center gap-1" aria-label="ATM steps">
        {COACH_STEPS.map((name, i) => {
          const done = step !== null && i < step;
          const now = i === step;
          return (
            <li
              key={name}
              aria-current={now ? "step" : undefined}
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                done
                  ? "bg-[#e3f3e6] text-[#1f5a2f]"
                  : now
                    ? "bg-[#1666c5] text-white"
                    : "bg-white/50 text-[#5d6470]"
              }`}
            >
              {done ? "✓ " : ""}
              {name}
            </li>
          );
        })}
      </ol>
      <p
        aria-live="polite"
        className={`mt-1.5 min-h-[1.25rem] text-center text-xs font-semibold ${nudge ? "text-[#b3261e]" : "text-[#1b1f27]"}`}
      >
        {nudge ?? tip}
      </p>
    </div>
  );
}

/** The pointer beside the lit part: a few words and an arrow at it. */
function CoachTip({ text, below = false }: { text: string; below?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute left-1/2 z-20 -translate-x-1/2 ${below ? "top-full mt-2" : "bottom-full mb-2"}`}
    >
      <div className="flex animate-coach-bob flex-col items-center">
        {below && (
          <span className="h-0 w-0 border-x-[7px] border-b-[8px] border-x-transparent border-b-[#1666c5]" />
        )}
        <span className="whitespace-nowrap rounded-lg bg-[#1666c5] px-2.5 py-1 text-xs font-semibold text-white shadow-lg">
          {text}
        </span>
        {!below && (
          <span className="h-0 w-0 border-x-[7px] border-t-[8px] border-x-transparent border-t-[#1666c5]" />
        )}
      </div>
    </div>
  );
}

function Centre({ children }: { children: ReactNode }) {
  return <div className="px-24 text-center">{children}</div>;
}

function SideKeys({
  keys,
  side,
  hot = [],
  dim = false,
}: {
  keys: (Choice | null)[];
  side: "left" | "right";
  hot?: number[];
  dim?: boolean;
}) {
  return (
    <div
      className={`flex flex-col justify-around py-3 transition-opacity ${dim ? "opacity-40" : ""}`}
    >
      {keys.map((k, i) => (
        <button
          key={i}
          onClick={() => {
            if (!k) return;
            audio.play("ui_click");
            k.run();
          }}
          aria-label={k ? k.label : `${side} key ${i + 1}`}
          className={`h-7 rounded-sm border-b-2 border-[#6d737c] bg-gradient-to-b from-[#eef0f3] to-[#c6ccd4] text-[10px] text-[#3a404b] shadow active:translate-y-px ${hot.includes(i) ? "animate-coach-ring" : ""}`}
        >
          {side === "left" ? "›" : "‹"}
        </button>
      ))}
    </div>
  );
}
