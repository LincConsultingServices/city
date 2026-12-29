// What the bank's "Next" card says, and which station it lights up.
//
// The first visit (open an account, pay your cash in) comes from firstVisit.ts,
// shared with the city's guide box so the two never disagree. After that the
// card carries on as a short tour of what the bank can do: your card, your
// passbook, the ATM, cheques, savings, your credit score. Each stop goes once
// you have tried it, and when you have seen them all the card goes away.
//
// It shows you around; it never advises. Every line says what a place does or
// how to see it, never what you should do with your money (the same rule as
// cast.ts).
import { firstVisitStep } from "@/framework/bank/firstVisit";
import type { Panel, TicketService } from "./roomStore";
import { recordTried, useBankProgress, type ChapterId } from "./chapters";

export interface NextStep {
  /** The heading over the line: "First visit", "Next", "Try next". */
  heading: string;
  line: string;
  /** The station to light up in the room and on the map. */
  station: string;
  /** The chapter this step belongs to (chapters.ts), for the stage card. */
  chapter: ChapterId;
}

/**
 * The parts of the bank the tour counts as tried.
 *
 * `savings` and `credit` are opening Farah's and Sofia's desks. `grow` is
 * working the calculator with numbers of your own; `loancost` is seeing what a
 * loan would cost you in total (or being told why you can't borrow yet). The
 * chapters count those, not the opening. `atmcash` is taking cash out of an
 * ATM. (It replaced "atm", which counted walking up to one: a device that still
 * has "atm" saved is ignored, so the ATM level comes back for it.)
 */
export type Explored =
  "tour" | "printer" | "atmcash" | "spot" | "savings" | "credit" | "grow" | "loancost";

/** The queue ticket in your hand. */
export interface HeldTicket {
  /** As the screen shows it: "A-048". */
  label: string;
  service: TicketService;
  /** The screen has called it to its window. */
  called: boolean;
}

/** Where you stand with the bank, as far as the tour cares. */
export interface TourState {
  hasAccount: boolean;
  deposited: boolean;
  hasCard: boolean;
  /** The card was reported lost and is waiting to be replaced. */
  cardBlocked?: boolean;
  /** The scam text is on the phone, and the player chose to bring it in. */
  scamToReport?: boolean;
  /** A received cheque still in your pocket. */
  heldCheque: boolean;
  /** A cheque is paid in and clearing, and none has cleared yet. */
  chequeClearing?: boolean;
  /** You have printed your passbook at least once. */
  printed: boolean;
  /** You have, or have had, a fixed or recurring deposit. */
  hasDeposits: boolean;
  /** You have, or have had, a loan. */
  hasLoans: boolean;
  /** You have sent a transfer, or your café pay goes into the account. */
  movedMoney?: boolean;
  /** The scam text has not come yet, and nothing stands between you and it. */
  scamComing?: boolean;
  /** Mr Hale's review is open to you and you have not passed it. */
  reviewReady?: boolean;
  /** You have sat the review before and not passed it. */
  reviewRetry?: boolean;
  /** Taking one is half of a step at a window: the card moves on to the window. */
  ticket?: HeldTicket | null;
  explored: ReadonlySet<Explored>;
}

