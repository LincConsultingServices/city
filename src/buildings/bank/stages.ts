// The bank as a series of stages: which places are open at each one, and the
// task list for each.
//
// You finish one stage before the next begins. Each desk and machine opens at
// the stage that teaches it (Daniel at chapter 2, the ATMs at chapter 4,
// Sofia at chapter 8…), and once open it stays open. Walking up to a place that
// isn't open yet says which chapter it belongs to and what to do now.
//
// The tasks are the stage's steps, ticked off as you do them, so the Next card
// can say exactly what's left. A chapter is done (chapters.ts) once its tasks
// are; the two are kept in step by the tests.
import type { BankAccount, Cheque, StatementLine } from "@/framework/api";
import { CHAPTER_HOW, chapterById, type ChapterId } from "./chapters";
import type { Explored } from "./nextStep";

/** The chapter each place opens at. Places not listed are open from the start. */
export const STATION_OPENS: Readonly<Record<string, ChapterId>> = {
  st_accounts: 2,
  st_token: 3,
  st_window1: 3,
  st_printer: 3,
  st_atm: 4,
  st_window2: 5,
  st_dropbox: 5,
  st_savings: 7,
  st_loans: 8,
  st_manager: 10,
};

/** The stage you are on: the first chapter not done yet (10 once all are). */
export function reachedChapter(done: ReadonlySet<ChapterId>): ChapterId {
  for (let c = 1; c <= 10; c++) if (!done.has(c as ChapterId)) return c as ChapterId;
  return 10;
}

/**
 * Whether a place is open: its chapter has been reached, or done already (a
 * player from before the stages came in may have done them out of order, and
 * nothing they have done is ever taken away).
 */
export function stationOpen(stationId: string, done: ReadonlySet<ChapterId>): boolean {
  const at = STATION_OPENS[stationId];
  if (at === undefined) return true;
  return at <= reachedChapter(done) || done.has(at);
}

/** What a closed place says when you walk up to it. */
export function closedLine(stationId: string, done: ReadonlySet<ChapterId>): string {
  const at = STATION_OPENS[stationId] ?? 1;
  const now = reachedChapter(done);
  return `This is for chapter ${at}, ${chapterById(at).title}. You're on chapter ${now}: ${CHAPTER_HOW[now]}`;
}

/** What the task list looks at. */
export interface TaskInput {
  account: BankAccount | null;
  statement: readonly StatementLine[];
  cheques: readonly Cheque[];
  explored: ReadonlySet<Explored>;
  deposits: number;
  loans: number;
  /** Rosa's tour is under way right now. */
  touring: boolean;
  /** Mr Hale's review has been passed. */
  reviewPassed: boolean;
}

export interface StageTask {
  text: string;
  done: boolean;
}

/** A stage's steps, in order, each ticked once done. */
export function stageTasks(chapter: ChapterId, s: TaskInput): StageTask[] {
  const a = s.account;
  const t = (text: string, done: boolean): StageTask => ({ text, done });
  const tried = (e: Explored) => s.explored.has(e);
  switch (chapter) {
    case 1:
      return [
        t("Talk to Rosa at the welcome desk", s.touring || tried("tour") || a !== null),
        t("Walk round the bank with her, or skip the tour", tried("tour") || a !== null),
      ];
    case 2:
      return [
        t("Show your ID and fill in the form with Daniel", a !== null),
        t("Choose a PIN and collect your debit card", Boolean(a?.cardIssuedAt)),
      ];
    case 3:
      return [
        t(
          "Take an A ticket and pay cash in at window 1",
          s.statement.some((l) => l.kind === "deposit"),
        ),
        t("Print your passbook to see it on paper", tried("printer")),
      ];
    case 4:
      return [
        t(
          "Take cash out at the ATM with your card and PIN",
          tried("atmcash") ||
            s.statement.some((l) => l.kind === "withdrawal" && l.channel === "atm"),
        ),
      ];
    case 5: {
      const paidIn = s.cheques.some((c) => c.direction === "in" && c.status !== "held");
      const cleared = s.cheques.some((c) => c.direction === "in" && c.status === "cleared");
      return [
        t("Pay in your cheque at the drop box or window 2", paidIn),
        t("Wait for it to clear", cleared),
        t("Spot the bad cheques with Omar at window 2", tried("spot")),
      ];
    }
    case 6:
      return [
        t(
          "Send money to someone, or have your café pay paid in",
          Boolean(a?.salaryToAccount) || s.statement.some((l) => l.kind === "transfer"),
        ),
      ];
    case 7:
      return [
        t(
          "Try Farah's calculator with an amount or a time of your own",
          tried("grow") || s.deposits > 0,
        ),
      ];
    case 8:
      return [
        t("See your credit score with Sofia", tried("credit") || s.loans > 0),
        t("See what a loan would cost you in total", tried("loancost") || s.loans > 0),
      ];
    case 9:
      return [
        t("Head out into the city and watch your phone", Boolean(a?.scam)),
        t(
          "Deal with the text: reply, ignore or report it",
          Boolean(a?.scam) && a?.scam !== "flagged",
        ),
      ];
    case 10:
      return [t("Answer Mr Hale's four questions in his office", s.reviewPassed)];
  }
}
