import { describe, expect, it } from "vitest";
import type { Loan, StatementLine, TermDeposit } from "@/framework/api";
import { explainLine, REVIEW_QUESTIONS, reviewMissing, reviewOpen, yearInMoney } from "./hale";

const line = (
  kind: string,
  amount: number,
  balanceAfter: number,
  extra: Partial<StatementLine> = {},
): StatementLine => ({
  id: `${kind}${amount}`,
  kind,
  channel: "bank",
  amount,
  balanceAfter,
  note: "",
  at: "2026-12-18T10:00:00Z",
  ...extra,
});

const fd = (extra: Partial<TermDeposit>): TermDeposit => ({
  id: "fd1",
  kind: "fd",
  principal: 200,
  monthly: 0,
  termMonths: 3,
  rateBp: 300,
  openedAt: "2026-12-01T00:00:00Z",
  maturesAt: "2026-12-04T00:00:00Z",
  monthsDone: 1,
  paid: 200,
  instalments: 0,
  skipped: 0,
  value: 206,
  savingsValue: 202,
  status: "active",
  ...extra,
});

const loan: Loan = {
  id: "l1",
  purpose: "",
  principal: 500,
  termMonths: 6,
  rateBp: 200,
  instalment: 91,
  outstanding: 420,
  openedAt: "2026-12-01T00:00:00Z",
  monthsDone: 1,
  paid: 91,
  interestPaid: 11,
  onTime: 1,
  missed: 0,
  status: "active",
};

describe("Mr Hale's review opens", () => {
  it("once chapters 2 to 8 are done, whatever happened with 1 and 9", () => {
    expect(reviewOpen({ chapters: new Set([1, 2, 3, 4, 5, 6, 7]) })).toBe(false);
    expect(reviewMissing({ chapters: new Set([2, 3, 5]) })).toEqual([4, 6, 7, 8]);
    expect(reviewOpen({ chapters: new Set([2, 3, 4, 5, 6, 7, 8]) })).toBe(true);
  });

  it("asks the script's four questions", () => {
    expect(REVIEW_QUESTIONS).toHaveLength(4);
    expect(REVIEW_QUESTIONS[3]).toMatch(/frozen and asking for your PIN/);
  });
});

describe("my year in money", () => {
  it("adds up the passbook, the deposits and the loans", () => {
    const y = yearInMoney({
      statement: [
        line("deposit", 300, 300),
        line("salary", 120, 420),
        line("interest", 4, 424),
        line("withdrawal", -50, 374),
        line("card", -24, 350),
        line("transfer", -30, 320),
        line("deposit_open", -200, 120),
        line("loan", 500, 620),
        line("loan_payment", -91, 529),
      ],
      deposits: [fd({}), fd({ id: "fd0", status: "matured", paid: 100, value: 0, payout: 103 })],
      loans: [loan],
      cash: 40,
      balance: 529,
    });
    expect(y).toEqual({
      paidIn: 420,
      paidOut: 104,
      interestEarned: 4 + 6 + 3,
      borrowed: 500,
      interestPaid: 11,
      inDeposits: 206,
      owed: 420,
      worth: 40 + 529 + 206 - 420,
    });
  });

  it("is all zeros, apart from what you hold, for a brand-new account", () => {
    const y = yearInMoney({
      statement: [line("open", 0, 0)],
      deposits: [],
      loans: [],
      cash: 75,
      balance: 0,
    });
    expect(y.worth).toBe(75);
    expect(y.paidIn + y.paidOut + y.interestEarned + y.borrowed).toBe(0);
  });
});

describe("query a transaction", () => {
  it("explains every kind of line, with the balance before and after", () => {
    const kinds = [
      "deposit",
      "withdrawal",
      "interest",
      "cheque_in",
      "cheque_out",
      "card",
      "salary",
      "deposit_open",
      "instalment",
      "deposit_payout",
      "loan",
      "loan_payment",
    ];
    for (const k of kinds) {
      const amount = [
        "withdrawal",
        "cheque_out",
        "card",
        "deposit_open",
        "instalment",
        "loan_payment",
      ].includes(k)
        ? -40
        : 40;
      const text = explainLine(line(k, amount, 140 + amount > 0 ? 140 : 100));
      expect(text, k).toMatch(/\$40/);
      expect(text, k).not.toMatch(/undefined|NaN/);
    }
    expect(explainLine(line("deposit", 50, 150, { channel: "atm" }))).toMatch(
      /at the ATM.*from \$100 to \$150/,
    );
    expect(explainLine(line("transfer", -30, 70, { note: "City Utilities" }))).toMatch(
      /sent \$30.*City Utilities/,
    );
    expect(explainLine(line("mystery", 5, 5, { note: "Something new" }))).toMatch(/Something new/);
  });

  it("explains, never advises", () => {
    const all = ["deposit", "loan", "loan_payment", "interest", "card"].map((k) =>
      explainLine(line(k, 10, 10)),
    );
    for (const t of all) expect(t).not.toMatch(/you should|we recommend|best (option|choice)/i);
  });
});
