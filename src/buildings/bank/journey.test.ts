// The whole bank, played in order: at every step the Next card must point at a
// place that is open, at the stage you're on, and a stage's checklist must be
// all ticked exactly when the stage counts as done.
import { describe, expect, it } from "vitest";
import type { BankAccount, Cheque, StatementLine } from "@/framework/api";
import { chaptersDoneNow, type ChapterId } from "./chapters";
import { bankNextStep, type Explored } from "./nextStep";
import { reachedChapter, stageTasks, stationOpen } from "./stages";

interface World {
  account: Partial<BankAccount> | null;
  statement: Partial<StatementLine>[];
  cheques: Partial<Cheque>[];
  explored: Set<Explored>;
  deposits: number;
  loans: number;
}

function look(w: World) {
  const account = w.account as BankAccount | null;
  const statement = w.statement as StatementLine[];
  const cheques = w.cheques as Cheque[];
  const done = new Set<ChapterId>(
    chaptersDoneNow({
      account,
      statement,
      cheques,
      explored: w.explored,
      deposits: w.deposits,
      loans: w.loans,
    }),
  );
  const guide = bankNextStep({
    hasAccount: account !== null,
    deposited: statement.some((l) => l.kind === "deposit"),
    hasCard: Boolean(account?.cardIssuedAt),
    scamToReport: account?.scam === "flagged",
    heldCheque: cheques.some((c) => c.direction === "in" && c.status === "held"),
    chequeClearing:
      cheques.some((c) => c.direction === "in" && c.status === "clearing") &&
      !cheques.some((c) => c.direction === "in" && c.status === "cleared"),
    printed: w.explored.has("printer"),
    hasDeposits: w.deposits > 0,
    hasLoans: w.loans > 0,
    movedMoney: Boolean(account?.salaryToAccount) || statement.some((l) => l.kind === "transfer"),
    scamComing: Boolean(account?.cardIssuedAt) && !account?.scam,
    reviewReady: [2, 3, 4, 5, 6, 7, 8].every((c) => done.has(c as ChapterId)),
    explored: w.explored,
  });
  const tasks = (c: ChapterId) =>
    stageTasks(c, {
      account,
      statement,
      cheques,
      explored: w.explored,
      deposits: w.deposits,
      loans: w.loans,
      touring: false,
      reviewPassed: false,
    });
  return { done, guide, tasks };
}

/** Play a list of steps, checking the bank after each one. */
function play(steps: [string, (w: World) => void][]) {
  const w: World = {
    account: null,
    statement: [],
    cheques: [],
    explored: new Set(),
    deposits: 0,
    loans: 0,
  };
  const trail: string[] = [];
  for (const [what, act] of steps) {
    act(w);
    const { done, guide, tasks } = look(w);
    const at = reachedChapter(done);
    if (guide) {
      expect(stationOpen(guide.station, done), `after "${what}": ${guide.station} is closed`).toBe(
        true,
      );
    }
    for (let c = 1; c <= 9; c++) {
      const id = c as ChapterId;
      expect(
        tasks(id).every((t) => t.done),
        `after "${what}": chapter ${c} checklist vs done`,
      ).toBe(done.has(id));
    }
    trail.push(`${what} → ch${at} · ${guide?.station ?? "-"} (card says ${guide?.chapter ?? "-"})`);
  }
  return trail;
}

const open = (w: World) => (w.account = { cardIssuedAt: undefined });

describe("the whole bank, in order", () => {
  it("never sends you to a closed place, from Rosa to Mr Hale", () => {
    const trail = play([
      ["walk in", () => {}],
      ["finish Rosa's tour", (w) => w.explored.add("tour")],
      ["open the account, close before the PIN", open],
      ["collect the card", (w) => (w.account!.cardIssuedAt = "2026-12-22")],
      ["pay cash in at window 1", (w) => w.statement.push({ kind: "deposit" })],
      ["print the passbook", (w) => w.explored.add("printer")],
      [
        "take cash out at the ATM",
        (w) => {
          w.explored.add("atmcash");
          w.statement.push({ kind: "withdrawal", channel: "atm" });
        },
      ],
      ["Marcus hands over a cheque", (w) => w.cheques.push({ direction: "in", status: "held" })],
      ["pay it in at the drop box", (w) => (w.cheques[0].status = "clearing")],
      ["spot the bad cheques", (w) => w.explored.add("spot")],
      ["the cheque clears", (w) => (w.cheques[0].status = "cleared")],
      ["send a transfer", (w) => w.statement.push({ kind: "transfer" })],
      ["try Farah's calculator", (w) => w.explored.add("grow")],
      ["see the credit score", (w) => w.explored.add("credit")],
      ["see a loan's cost", (w) => w.explored.add("loancost")],
      ["report the scam text", (w) => (w.account!.scam = "reported")],
    ]);
    // The card follows the stage you're on, start to finish.
    expect(trail).toMatchInlineSnapshot(`
      [
        "walk in → ch1 · st_welcome (card says 1)",
        "finish Rosa's tour → ch2 · st_accounts (card says 2)",
        "open the account, close before the PIN → ch2 · st_accounts (card says 2)",
        "collect the card → ch3 · st_token (card says 3)",
        "pay cash in at window 1 → ch3 · st_printer (card says 3)",
        "print the passbook → ch4 · st_atm (card says 4)",
        "take cash out at the ATM → ch5 · st_window2 (card says 5)",
        "Marcus hands over a cheque → ch5 · st_dropbox (card says 5)",
        "pay it in at the drop box → ch5 · st_window2 (card says 5)",
        "spot the bad cheques → ch5 · st_waiting (card says 5)",
        "the cheque clears → ch6 · st_accounts (card says 6)",
        "send a transfer → ch7 · st_savings (card says 7)",
        "try Farah's calculator → ch8 · st_loans (card says 8)",
        "see the credit score → ch8 · st_loans (card says 8)",
        "see a loan's cost → ch9 · st_guard (card says 9)",
        "report the scam text → ch10 · st_manager (card says 10)",
      ]
    `);
  });

  it("copes with the scam text arriving early, and with choosing to report it", () => {
    play([
      ["finish the tour", (w) => w.explored.add("tour")],
      ["open the account with a card", (w) => (w.account = { cardIssuedAt: "2026-12-22" })],
      ["the text arrives, you choose to report it", (w) => (w.account!.scam = "flagged")],
      ["show Daniel", (w) => (w.account!.scam = "reported")],
      ["pay cash in", (w) => w.statement.push({ kind: "deposit" })],
    ]);
  });
});