export function bankNextStep(st: TourState): NextStep | null {
  // Chapter 1: Rosa's tour, before anything else. (A player who opened an
  // account before the tour came in has done chapter 1 already.)
  if (!st.hasAccount && !st.explored.has("tour")) {
    return {
      heading: "First visit",
      line: "Rosa at the welcome desk by the door can walk you round the bank. You can skip the tour if you'd rather get started.",
      station: "st_welcome",
      chapter: 1,
    };
  }
  // Chapter 2 is the account AND the card: a player who closed the window
  // before choosing a PIN collects the card before anything else opens.
  if (st.hasAccount && !st.hasCard) {
    return {
      heading: "Next",
      line: st.cardBlocked
        ? "Your old card is blocked. Daniel at New Accounts has a new one for you."
        : "Your debit card is ready. Collect it from Daniel at New Accounts.",
      station: "st_accounts",
      chapter: 2,
    };
  }
  const first = firstVisitStep(st.hasAccount, st.deposited);
  if (first && st.hasAccount && st.ticket?.service === "cash") {
    const { label, called } = st.ticket;
    return {
      heading: "Next",
      line: called
        ? `Ticket ${label} is up. Mei at window 1 will take your cash.`
        : `You have ticket ${label}. Go to window 1: Mei will take your cash when the screen calls it.`,
      station: "st_window1",
      chapter: 3,
    };
  }
  if (first) {
    return {
      heading: st.hasAccount ? "Next" : "First visit",
      line: first.line,
      station: first.station,
      chapter: st.hasAccount ? 3 : 2,
    };
  }
  if (st.scamToReport) {
    return {
      heading: "On your phone",
      line: "You chose to report that text. Show it to Daniel at New Accounts.",
      station: "st_accounts",
      chapter: 9,
    };
  }
  const tried = (e: Explored) => st.explored.has(e);
  // From here the card follows the chapters in order (chapters.ts), and stays
  // until the last one: the review with Mr Hale.
  if (!st.printed && !tried("printer")) {
    return {
      heading: "Try next",
      line: "Print your passbook at the printer by the wall, and see your deposit on paper.",
      station: "st_printer",
      chapter: 3,
    };
  }
  if (!tried("atmcash")) {
    return {
      heading: "Try next",
      line: "The ATMs by the wall work with your card and PIN. Take some cash out: the machine shows you how the first time.",
      station: "st_atm",
      chapter: 4,
    };
  }
  if (st.heldCheque && st.ticket?.service === "desk") {
    const { label, called } = st.ticket;
    return {
      heading: "In your pocket",
      line: called
        ? `Ticket ${label} is up. Omar at window 2 will take your cheque.`
        : `You have ticket ${label}. Go to window 2: Omar will take your cheque when the screen calls it.`,
      station: "st_window2",
      chapter: 5,
    };
  }
  if (st.heldCheque) {
    return {
      heading: "In your pocket",
      line: "You have a cheque to pay in. Use the drop box by the wall, or take a B ticket for window 2.",
      station: "st_dropbox",
      chapter: 5,
    };
  }
  if (!tried("spot")) {
    return {
      heading: "Try next",
      line: "Omar at window 2 can show you what a good cheque looks like, and how to spot a bad one.",
      station: "st_window2",
      chapter: 5,
    };
  }
  if (st.chequeClearing) {
    return {
      heading: "Nearly there",
      line: "Your cheque is clearing: the bank is collecting the money, which takes a couple of minutes. Have a seat in the waiting area, and watch it land in your passbook.",
      station: "st_waiting",
      chapter: 5,
    };
  }
  if (!st.movedMoney) {
    return {
      heading: "Try next",
      line: "Daniel at New Accounts can send money to someone from your account, or have your café pay go straight into it.",
      station: "st_accounts",
      chapter: 6,
    };
  }
  if (!st.hasDeposits && !tried("grow")) {
    return {
      heading: "Try next",
      line: "Farah at Savings & Deposits has a calculator. Put in an amount and a length of time of your own, and watch it grow month by month.",
      station: "st_savings",
      chapter: 7,
    };
  }
  if (!st.hasLoans && !(tried("credit") && tried("loancost"))) {
    return {
      heading: "Try next",
      // Two things at one desk: once one is done, only the other is left to say.
      line: tried("credit")
        ? "You've seen your credit score. Sofia at Loans can also show you what a loan would cost you in total, before anyone signs anything."
        : tried("loancost")
          ? "You've seen what a loan costs in total. Sofia at Loans can also show you your credit score."
          : "Sofia at Loans can show you your credit score, and what a loan would cost you in total, before anyone signs anything.",
      station: "st_loans",
      chapter: 8,
    };
  }
  if (st.scamComing) {
    return {
      heading: "Out in the city",
      line: "Your phone will buzz before long, once you're back on the street. Read anything that says it's from the bank carefully.",
      station: "st_guard",
      chapter: 9,
    };
  }
  if (st.reviewReady) {
    return {
      heading: "Next",
      line: st.reviewRetry
        ? "Mr Hale will go through the review with you again whenever you're ready."
        : "Mr Hale, the branch manager, would like a word. His office is at the back.",
      station: "st_manager",
      chapter: 10,
    };
  }
  return null;
}

/** Which tour stop a panel counts as, if any. */
export function exploredBy(panel: Panel): Explored | null {
  switch (panel.kind) {
    case "printer":
    case "window2":
      return "printer";
    case "spot":
      return "spot";
    case "calculator":
    case "open_deposit":
    case "my_deposits":
      return "savings";
    case "credit":
    case "borrow":
    case "my_loan":
      return "credit";
    default:
      return null;
  }
}

// ── Remembering what you have tried ──────────────────────────────────────────
// Kept on this device: it only decides which hint to show, so it is not worth a
// round trip, and losing it just means the tour starts its later stops again.

const NONE: ReadonlySet<Explored> = new Set();

/** What this player has tried, from their own save. */
export function useExplored(): ReadonlySet<Explored> {
  return useBankProgress((s) => s.tried) ?? NONE;
}

/** Count a panel as tried, if it is a stop on the tour. */
export function markExplored(panel: Panel): void {
  const e = exploredBy(panel);
  if (e) markTried(e);
}

/** Count one thing as tried: for steps inside a panel, not the opening of it. */
export function markTried(e: Explored): void {
  recordTried(e);
}
