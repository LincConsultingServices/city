import { describe, expect, it } from "vitest";
import { ANNOUNCEMENTS, FIRST_S, GAP_S, gapIn } from "./ambience";

describe("the bank's ambience", () => {
  it("announces facts, never advice", () => {
    for (const line of ANNOUNCEMENTS) {
      expect(line).not.toMatch(/\byou should\b|\bbest\b|\brecommend|\binvest/i);
    }
  });

  it("chimes more often than it announces, and counts cash least of all", () => {
    expect(GAP_S.chime[1]).toBeLessThanOrEqual(GAP_S.announce[0]);
    expect(GAP_S.announce[1]).toBeLessThanOrEqual(GAP_S.cash[0]);
    expect(FIRST_S.cash[0]).toBeGreaterThan(FIRST_S.announce[1]);
  });

  it("picks gaps inside their range", () => {
    expect(gapIn([10, 20], 0)).toBe(10);
    expect(gapIn([10, 20], 0.5)).toBe(15);
    expect(gapIn([10, 20], 0.999)).toBeLessThan(20);
  });
});
