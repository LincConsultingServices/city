import { describe, expect, it } from "vitest";
import type { BankAccount } from "@/framework/api";
import { bankNextStep, type Explored, type TourState } from "./nextStep";
import { SCAM_TEXT, scamToReport, scamWaiting } from "./scam";
import { cardBlocked, usableCard } from "@/framework/bank/bankStore";

const account = (extra: Partial<BankAccount> = {}): BankAccount => ({
  accountNumber: "4012345678",
  type: "savings",
  holder: "Asha Rao",
  signature: "A. Rao",
  balance: 100,
  openedAt: "2026-12-01T10:00:00Z",
  monthsSettled: 0,
  stageTime: true,
  timeStages: [],
  typeChanges: 0,
  reviews: [],
  chequeLeaves: 0,
  salaryToAccount: false,
  ...extra,
});

const issued = "2026-12-10T08:00:00Z";

describe("the scam text", () => {
  it("arrives once chapter 8 is done, however long ago the card came", () => {
    const a = account({ cardLast4: "4821", cardIssuedAt: issued });
    expect(scamWaiting(a, false)).toBe(false);
    expect(scamWaiting(a, true)).toBe(true);
    // Never before there is a card.
    expect(scamWaiting(account(), true)).toBe(false);
    expect(scamWaiting(null, true)).toBe(false);
  });

  it("is gone from the phone once it has been answered", () => {
    for (const scam of ["replied", "ignored", "flagged", "reported"] as const) {
      const a = account({ cardLast4: "4821", cardIssuedAt: issued, scam });
      expect(scamWaiting(a, true)).toBe(false);
    }
  });

  it("can still be brought to the bank after deleting it, but not after replying", () => {
    expect(scamToReport(account({ scam: "flagged" }))).toBe(true);
    expect(scamToReport(account({ scam: "ignored" }))).toBe(true);
    expect(scamToReport(account({ scam: "replied" }))).toBe(false);
    expect(scamToReport(account({ scam: "reported" }))).toBe(false);
  });

  it("asks for the card number and PIN, the way the real ones do", () => {
    expect(SCAM_TEXT).toMatch(/URGENT/);
    expect(SCAM_TEXT).toMatch(/card number and PIN/);
  });
});

describe("a blocked card", () => {
  it("can't be used, but its digits are still known", () => {
    const working = account({ cardLast4: "4821" });
    const blocked = account({ cardLast4: "4821", cardBlockedAt: "2026-12-12T09:00:00Z" });
    expect(usableCard(working)).toBe("4821");
    expect(usableCard(blocked)).toBeNull();
    expect(usableCard(account())).toBeNull();
    expect(cardBlocked(blocked)).toBe(true);
    expect(cardBlocked(working)).toBe(false);
    expect(cardBlocked(account())).toBe(false);
  });
});

describe("the Next card", () => {
  const base: TourState = {
    hasAccount: true,
    deposited: true,
    hasCard: true,
    heldCheque: false,
    printed: false,
    hasDeposits: false,
    hasLoans: false,
    explored: new Set<Explored>(),
  };

  it("sends a player who chose to report the text to Daniel, before anything else", () => {
    const step = bankNextStep({ ...base, scamToReport: true, heldCheque: true });
    expect(step?.station).toBe("st_accounts");
    expect(step?.line).toMatch(/Daniel/);
  });

  it("says a blocked card is waiting to be replaced", () => {
    const step = bankNextStep({ ...base, hasCard: false, cardBlocked: true });
    expect(step?.station).toBe("st_accounts");
    expect(step?.line).toMatch(/blocked/);
    expect(bankNextStep({ ...base, hasCard: false })?.line).toMatch(/Collect it/);
  });
});
