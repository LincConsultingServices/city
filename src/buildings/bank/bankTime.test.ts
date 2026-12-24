import { describe, expect, it } from "vitest";
import type { BankAccount, Loan, StatementLine, TermDeposit, TimePassed } from "@/framework/api";
import type { ChapterId } from "./chapters";
import { inMonths, monthsLater, stagesDue, timeLines } from "./bankTime";

const account = (extra: Partial<BankAccount> = {}): BankAccount => ({
  accountNumber: "4012345678",
  type: "savings",
  holder: "Asha Rao",
  signature: "A. Rao",
  balance: 1200,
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
const rules = {
  products: {},
  stageMonths: { "bank.4": 1, "bank.5": 1, "bank.6": 2, "bank.7": 3, "bank.8": 3, "bank.9": 2 },
};
const done = (...c: ChapterId[]) => new Set<ChapterId>(c);
const line = (kind: string, amount: number, note = ""): StatementLine => ({
  id: `${kind}${amount}${note}`,
  kind,
  channel: "bank",
  amount,
  balanceAfter: 0,
  note,
  at: "2026-12-22T10:00:00Z",
});
const passed = (extra: Partial<TimePassed> = {}): TimePassed => ({
  months: 3,
  month: 7,
  lines: [],
  scoreBefore: 620,
  scoreAfter: 620,
  ...extra,
});

describe("which stages have months to pass", () => {
  it("asks for a finished chapter once, and not for the first visit", () => {
    expect(stagesDue(account(), rules, done(1, 2, 3))).toBeNull();
    expect(stagesDue(account(), rules, done(1, 2, 3, 4))).toEqual(["bank.4"]);
    expect(stagesDue(account({ timeStages: ["bank.4"] }), rules, done(1, 2, 3, 4))).toBeNull();
    expect(stagesDue(account({ timeStages: ["bank.4"] }), rules, done(4, 5, 6))).toEqual([
      "bank.5",
      "bank.6",
    ]);
  });

  it("moves an old account onto the calendar even with nothing done", () => {
    const old = account({ stageTime: false });
    expect(stagesDue(old, rules, done(1, 2))).toEqual([]);
    expect(stagesDue(old, rules, done(1, 2, 3, 4, 5))).toEqual(["bank.4", "bank.5"]);
  });

  it("leaves things alone with no account, or a server without the calendar", () => {
    expect(stagesDue(null, rules, done(1, 4))).toBeNull();
    expect(stagesDue(account({ stageTime: false }), { products: {} }, done(4))).toBeNull();
    expect(stagesDue(account(), null, done(4))).toBeNull();
  });
});

describe("what the months did", () => {
  const fd: TermDeposit = {
    id: "fd1",
    kind: "fd",
    principal: 500,
    monthly: 0,
    termMonths: 6,
    rateBp: 200,
    openedAt: "2026-12-01T00:00:00Z",
    monthsDone: 3,
    paid: 500,
    instalments: 0,
    skipped: 0,
    value: 530,
    savingsValue: 515,
    status: "active",
  };
  const loan: Loan = {
    id: "l1",
    purpose: "",
    principal: 300,
    termMonths: 6,
    rateBp: 250,
    instalment: 55,
    outstanding: 160,
    openedAt: "2026-12-01T00:00:00Z",
    monthsDone: 3,
    paid: 110,
    interestPaid: 20,
    onTime: 2,
    missed: 1,
    status: "active",
  };

  it("adds up the interest, and shows each deposit and the loan", () => {
    const lines = timeLines(
      passed({
        lines: [
          line("interest", 12),
          line("interest", 13),
          line("deposit_payout", 209, "3-month fixed deposit matured"),
          line("loan_payment", -55, "a"),
          line("loan_payment", -55, "b"),
          line("loan_payment", 0, "missed"),
        ],
        scoreAfter: 635,
      }),
      { account: account(), deposits: [fd], loans: [loan] },
    );
    expect(lines[0]).toEqual({ text: "Interest on your savings", amount: 25 });
    expect(lines).toContainEqual({ text: "3-month fixed deposit matured", amount: 209 });
    expect(lines).toContainEqual({
      text: "6-month fixed deposit: month 3 of 6, worth $530 now",
    });
    expect(lines).toContainEqual({
      text: "2 loan instalments paid. You still owe $160",
      amount: -110,
    });
    expect(lines.some((l) => /1 loan instalment missed/.test(l.text))).toBe(true);
    expect(lines.at(-1)).toEqual({ text: "Credit score: 620 → 635" });
  });

  it("says why there was no interest", () => {
    const none = { deposits: [], loans: [] };
    expect(timeLines(passed(), { account: account({ balance: 40 }), ...none })[0].text).toMatch(
      /under \$100/,
    );
    expect(timeLines(passed(), { account: account({ type: "current" }), ...none })[0].text).toMatch(
      /current account/,
    );
  });
});

describe("the words for time", () => {
  it("counts months in English", () => {
    expect(monthsLater(1)).toBe("1 month later");
    expect(monthsLater(3)).toBe("3 months later");
    expect(inMonths(1)).toBe("in 1 month");
    expect(inMonths(6)).toBe("in 6 months");
  });
});
