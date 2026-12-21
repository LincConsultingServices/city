import { beforeEach, describe, expect, it, vi } from "vitest";
import type { BankAccount, Cheque, StatementLine } from "@/framework/api";

const writes: unknown[] = [];
vi.mock("@/framework/session/sync", () => ({
  readSession: () => null,
  writeSession: (_id: string, blob: unknown) => writes.push(blob),
  writeSessionNow: (_id: string, blob: unknown) => writes.push(blob),
}));

const {
  CHAPTERS,
  chaptersDoneNow,
  checkDue,
  fromBlob,
  recordChapters,
  recordCheck,
  toBlob,
  useBankProgress,
} = await import("./chapters");
const { QUICK_CHECKS } = await import("./quickChecks");

const account = (extra: Partial<BankAccount> = {}): BankAccount => ({
  accountNumber: "4012345678",
  type: "savings",
  holder: "Asha Rao",
  signature: "Asha Rao",
  balance: 100,
  openedAt: "2026-12-16T09:00:00Z",
  monthsSettled: 0,
  typeChanges: 0,
  reviews: [],
  salaryToAccount: false,
  chequeLeaves: 0,
  ...extra,
});
const line = (kind: string): StatementLine => ({
  id: kind,
  kind,
  channel: "bank",
  amount: 100,
  balanceAfter: 100,
  note: "",
  at: "2026-12-16T09:00:00Z",
});
const cleared: Cheque = {
  id: "c1",
  direction: "in",
  number: "000001",
  from: "Marcus Ofori",
  to: "Asha Rao",
  amount: 150,
  words: "One hundred and fifty dollars only",
  date: "2026-12-16",
  crossed: false,
  status: "cleared",
  createdAt: "2026-12-16T09:00:00Z",
};
const done = (
  a: BankAccount | null,
  more: { statement?: StatementLine[]; cheques?: Cheque[]; explored?: string[] } = {},
) =>
  chaptersDoneNow({
    account: a,
    statement: more.statement ?? [],
    cheques: more.cheques ?? [],
    explored: new Set(more.explored ?? []) as never,
  });

describe("which chapters are done", () => {
  it("has none before there is an account", () => {
    expect(done(null)).toEqual([]);
  });

  it("finishes chapter 1 with the account, and 2 when the card is collected", () => {
    expect(done(account())).toEqual([1]);
    expect(done(account({ cardIssuedAt: "2026-12-16T10:00:00Z" }))).toEqual([1, 2]);
  });

  it("needs a deposit and the passbook printed for chapter 3", () => {
    expect(done(account(), { statement: [line("deposit")] })).not.toContain(3);
    expect(done(account(), { statement: [line("deposit")], explored: ["printer"] })).toContain(3);
  });

  it("needs a cleared cheque and the spot-the-cheque pile for chapter 5", () => {
    expect(done(account(), { cheques: [cleared] })).not.toContain(5);
    expect(done(account(), { cheques: [cleared], explored: ["spot"] })).toContain(5);
    const clearing = { ...cleared, status: "clearing" };
    expect(done(account(), { cheques: [clearing], explored: ["spot"] })).not.toContain(5);
  });

  it("needs cash out of the ATM for chapter 4, not just walking up to it", () => {
    expect(done(account(), {})).not.toContain(4);
    const atm = { ...line("withdrawal"), channel: "atm" };
    const counter = { ...line("withdrawal"), channel: "bank" };
    expect(done(account(), { statement: [counter] })).not.toContain(4);
    expect(done(account(), { statement: [atm] })).toContain(4);
  });

  it("counts doing the thing, never a money choice, for chapters 4, 7 and 8", () => {
    expect(done(account(), { explored: ["atmcash", "grow", "credit", "loancost"] })).toEqual([
      1, 4, 7, 8,
    ]);
  });

  it("does not finish chapters 7 and 8 just for opening a desk", () => {
    expect(done(account(), { explored: ["savings", "credit"] })).toEqual([1]);
    // The score alone is half of chapter 8; the cost of a loan is the other.
    expect(done(account(), { explored: ["credit"] })).not.toContain(8);
    expect(done(account(), { explored: ["loancost"] })).not.toContain(8);
  });

  it("finishes chapters 7 and 8 for a deposit or a loan of your own", () => {
    const d = chaptersDoneNow({
      account: account(),
      statement: [],
      cheques: [],
      explored: new Set(),
      deposits: 1,
      loans: 1,
    });
    expect(d).toEqual(expect.arrayContaining([7, 8]));
  });

  it("finishes chapter 6 with a transfer or salary to the account", () => {
    expect(done(account(), { statement: [line("transfer")] })).toContain(6);
    expect(done(account({ salaryToAccount: true }))).toContain(6);
  });

  it("finishes chapter 9 once the scam text is dealt with, whatever the choice", () => {
    expect(done(account({ scam: "flagged" }))).not.toContain(9);
    for (const scam of ["replied", "ignored", "reported"] as const)
      expect(done(account({ scam }))).toContain(9);
  });

  it("never finishes chapter 10 on its own: that is Mr Hale's review", () => {
    const all = done(account({ cardIssuedAt: "x", salaryToAccount: true, scam: "reported" }), {
      statement: [line("deposit")],
      cheques: [cleared],
      explored: ["printer", "spot", "atmcash", "grow", "credit", "loancost"],
    });
    expect(all).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
  });
});

