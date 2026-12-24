// The scam text (docs/Bank_Journey_Script.md, chapter 9).
//
// Once the player has done chapter 8, a text message turns up on their phone,
// out in the city. It claims to be the bank, says the account is frozen, and
// asks for the card number and PIN. The player can reply, ignore
// it, or take it to the bank, and only the last earns Scam Spotter.
//
// Replying never asks for anything: there is no box to type a card number or a
// PIN into. A player's game PIN may be one they use for real, so the game never
// asks for it outside the bank's own keypad, least of all in a lesson about
// people who ask for it.
import type { BankAccount } from "@/framework/api";

export const SCAM_SENDER = "MERIDIAN SECURE";

export const SCAM_TEXT =
  "URGENT: your account has been FROZEN due to suspicious activity. Reply within 1 hour with your card number and PIN to unlock it, or your money will be lost.";

/** The three signs, the way Daniel points them out. */
export const SCAM_SIGNS: readonly { sign: string; detail: string }[] = [
  {
    sign: "It rushes you",
    detail: "“URGENT”, “within 1 hour”. The hurry is there to stop you thinking it over.",
  },
  {
    sign: "It frightens you",
    detail: "“FROZEN”, “your money will be lost”. A fright makes people act before they check.",
  },
  {
    sign: "It asks for your PIN",
    detail:
      "A real bank never asks for your PIN, your password or your full card number. Not by text, not on the phone, not ever.",
  },
];

/** Daniel, when the message is brought to him. */
export const DANIEL_REPORTED =
  "Thank you for bringing this in. That's a scam. Look at it: it rushes you, it frightens you, and it asks for your PIN. A real bank never does any of those. Your account is fine, and we've blocked that sender.";

/** Daniel, when the player answered it. Gently: nothing is lost. */
export const DANIEL_REPLIED =
  "In real life, that message could have emptied your account. Here, no harm's done: Meridian blocked it, and we've blocked your card too, to be safe. Come and see me at New Accounts for a new one. Remember the signs: hurry, a threat, and a question about your PIN.";

/** Ben, the next time the player talks to him, if they deleted it. */
export const BEN_IGNORED =
  "Ignoring that text was safe. Next time, bring it to the bank, and we can warn everyone else too. You still can, if it's on your phone: Daniel's at New Accounts.";

/** What the phone says when the player chooses to take it to the bank. */
export const FLAGGED_NOTE =
  "Good call. Don't ring any number or tap any link in the message: go to Meridian Bank yourself. Daniel, at New Accounts, will look at it.";

/**
 * Whether the text is on the phone, waiting for an answer. It comes once you
 * have done chapter 8 (borrowing), so the story runs on into chapter 9 in the
 * same sitting: the next time you are out on the street, the phone buzzes. It
 * asks for a card number, so there has to be a card.
 */
export function scamWaiting(account: BankAccount | null, borrowingDone: boolean): boolean {
  return Boolean(account?.cardIssuedAt) && !account?.scam && borrowingDone;
}

/** Whether the player chose to report it, or deleted it, and can still bring it in. */
export function scamToReport(account: BankAccount | null): boolean {
  return account?.scam === "flagged" || account?.scam === "ignored";
}
