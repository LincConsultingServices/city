import { describe, expect, it } from "vitest";
import type { Cheque } from "@/framework/api";
import { dueMoment, MARCUS_CHEQUE_ID, MOMENTS, type MomentId } from "./moments";
import { STAFF } from "./cast";

const cheque = (extra: Partial<Cheque>): Cheque => ({
  id: "c1",
  direction: "in",
  number: "000001",
  from: "Someone",
  to: "Tester",
  amount: 50,
  words: "Fifty dollars only",
  date: "2026-12-16",
  crossed: false,
  status: "held",
  createdAt: "2026-12-16T09:00:00Z",
  ...extra,
});
const marcus = (status: Cheque["status"]) =>
  cheque({ id: MARCUS_CHEQUE_ID, from: "Marcus Ofori", amount: 150, status });
const seen = (...ids: MomentId[]) => new Set<MomentId>(ids);

describe("the bank's scripted moments", () => {
  it("plays nothing before there is an account", () => {
    expect(dueMoment({ hasAccount: false, cheques: [marcus("held")] }, seen())).toBeNull();
  });

  it("brings Marcus in while his cheque is still in your pocket, once", () => {
    expect(dueMoment({ hasAccount: true, cheques: [marcus("held")] }, seen())?.id).toBe(
      "marcus_cheque",
    );
    expect(
      dueMoment({ hasAccount: true, cheques: [marcus("held")] }, seen("marcus_cheque")),
    ).toBeNull();
    // Already paid in: too late for him to hand it over.
    expect(dueMoment({ hasAccount: true, cheques: [marcus("clearing")] }, seen())).toBeNull();
  });

  it("has Daniel explain bouncing after you write your first cheque", () => {
    const wrote = [marcus("cleared"), cheque({ id: "out1", direction: "out", status: "paid" })];
    expect(dueMoment({ hasAccount: true, cheques: [marcus("cleared")] }, seen())).toBeNull();
    expect(dueMoment({ hasAccount: true, cheques: wrote }, seen())?.id).toBe("daniel_bounced");
    expect(dueMoment({ hasAccount: true, cheques: wrote }, seen("daniel_bounced"))).toBeNull();
  });

  it("explains without advising, like the rest of the bank", () => {
    // Daniel's line is a rule of how cheques work, not advice about money.
    for (const m of Object.values(MOMENTS)) {
      for (const l of m.lines) expect(l).not.toMatch(/you should (save|spend|invest|borrow)/i);
    }
    expect(STAFF.some((s) => s.id === "daniel")).toBe(true);
  });
});