describe("saved progress", () => {
  beforeEach(() => {
    writes.length = 0;
    useBankProgress.setState({ chapters: new Set(), checks: {} });
  });

  it("round-trips, and drops what it does not understand", () => {
    const p = { chapters: new Set([3, 1] as const), checks: { 1: { score: 2, of: 2 } } };
    expect(fromBlob(toBlob(p))).toEqual({
      chapters: new Set([1, 3]),
      checks: p.checks,
      intros: new Set(),
      tried: new Set(),
      seen: new Set(),
    });
    expect(toBlob(p).v).toBe(3);
    expect(fromBlob({ v: 4, chapters: [1] }).chapters.size).toBe(0);
    expect(fromBlob({ v: 1, chapters: [1, 11, "2", 2.5], checks: { 12: {}, 2: "x" } })).toEqual({
      chapters: new Set([1]),
      checks: {},
      intros: new Set(),
      // An old save: chapter 1 done means the tour was walked.
      tried: new Set(["tour"]),
      seen: new Set(),
    });
    expect(fromBlob(null).chapters.size).toBe(0);
  });

  it("reads an old save with the ATM and cheque chapters swapped", () => {
    const old = fromBlob({
      v: 1,
      chapters: [1, 2, 3, 4],
      checks: { 4: { score: 1, of: 3 }, 5: { score: 2, of: 2 } },
      intros: [4],
    });
    // Old 4 was cheques: now 5. Old 5 was the ATM: now 4.
    expect(old.chapters).toEqual(new Set([1, 2, 3, 5]));
    expect(old.checks).toEqual({ 5: { score: 1, of: 3 }, 4: { score: 2, of: 2 } });
    expect(old.intros).toEqual(new Set([5]));
    // An old ATM chapter is forgotten, to be worked out again from the passbook.
    expect(fromBlob({ v: 1, chapters: [5], checks: {} }).chapters.has(4)).toBe(false);
    expect(fromBlob({ v: 2, chapters: [3, 4], checks: {}, intros: [4] })).toMatchObject({
      chapters: new Set([3]),
      intros: new Set(),
    });
    // A v3 save is read as it is.
    expect(fromBlob({ v: 3, chapters: [4], checks: {} }).chapters).toEqual(new Set([4]));
  });

  it("never un-finishes a chapter, and only saves when something changed", () => {
    recordChapters([1, 2]);
    recordChapters([1]);
    expect([...useBankProgress.getState().chapters]).toEqual([1, 2]);
    expect(writes).toHaveLength(1);
  });

  it("keeps a quick check's first result only", () => {
    recordCheck(3, { score: 1, of: 3 });
    recordCheck(3, { score: 3, of: 3 });
    expect(useBankProgress.getState().checks[3]).toEqual({ score: 1, of: 3 });
  });

  it("offers the earliest done chapter whose check has not been taken", () => {
    expect(checkDue({ chapters: new Set(), checks: {} })).toBeNull();
    expect(checkDue({ chapters: new Set([1, 2]), checks: { 1: { score: 2, of: 2 } } })).toBe(2);
    expect(checkDue({ chapters: new Set([10]), checks: {} })).toBeNull();
  });
});

describe("the quick checks", () => {
  it("has two or three questions for each of chapters 1–9", () => {
    for (const c of CHAPTERS.filter((c) => c.id !== 10)) {
      const qs = QUICK_CHECKS[c.id as keyof typeof QUICK_CHECKS];
      expect(qs.length).toBeGreaterThanOrEqual(2);
      expect(qs.length).toBeLessThanOrEqual(3);
      for (const q of qs) {
        expect(q.options).toHaveLength(3);
        expect(new Set(q.options).size).toBe(3);
        expect(q.answer).toBeGreaterThanOrEqual(0);
        expect(q.answer).toBeLessThan(q.options.length);
        expect(q.why.length).toBeGreaterThan(10);
      }
    }
  });

  it("does not always put the right answer in the same place", () => {
    const at = Object.values(QUICK_CHECKS)
      .flat()
      .map((q) => q.answer);
    for (const n of [0, 1, 2]) expect(at.filter((a) => a === n).length).toBeGreaterThan(4);
  });

  it("never says what the player should do with their money", () => {
    const text = JSON.stringify(QUICK_CHECKS).toLowerCase();
    expect(text).not.toMatch(/\byou should\b|\bwe recommend\b/);
  });
});

describe("what a player has tried, in their own save", () => {
  it("round-trips what was tried and seen", () => {
    const p = fromBlob(
      toBlob({
        chapters: new Set([1, 2]),
        checks: {},
        tried: new Set(["tour", "grow"]),
        seen: new Set(["marcus_cheque"]),
      }),
    );
    expect([...(p.tried ?? [])].sort()).toEqual(["grow", "tour"]);
    expect([...(p.seen ?? [])]).toEqual(["marcus_cheque"]);
  });

  it("starts a new player with nothing tried and no scenes seen", () => {
    const p = fromBlob(null);
    expect(p.tried?.size ?? 0).toBe(0);
    expect(p.seen?.size ?? 0).toBe(0);
  });

  it("works out an old save's steps from its chapters, not from the browser", () => {
    const p = fromBlob({ v: 3, chapters: [1, 2, 3, 4, 5, 6, 7], checks: {} });
    expect(p.tried?.has("tour")).toBe(true);
    expect(p.tried?.has("atmcash")).toBe(true);
    expect(p.tried?.has("grow")).toBe(true);
    // Chapter 8 isn't done, so Sofia's steps aren't counted.
    expect(p.tried?.has("credit")).toBe(false);
    expect(p.tried?.has("loancost")).toBe(false);
  });

  it("drops anything it doesn't know", () => {
    const p = fromBlob({ v: 3, chapters: [], checks: {}, tried: ["grow", "nonsense", 4] });
    expect([...(p.tried ?? [])]).toEqual(["grow"]);
  });
});
