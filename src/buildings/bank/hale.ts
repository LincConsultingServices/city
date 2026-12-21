// Mr Hale's office: the numbers behind "My year in money", the plain-English
// reading of a passbook line for "Query a transaction", and when his review
// opens (docs/Bank_Journey_Script.md, chapter 10).
//
// He explains; he never advises. Nothing here says whether a number is good or
// bad, or what to do about it.
import type { Loan, StatementLine, TermDeposit } from "@/framework/api";
import type { BankProgress } from "./chapters";

/** The script: "Opens when chapters 2–8 are done." */
export const REVIEW_NEEDS = [2, 3, 4, 5, 6, 7, 8] as const;

export const reviewOpen = (p: Pick<BankProgress, "chapters">): boolean =>
  REVIEW_NEEDS.every((c) => p.chapters.has(c));

/** The chapters still to do before the review opens. */
export const reviewMissing = (p: Pick<BankProgress, "chapters">): number[] =>
  REVIEW_NEEDS.filter((c) => !p.chapters.has(c));

/** The script's questions, word for word (the server grades the same four). */
export const REVIEW_QUESTIONS = [
  "A friend says a savings account and a current account are the same thing. What would you tell them?",
  "You have $1,000, and you might need $300 of it next month. How would you think about where to keep it?",
  "Someone offers you a loan today with no questions asked. What would you want to know before saying yes?",
  "You get a message saying your account is frozen and asking for your PIN. What do you do, and why?",
];

export interface YearInMoney {
  /** Money into the account from outside it: cash, cheques, salary, transfers. */
  paidIn: number;
  /** Money out of the account: cash, card, cheques, transfers. */
  paidOut: number;
  /** Interest the bank paid on savings and on deposits. */
  interestEarned: number;
  /** Everything ever borrowed. */
  borrowed: number;
  /** Interest paid on loans so far. */
  interestPaid: number;
  /** Fixed and recurring deposits still running, at today's value. */
  inDeposits: number;
  /** What is still owed on loans. */
  owed: number;
  /** Cash + account + deposits − what's owed. */
  worth: number;
}

const IN = new Set(["deposit", "cheque_in", "salary", "transfer"]);
const OUT = new Set(["withdrawal", "card", "cheque_out", "transfer"]);

export function yearInMoney(s: {
  statement: readonly StatementLine[];
  deposits: readonly TermDeposit[];
  loans: readonly Loan[];
  cash: number;
  balance: number;
}): YearInMoney {
  let paidIn = 0;
  let paidOut = 0;
  let interest = 0;
  for (const l of s.statement) {
    if (l.kind === "interest") interest += l.amount;
    else if (IN.has(l.kind) && l.amount > 0) paidIn += l.amount;
    else if (OUT.has(l.kind) && l.amount < 0) paidOut -= l.amount;
  }
  let inDeposits = 0;
  for (const d of s.deposits) {
    if (d.status === "active") {
      inDeposits += d.value;
      interest += Math.max(0, d.value - d.paid);
    } else {
      interest += Math.max(0, (d.payout ?? d.paid) - d.paid);
    }
  }
  const borrowed = s.loans.reduce((n, l) => n + l.principal, 0);
  const interestPaid = s.loans.reduce((n, l) => n + l.interestPaid, 0);
  const owed = s.loans.filter((l) => l.status === "active").reduce((n, l) => n + l.outstanding, 0);
  return {
    paidIn,
    paidOut,
    interestEarned: interest,
    borrowed,
    interestPaid,
    inDeposits,
    owed,
    worth: s.cash + s.balance + inDeposits - owed,
  };
}

const usd = (n: number) => `$${Math.abs(n).toLocaleString("en-US")}`;

const WHERE: Record<string, string> = {
  atm: " at the ATM",
  counter: " at the counter",
};

/** What Mr Hale says about one passbook line. */
export function explainLine(l: StatementLine): string {
  const before = l.balanceAfter - l.amount;
  const where = WHERE[l.channel] ?? "";
  const moved = `Your balance went from ${usd(before)} to ${usd(l.balanceAfter)}.`;
  switch (l.kind) {
    case "open":
      return "That's the day your account was opened. Every line after it is a change to the same account, in order.";
    case "deposit":
      return `You paid ${usd(l.amount)} in cash into the account${where}. Cash in the account is kept safe and written down. ${moved}`;
    case "withdrawal":
      return `You took ${usd(l.amount)} out in cash${where}. The money left the account and went into your pocket. ${moved}`;
    case "interest":
      return `Interest: the bank paid you ${usd(l.amount)} for keeping your money here${l.month ? ` during bank month ${l.month}` : ""}. It's worked out on the balance, which is why it grows a little more each month: interest earns interest. ${moved}`;
    case "cheque_in":
      return `A cheque for ${usd(l.amount)} you paid in. The money reached the account once the other bank confirmed the cheque was good: that wait is called clearing. ${moved}`;
    case "cheque_out":
      return `A cheque you wrote, for ${usd(l.amount)}. When the person you paid presented it, the bank took the money from your account. ${moved}`;
    case "transfer":
      return l.amount < 0
        ? `You sent ${usd(l.amount)} straight to another account${l.note ? ` (${l.note})` : ""}. No cash or cheque involved: the bank moved it between accounts. ${moved}`
        : `${usd(l.amount)} sent to you from another account${l.note ? ` (${l.note})` : ""}. ${moved}`;
    case "card":
      return `You paid ${usd(l.amount)} with your debit card${where}. A debit card spends money that's already in your account, so it came straight out. ${moved}`;
    case "salary":
      return `Your pay, ${usd(l.amount)}, paid straight into the account instead of into your pocket. ${moved}`;
    case "type_change":
      return `You switched the account type${l.note ? `: ${l.note.toLowerCase()}` : ""}. No money moved, so the balance stayed the same.`;
    case "deposit_open":
      return `You moved ${usd(l.amount)} from the account into a fixed deposit. It's still yours, earning a fixed rate, but locked away until it matures. ${moved}`;
    case "instalment":
      return `A recurring deposit instalment: ${usd(l.amount)} moved from the account into your RD, as agreed, this month. ${moved}`;
    case "deposit_payout":
      return `A deposit came back to you: ${usd(l.amount)}, what you put in plus the interest it earned. ${moved}`;
    case "loan":
      return `The loan: ${usd(l.amount)} the bank lent you, paid into the account. You pay it back in instalments, with interest. ${moved}`;
    case "loan_payment":
      return `A loan instalment of ${usd(l.amount)}. Part of it pays the interest for the month and the rest pays down what you owe. ${moved}`;
    case "close":
      return `The account was closed and its ${usd(l.amount)} came back to you as cash.`;
    default:
      return `${l.note || "A change to your account"}: ${l.amount >= 0 ? "in" : "out"} ${usd(l.amount)}. ${moved}`;
  }
}
