// Small scripted scenes in the bank (docs/Bank_Journey_Script.md, chapter 5).
//
// A moment is someone walking up and saying something, once, when the story
// reaches it: Marcus arriving with the cheque he owes you, and Daniel waving
// you over to explain what a bounced cheque is. Each plays the first time its
// condition holds while nothing else is open, and never again.
//
// Seen moments are kept on this device, like the tour (nextStep.ts): they
// decide what is said, not what is owed, so losing them only means hearing a
// line a second time.
import { recordSeen, useBankProgress } from "./chapters";
import type { Cheque } from "@/framework/api";

export type MomentId = "marcus_cheque" | "daniel_bounced";

/** Who speaks. Marcus is the café's regular; Daniel works here. */
export type Speaker = "marcus" | "daniel";

export interface Moment {
  id: MomentId;
  speaker: Speaker;
  /** What they are doing as they speak, in the script's stage-direction voice. */
  action: string;
  lines: readonly string[];
  /** The player's answer, which closes it. */
  reply: string;
}

/** The cheque Marcus gives every new account (bank_cheque.go, giftCheque). */
export const MARCUS_CHEQUE_ID = "in-marcus";

export const MOMENTS: Readonly<Record<MomentId, Moment>> = {
  marcus_cheque: {
    id: "marcus_cheque",
    speaker: "marcus",
    action: "walking in, waving",
    lines: [
      "There you are! I still owe you for the pastries you covered back in your café days. Here: a cheque for $150. Don't spend it all on espresso.",
    ],
    reply: "Thanks, Marcus",
  },
  daniel_bounced: {
    id: "daniel_bounced",
    speaker: "daniel",
    action: "waving you over",
    lines: [
      "One of today's cheques had no money behind it. When someone writes a cheque without enough in their account to cover it, it bounces: the bank refuses to pay it, and the person who was meant to be paid isn't. Write a cheque only when the money is already there.",
      "We never charge a fee for it. But a bounced cheque goes on your record, and that matters when you want to borrow.",
    ],
    reply: "Got it",
  },
};

/** What the moments look at. */
export interface MomentState {
  hasAccount: boolean;
  /** The ATM chapter is done: Marcus waits until then, so the story runs deposit, ATM, cheque. */
  atmDone?: boolean;
  cheques: readonly Cheque[];
}

/** The moment due now, if any, in story order. */
export function dueMoment(st: MomentState, seen: ReadonlySet<MomentId>): Moment | null {
  if (!st.hasAccount) return null;
  // Marcus comes in while his cheque is still in your pocket.
  if (
    !seen.has("marcus_cheque") &&
    st.atmDone !== false &&
    st.cheques.some((c) => c.id === MARCUS_CHEQUE_ID && c.status === "held")
  ) {
    return MOMENTS.marcus_cheque;
  }
  // Daniel explains bouncing once you have written a cheque of your own, the
  // point in the chapter where you are the one whose money has to be there.
  if (!seen.has("daniel_bounced") && st.cheques.some((c) => c.direction === "out")) {
    return MOMENTS.daniel_bounced;
  }
  return null;
}

// ── Remembering what has been seen ───────────────────────────────────────────

const NONE: ReadonlySet<MomentId> = new Set();

/** The scenes this player has seen, from their own save. */
export function useSeenMoments(): ReadonlySet<MomentId> {
  return (useBankProgress((s) => s.seen) as ReadonlySet<MomentId> | undefined) ?? NONE;
}

export function markSeen(id: MomentId): void {
  recordSeen(id);
}
