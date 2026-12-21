import { describe, expect, it } from "vitest";
import {
  CHAPTERS,
  fromBlob,
  introDue,
  toBlob,
  type BankProgress,
  type ChapterId,
} from "./chapters";
import { STAGE_INTROS } from "./stageIntros";
import { STAGE_ICONS } from "@/ui/stageIcons";
import { bankNextStep, type Explored, type TourState } from "./nextStep";

const progress = (done: ChapterId[], intros: ChapterId[] = []): BankProgress => ({
  chapters: new Set(done),
  checks: {},
  intros: new Set(intros),
});

describe("the Next stage card", () => {
  it("has words for every chapter: a reason, three steps and a tip", () => {
    for (const c of CHAPTERS) {
      const w = STAGE_INTROS[c.id];
      expect(w, `chapter ${c.id}`).toBeTruthy();
      expect(w.blurb.length).toBeGreaterThan(20);
      expect(w.steps).toHaveLength(3);
      expect(w.tip.length).toBeGreaterThan(10);
      for (const s of w.steps) expect(STAGE_ICONS).toContain(s.icon);
    }
  });

  it("explains, never advises", () => {
    const all = Object.values(STAGE_INTROS).flatMap((w) => [
      w.blurb,
      w.tip,
      ...w.steps.map((s) => s.text),
    ]);
    for (const line of all)
      expect(line).not.toMatch(/\byou should\b|\bbest\b|\brecommend|\bsmart move\b/i);
  });

  it("shows once, for the chapter the Next card leads to, if it isn't done", () => {
    expect(introDue(progress([1, 2]), 3)).toBe(3);
    expect(introDue(progress([1, 2], [3]), 3)).toBeNull(); // already shown
    expect(introDue(progress([1, 2, 3]), 3)).toBeNull(); // already done
    expect(introDue(progress([]), null)).toBeNull(); // nothing left to lead to
  });

  it("remembers which cards were shown, and reads old saves without them", () => {
    const p = progress([1, 2], [1, 3]);
    expect(fromBlob(toBlob(p)).intros).toEqual(new Set([1, 3]));
    expect(fromBlob({ v: 1, chapters: [1], checks: {} }).intros?.size).toBe(0);
    expect(fromBlob({ v: 1, chapters: [1], checks: {}, intros: [3, 11, "2"] }).intros).toEqual(
      new Set([3]),
    );
  });

  it("follows the Next card from the first visit to Mr Hale", () => {
    const base: TourState = {
      hasAccount: false,
      deposited: false,
      hasCard: true,
      heldCheque: false,
      printed: false,
      hasDeposits: false,
      hasLoans: false,
      explored: new Set<Explored>(),
    };
    expect(bankNextStep(base)?.chapter).toBe(1);
    expect(bankNextStep({ ...base, hasAccount: true })?.chapter).toBe(3);
    expect(
      bankNextStep({ ...base, hasAccount: true, deposited: true, printed: true, heldCheque: true })
        ?.chapter,
    ).toBe(4);
    expect(
      bankNextStep({
        ...base,
        hasAccount: true,
        deposited: true,
        printed: true,
        heldCheque: true,
        explored: new Set<Explored>(["atmcash"]),
      })?.chapter,
    ).toBe(5);
    const after = {
      ...base,
      hasAccount: true,
      deposited: true,
      printed: true,
      hasDeposits: true,
      hasLoans: true,
      movedMoney: true,
      explored: new Set<Explored>(["spot", "atmcash"]),
    };
    expect(bankNextStep({ ...after, scamComing: true })?.chapter).toBe(9);
    expect(bankNextStep({ ...after, reviewReady: true })?.chapter).toBe(10);
  });
});
