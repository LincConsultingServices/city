// The ATM's first-time guide (chapter 4).
//
// The first time you use the ATM, the machine shows you what to do as you go:
// the part to use next lights up, the rest dims, and a two- or three-word
// pointer sits beside it. There is no page of instructions: you learn it by
// doing it. Once the chapter is done the ATM is just an ATM again.
//
// This file says what to light up and what the pointer says, from where the
// machine is. Atm.tsx draws it.

/** The parts of the machine the guide can point at. */
export type CoachSpot =
  "card" | "keypad" | "enter" | "withdraw_key" | "amount_keys" | "back_key" | "cash" | "receipt";

/** The steps along the top of the machine while the guide is on. */
export const COACH_STEPS = [
  "Card",
  "PIN",
  "Service",
  "Amount",
  "Card back",
  "Cash",
  "Receipt",
] as const;

export interface CoachView {
  /** Which of COACH_STEPS you are on. */
  step: number;
  /** What to light up; null lights nothing (a wait, or a word only). */
  spot: CoachSpot | null;
  /** The pointer's words. Short: it points, the machine does the teaching. */
  tip: string;
  /**
   * A side note under the steps: the other things this screen can do, which
   * the guide does not walk you through. Said once, where it matters.
   */
  note?: string;
}

/** The side notes: every ATM feature the walk-through itself doesn't use. */
export const COACH_NOTES = {
  pin: "CLEAR fixes a typo. CANCEL stops and gives your card back. Three wrong PINs lock the card for a few minutes.",
  menu: "BALANCE shows what you have, and MINI STATEMENT your last five transactions, without taking any out. FAST CASH is $100 in one press.",
  withdraw:
    "Notes come in $10s, up to $500 at a time. OTHER AMOUNT lets you type your own. RECEIPT: YES or NO is your choice.",
  side: "PRINT RECEIPT puts this on paper. BACK returns to the menu.",
  card: "An ATM always gives your card back before your cash, so it isn't left behind.",
} as const;

export interface CoachInput {
  screen: string;
  pinLength: number;
  /** The last PIN was wrong. */
  wrongPin: boolean;
  /** A receipt is sticking out of the slot. */
  receiptOut: boolean;
  /** This visit took cash out. */
  paid: boolean;
  balance: number;
}

/** What the guide shows now, or null when it has nothing to say. */
export function atmCoach(s: CoachInput): CoachView | null {
  switch (s.screen) {
    case "welcome":
      return { step: 0, spot: "card", tip: "Insert your card here" };
    case "pin":
      if (s.pinLength === 4) {
        return { step: 1, spot: "enter", tip: "Now press ENTER", note: COACH_NOTES.pin };
      }
      return {
        step: 1,
        spot: "keypad",
        tip: s.wrongPin ? "Not quite. Type your PIN again" : "Cover the keys, type your PIN",
        note: COACH_NOTES.pin,
      };
    case "menu":
      return { step: 2, spot: "withdraw_key", tip: "Choose Withdraw cash", note: COACH_NOTES.menu };
    case "balance":
    case "mini":
      return {
        step: 2,
        spot: "back_key",
        tip: "BACK, then Withdraw cash",
        note: COACH_NOTES.side,
      };
    case "withdraw":
      if (s.balance < 20) {
        return { step: 3, spot: null, tip: "Notes start at $20. Pay more in at window 1 first" };
      }
      return { step: 3, spot: "amount_keys", tip: "Pick an amount", note: COACH_NOTES.withdraw };
    case "other":
      return {
        step: 3,
        spot: "keypad",
        tip: "Type the amount, then ENTER",
        note: COACH_NOTES.withdraw,
      };
    case "working":
      return { step: 3, spot: null, tip: "The bank is checking…" };
    case "take_card":
      return { step: 4, spot: "card", tip: "Take your card first", note: COACH_NOTES.card };
    case "take_cash":
      return { step: 5, spot: "cash", tip: "Now take your cash" };
    case "thanks":
      if (s.receiptOut) return { step: 6, spot: "receipt", tip: "Your receipt: the new balance" };
      if (!s.paid) {
        return { step: 2, spot: null, tip: "Come back and take some cash out to finish" };
      }
      return null;
    default:
      return null;
  }
}

/** The guided run is over: cash taken, and the receipt (if any) taken too. */
export function coachFinished(s: CoachInput): boolean {
  return s.screen === "thanks" && s.paid && !s.receiptOut;
}
