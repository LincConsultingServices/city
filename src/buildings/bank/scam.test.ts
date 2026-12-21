import { describe, expect, it } from "vitest";
import type { BankAccount } from "@/framework/api";
import { bankNextStep, type Explored, type TourState } from "./nextStep";
import { SCAM_TEXT, scamDueAt, scamToReport, scamWaiting } from "./scam";
import { cardBlocked, usableCard } from "@/framework/bank/bankStore";

const account = (extra: Partial<BankAccount> = {}): BankAccount => ({
  accountNumber: "4012345678",
  type: "savings",
  holder: "Asha Rao",
  signature: "A. Rao",
  balance: 100,
  openedAt: "2026-12-01T10:00:00Z",
  monthsSettled: 0,
  typeChanges: 0,
  reviews: [],
  chequeLeaves: 0,
  salaryToAccount: false,
  ...extra,
});

const issued = "2026-12-10T08:00:00Z";
const at = (iso: string) => Date.parse(iso);

describe("the scam text", () => {
  it("arrives one bank month after the card, and not before there is one", () => {
    expect(scamDueAt(account(), 24)).toBeNull();
    const a = account({ cardLast4: "4821", cardIssuedAt: issued });
    expect(scamDueAt(a, 24)?.toISOString()).toBe("2026-12-11T08:00:00.000Z");
    // A short dev month brings it sooner; a missing month falls back to a day.
    expect(scamDueAt(a, 0.5)?.toISOString()).toBe("2026-12-10T08:30:00.000Z");
    expect(scamDueAt(a, undefined)?.toISOString()).toBe("2026-12-11T08:00:00.000Z");
    expect(scamWaiting(a, 24, at("2026-12-11T07:59:00Z"))).toBe(false);
    expect(scamWaiting(a, 24, at("2026-12-11T08:00:00Z"))).toBe(true);
  });

  it("arrives as soon as chapter 8 is done, without waiting out the month", () => {
    const a = account({ cardLast4: "4821", cardIssuedAt: issued });
    expect(scamWaiting(a, 24, at("2026-12-10T09:00:00Z"), true)).toBe(true);
    expect(scamWaiting(a, 24, at("2026-12-10T09:00:00Z"), false)).toBe(false);
    // Still never before there is a card, or after it has been answered.
    expect(scamWaiting(account(), 24, at("2026-12-20T00:00:00Z"), true)).toBe(false);
    expect(scamWaiting({ ...a, scam: "reported" }, 24, at("2026-12-20T00:00:00Z"), true)).toBe(
      false,
    );
  });

  it("is gone from the phone once it has been answered", () => {
    for (const scam of ["replied", "ignored", "flagged", "reported"] as const) {
      const a = account({ cardLast4: "4821", cardIssuedAt: issued, scam });
      expect(scamWaiting(a, 24, at("2026-12-20T00:00:00Z"))).toBe(false);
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
