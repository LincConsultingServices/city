import { describe, expect, it } from "vitest";
import { atmCoach, coachFinished, COACH_NOTES, COACH_STEPS, type CoachInput } from "./atmCoach";
import { dueMoment, MARCUS_CHEQUE_ID } from "./moments";
import type { Cheque } from "@/framework/api";

const at = (screen: string, more: Partial<CoachInput> = {}): CoachInput => ({
  screen,
  pinLength: 0,
  wrongPin: false,
  receiptOut: false,
  paid: false,
  balance: 200,
  ...more,
});

describe("the ATM's first-time guide", () => {
  it("lights one part at a time, in the order you use a real ATM", () => {
    const walk: Array<[CoachInput, string | null]> = [
      [at("welcome"), "card"],
      [at("pin"), "keypad"],
      [at("pin", { pinLength: 4 }), "enter"],
      [at("menu"), "withdraw_key"],
      [at("withdraw"), "amount_keys"],
      [at("take_card", { paid: true }), "card"],
      [at("take_cash", { paid: true }), "cash"],
      [at("thanks", { paid: true, receiptOut: true }), "receipt"],
    ];
    let last = -1;
    for (const [input, spot] of walk) {
      const v = atmCoach(input);
      expect(v?.spot, input.screen).toBe(spot);
      expect(v!.step).toBeGreaterThanOrEqual(last);
      last = v!.step;
    }
    expect(last).toBe(COACH_STEPS.length - 1);
  });

  it("points, in a few words, never a paragraph", () => {
    const screens = [
      "welcome",
      "pin",
      "menu",
      "balance",
      "withdraw",
      "other",
      "take_card",
      "take_cash",
    ];
    for (const sc of screens)
      expect(atmCoach(at(sc))!.tip.split(" ").length).toBeLessThanOrEqual(6);
  });

  it("gives the card back before the cash, as a real ATM does", () => {
    expect(atmCoach(at("take_card", { paid: true }))!.step).toBeLessThan(
      atmCoach(at("take_cash", { paid: true }))!.step,
    );
  });

  it("helps after a wrong PIN, and from a side screen back to the cash", () => {
    expect(atmCoach(at("pin", { wrongPin: true }))!.tip).toMatch(/again/i);
    expect(atmCoach(at("balance"))!.spot).toBe("back_key");
  });

  it("never tells you how much to take", () => {
    for (const sc of ["withdraw", "other"]) expect(atmCoach(at(sc))!.tip).not.toMatch(/\$\d/);
  });

  it("finishes once the cash and the receipt are taken, not before", () => {
    expect(coachFinished(at("take_cash", { paid: true }))).toBe(false);
    expect(coachFinished(at("thanks", { paid: true, receiptOut: true }))).toBe(false);
    expect(coachFinished(at("thanks", { paid: true }))).toBe(true);
    // Walking off without cash is not the end of the stage.
    expect(coachFinished(at("thanks"))).toBe(false);
  });
});

describe("Marcus and his cheque", () => {
  const held = { id: MARCUS_CHEQUE_ID, direction: "in", status: "held" } as Cheque;
  it("waits until you have used the ATM, so the story runs deposit, ATM, cheque", () => {
    expect(dueMoment({ hasAccount: true, cheques: [held], atmDone: false }, new Set())).toBeNull();
    expect(dueMoment({ hasAccount: true, cheques: [held], atmDone: true }, new Set())?.id).toBe(
      "marcus_cheque",
    );
  });
});

describe("the guide's side notes", () => {
  it("mention every ATM feature the walk-through itself doesn't use", () => {
    const all = Object.values(COACH_NOTES).join(" ");
    for (const f of [
      "CLEAR",
      "CANCEL",
      "lock",
      "BALANCE",
      "MINI STATEMENT",
      "FAST CASH",
      "$500",
      "OTHER AMOUNT",
      "RECEIPT",
      "PRINT RECEIPT",
      "BACK",
    ]) {
      expect(all).toContain(f);
    }
  });

  it("are said where they matter", () => {
    expect(atmCoach(at("pin"))!.note).toBe(COACH_NOTES.pin);
    expect(atmCoach(at("menu"))!.note).toBe(COACH_NOTES.menu);
    expect(atmCoach(at("withdraw"))!.note).toBe(COACH_NOTES.withdraw);
    expect(atmCoach(at("balance"))!.note).toBe(COACH_NOTES.side);
  });

  it("explain, never advise", () => {
    for (const n of Object.values(COACH_NOTES))
      expect(n).not.toMatch(/\byou should\b|\bbest\b|recommend/i);
  });
});
