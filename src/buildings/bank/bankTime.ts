// Bank time: which finished chapters still have months to pass, and what those
// months did, in plain sentences for the "3 months later" card.
//
// The server decides how long each chapter takes and does the sums
// (academy-backend, bank_time.go). This file only works out what to ask for and
// how to say what came back.
import type {
  BankAccount,
  BankView,
  Loan,
  StatementLine,
  TermDeposit,
  TimePassed,
} from "@/framework/api";
import type { ChapterId } from "./chapters";

const stageOf = (c: ChapterId): string => `bank.${c}`;

/**
 * The stages to tell the bank about, or null when there is nothing to do.
 *
 * An account from when a bank month was a real day is told about everything
 * done so far, even nothing: that moves it onto the calendar, and no money moves.
 */
export function stagesDue(
  account: BankAccount | null,
  rules: BankView["rules"] | null,
  done: ReadonlySet<ChapterId>,
): string[] | null {
  const months = rules?.stageMonths;
  // A server that doesn't keep the calendar yet: leave it be.
  if (!account || !months) return null;
  const counted = new Set(account.timeStages);
  const due = [...done].map(stageOf).filter((id) => (months[id] ?? 0) > 0 && !counted.has(id));
  if (!account.stageTime) return due;
  return due.length > 0 ? due : null;
}

export const monthsLater = (n: number): string => (n === 1 ? "1 month later" : `${n} months later`);

const depositName = (d: TermDeposit): string =>
  `${d.termMonths}-month ${d.kind === "fd" ? "fixed" : "recurring"} deposit`;

export interface TimeLine {
  text: string;
  /** Money that arrived in the account, shown beside it. */
  amount?: number;
}

/** What the months did, one short line each. */
export function timeLines(
  passed: TimePassed,
  s: { account: BankAccount; deposits: readonly TermDeposit[]; loans: readonly Loan[] },
): TimeLine[] {
  const out: TimeLine[] = [];
  const of = (kind: string) => passed.lines.filter((l) => l.kind === kind);
  const sum = (kind: string) => of(kind).reduce((n, l) => n + l.amount, 0);

  const interest = sum("interest");
  if (interest > 0) out.push({ text: "Interest on your savings", amount: interest });
  else if (s.account.type === "current")
    out.push({ text: "No interest: a current account doesn't earn any" });
  else out.push({ text: "No interest yet: under $100 earns less than a dollar a month" });

  for (const l of of("deposit_payout")) out.push({ text: l.note, amount: l.amount });
  const saved = sum("instalment");
  if (saved < 0) out.push({ text: "Paid into your recurring deposit", amount: saved });
  for (const d of s.deposits) {
    if (d.status !== "active") continue;
    out.push({
      text: `${depositName(d)}: month ${d.monthsDone} of ${d.termMonths}, worth $${d.value} now`,
    });
  }

  const loan = of("loan_payment");
  const paid = loan.filter((l) => l.amount < 0);
  if (paid.length > 0) {
    const owed = s.loans.find((l) => l.status === "active")?.outstanding ?? 0;
    out.push({
      text: `${paid.length === 1 ? "1 loan instalment" : `${paid.length} loan instalments`} paid. ${
        owed > 0 ? `You still owe $${owed}` : "Your loan is repaid in full"
      }`,
      amount: paid.reduce((n, l) => n + l.amount, 0),
    });
  }
  const missed = loan.length - paid.length;
  if (missed > 0)
    out.push({
      text: `${missed === 1 ? "1 loan instalment" : `${missed} loan instalments`} missed: there wasn't enough in the account. No fee, but the interest was added to what you owe`,
    });

  if (passed.scoreAfter !== passed.scoreBefore)
    out.push({ text: `Credit score: ${passed.scoreBefore} → ${passed.scoreAfter}` });
  return out;
}

/** "in 2 months", for a deposit or a loan with that many left. */
export const inMonths = (n: number): string =>
  n <= 0 ? "at the end of this month" : n === 1 ? "in 1 month" : `in ${n} months`;

/** The month of the story a line belongs to; older lines have only their date. */
export function lineWhen(l: StatementLine): string {
  if (l.month) return `Month ${l.month}`;
  const d = new Date(l.at);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString(undefined, { day: "numeric", month: "short" });
}
