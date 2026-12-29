import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QA } from "./QA";
import { Gate } from "./Gate";
import { Report } from "./Report";
import { Decision } from "./Decision";
import { stageById } from "./journey";
import { useInterview, whoSaid } from "./candidates";
import { useJourneyStore, resetJourney, type StageOutcome } from "./journeyStore";

vi.mock("@/framework/api", () => ({
  api: {
    aiConsequence: vi.fn().mockRejectedValue(new Error("offline")),
    journeyStage: vi.fn().mockRejectedValue(new Error("offline")),
    submit: vi.fn().mockRejectedValue(new Error("offline")),
  },
}));

/**
 * The rule this file exists for, from ADR-005 §11 as amended by ADR-007 §12:
 * feedback is permitted where there are no options to pattern-match against, and
 * forbidden everywhere else. These are the three surfaces where it would be
 * easiest to break — a gate is literally reporting a score, and a report is the
 * one screen allowed the vocabulary at all.
 *
 * The check is against rendered DOM rather than source, because that is what a
 * player can screenshot.
 */
const FORBIDDEN =
  /\b(developing|advanced|proficiency|tier|passed|failed|incorrect|well done)\b|\b\d\s*\/\s*3\b/i;

beforeEach(() => {
  localStorage.clear();
  resetJourney();
});

describe("the typed question", () => {
  it("asks, and says how much of the sitting is left", () => {
    useJourneyStore.setState({ stageId: "cafe.interview", index: 0 });
    render(<QA />);
    expect(screen.getByText(/Tell me about yourself/)).toBeInTheDocument();
    // The ordinal is pacing information a player legitimately needs. It says
    // nothing about how they are doing.
    expect(screen.getByText(/1 of 5/)).toBeInTheDocument();
  });

  it("will not send an empty answer", async () => {
    useJourneyStore.setState({ stageId: "cafe.interview", index: 0 });
    render(<QA />);
    const send = screen.getByRole("button");
    expect(send).toBeDisabled();

    await userEvent.type(screen.getByRole("textbox"), "Two years on counters.");
    expect(send).toBeEnabled();
    await userEvent.click(send);

    const { answers, index } = useJourneyStore.getState();
    expect(answers[0]?.text).toBe("Two years on counters.");
    expect(index).toBe(1);
  });

  it("starts each question with an empty box", async () => {
    useJourneyStore.setState({ stageId: "cafe.interview", index: 0 });
    const { unmount } = render(<QA />);
    await userEvent.type(screen.getByRole("textbox"), "first answer");
    await userEvent.click(screen.getByRole("button"));
    unmount();

    render(<QA />);
    // Inheriting the previous answer's text would have people editing the last
    // one instead of answering this one.
    expect(screen.getByRole("textbox")).toHaveValue("");
  });

  it("leaks nothing", () => {
    useJourneyStore.setState({ stageId: "cafe.review1", index: 0 });
    const { container } = render(<QA />);
    expect(FORBIDDEN.test(container.textContent ?? "")).toBe(false);
  });
});

describe("the gate", () => {
  it("offers all three roads, with leaving as one of them", () => {
    useJourneyStore.setState({ stageId: "cafe.gate1" });
    render(<Gate />);
    expect(screen.getByText(/Take it/)).toBeInTheDocument();
    expect(screen.getByText("Go again")).toBeInTheDocument();
    expect(screen.getByText("Leave the café")).toBeInTheDocument();
  });

  it("says something honest when nothing graded the sitting", () => {
    useJourneyStore.setState({ stageId: "cafe.gate1", outcome: null });
    render(<Gate />);
    // Better than silence, and better than inventing a verdict.
    expect(screen.getByText(/couldn't be scored this time/)).toBeInTheDocument();
  });

  it("says the same honest thing when a verdict came back with nothing in it", () => {
    // The bug this locks down: an outcome object that arrived (the network
    // call succeeded) but whose band and feedback are both empty reads, on a
    // truthy check alone, as "there is a verdict to show" — and shows neither
    // the honest line nor anything else, a blank gap under the stage title
    // where a player came here to read something.
    useJourneyStore.setState({
      stageId: "cafe.gate1",
      outcome: {
        stageId: "cafe.interview",
        attemptNo: 1,
        bestAttemptNo: 1,
        rawScore: 0,
        questionScores: [],
        band: "",
        feedback: "",
        revenue: 0,
        revenueDelta: 0,
        coinsBanked: 0,
      },
    });
    render(<Gate />);
    expect(screen.getByText(/couldn't be scored this time/)).toBeInTheDocument();
  });

  it("shows the band and the feedback when there is some", () => {
    useJourneyStore.setState({
      stageId: "cafe.gate1",
      outcome: {
        stageId: "cafe.interview",
        attemptNo: 1,
        bestAttemptNo: 1,
        rawScore: 22,
        questionScores: [{ unitId: "cafe.interview.q1", score: 5 }],
        band: "Great job!",
        feedback: "You gave a real example, and you owned the part that was yours.",
        revenue: 0,
        revenueDelta: 0,
        coinsBanked: 0,
      },
    });
    const { container } = render(<Gate />);
    expect(screen.getByText("Great job!")).toBeInTheDocument();
    expect(screen.getByText(/a real example/)).toBeInTheDocument();
    // And the raw score is NOT rendered as a total. Five numbers beside five
    // questions is a grade sheet, which is what asking in a room is meant not
    // to be.
    expect(container.textContent).not.toMatch(/\b22\b/);
    expect(FORBIDDEN.test(container.textContent ?? "")).toBe(false);
  });

  it("takes the road that was clicked", async () => {
    useJourneyStore.setState({ stageId: "cafe.gate2", role: "employee" });
    render(<Gate />);
    await userEvent.click(screen.getByText("Leave the café"));
    const s = useJourneyStore.getState();
    expect(s.stageId).toBe("cafe.exit");
    // Leaving is not a promotion and not a failure.
    expect(s.role).toBe("employee");
  });
});

describe("the report", () => {
  it("reports where you got to, and does not overclaim", () => {
    useJourneyStore.setState({
      stageId: "cafe.exit",
      role: "branch_manager",
      decided: [
        { unitId: "cafe.l1.s1", choice: "a" },
        { unitId: "cafe.l2.s1", choice: "c" },
      ],
      qaDone: ["cafe.interview.q1"],
    });
    render(<Report onClose={() => {}} />);
    expect(screen.getByText(/left as a Branch Manager/)).toBeInTheDocument();
    // The competency read-out is no longer a gap to apologise for — it is a
    // door. What is on this screen is the year; the assessment is behind it.
    expect(screen.getByRole("button", { name: /See your full assessment/i })).toBeInTheDocument();
  });

  it("says plainly when the business went backwards", () => {
    useJourneyStore.setState({
      stageId: "cafe.exit",
      role: "ceo",
      outcome: {
        stageId: "cafe.exit",
        attemptNo: 0,
        bestAttemptNo: 0,
        rawScore: 0,
        questionScores: [],
        band: "",
        feedback: "",
        revenue: -1800,
        revenueDelta: 0,
        coinsBanked: 0,
        books: {
          months: 0,
          in: 0,
          out: 0,
          left: 0,
          yearMonths: 12,
          yearIn: 90000,
          yearOut: 96000,
          yearLeft: -6000,
          startLeft: 1000,
          nowLeft: -1150,
          byMonth: Array.from({ length: 12 }, () => -500),
        },
      },
    });
    render(<Report onClose={() => {}} />);
    expect(screen.getByText(/losing \$1,150 a month/)).toBeInTheDocument();
    expect(screen.getByText("−$6,000")).toBeInTheDocument();
  });

  it("tells a player what never reached the server", () => {
    useJourneyStore.setState({
      stageId: "cafe.exit",
      unsent: [{ stageId: "cafe.review1", units: [], answers: [] }],
    });
    render(<Report onClose={() => {}} />);
    expect(screen.getByText(/One sitting/)).toBeInTheDocument();
  });

  it("leaks no tier vocabulary either, for now", () => {
    // The report is the ONE screen ADR-005 §13 allows the words on — but it
    // cannot use them until there is an endpoint handing a learner their own
    // results back. Until then it must not imply them, and this fails loudly
    // the day someone adds the words without the data behind them.
    useJourneyStore.setState({ stageId: "cafe.exit", role: "ceo", revenue: 100 });
    const { container } = render(<Report onClose={() => {}} />);
    expect(FORBIDDEN.test(container.textContent ?? "")).toBe(false);
  });
});

describe("the decision", () => {
  it("moves on when the consequence is read", async () => {
    // The bug an end-to-end run found: clearing the sheet without advancing
    // re-opened the scene that had just been decided, so a level never ended and
    // the same decision came round forever. Reading what happened and moving on
    // are one act.
    useJourneyStore.setState({ stageId: "cafe.l1", index: 0, decided: [], answers: [] });
    render(<Decision />);

    const before = useJourneyStore.getState().index;
    // Answered by choosing again (ADR-009): the blueprint's three options are
    // on screen, and taking one is what produces the consequence to read.
    const options = screen.getAllByRole("button");
    await userEvent.click(options[0]);
    expect(useJourneyStore.getState().decided).toHaveLength(1);

    await userEvent.click(await screen.findByRole("button", { name: "Back to the room" }));
    expect(useJourneyStore.getState().index).toBe(before + 1);
    expect(useJourneyStore.getState().consequence).toBeNull();
  });

  it("shuffles the trio so the weak option is not always first", () => {
    // Authored trios are written weakest-first because that is the readable
    // order to review in. Shipping that order would make "pick the first one"
    // learnable in two beats.
    // The succession scenes, because L1 and L2 are answered in the player's own
    // words now and ship no trio at all. Each trio is the three candidates'
    // answers, shown side by side once all three have been heard.
    //
    // Asserted across every remaining lettered scene rather than on one of them:
    // the shuffle is seeded per unit, so any single scene can legitimately come
    // out in authored order, and pinning one seed tests the seed and not the
    // rule. What must not happen is the authored order shipping everywhere.
    const lettered = (stageById("cafe.succession")!.scenes ?? []).filter((s) => !s.open);
    expect(lettered.length).toBeGreaterThan(0);

    let anyShuffled = false;
    for (const [i] of lettered.entries()) {
      useJourneyStore.setState({ stageId: "cafe.succession", index: i });
      useInterview.setState({ unitId: lettered[i].unitId, step: 4 });
      const { container, unmount } = render(<Decision />);
      const shown = Array.from(container.querySelectorAll("li button")).map((b) => b.textContent);
      const authored = Object.entries(lettered[i].choices ?? {}).map(
        ([letter, text]) =>
          `${whoSaid(stageById("cafe.succession")!, lettered[i].unitId, letter)!.name}“${text}”`,
      );
      // Integrity first: the same three things, however they are ordered.
      expect(new Set(shown), lettered[i].unitId).toEqual(new Set(authored));
      if (shown.join("|") !== authored.join("|")) anyShuffled = true;
      unmount();
    }
    expect(anyShuffled, "every lettered scene shipped in authored order").toBe(true);
  });
});

describe("the salary at the door", () => {
  const exitWith = (salary: NonNullable<StageOutcome["salary"]>) =>
    useJourneyStore.setState({
      stageId: "cafe.exit",
      role: "ceo",
      outcome: {
        stageId: "cafe.exit",
        attemptNo: 0,
        bestAttemptNo: 0,
        rawScore: 0,
        questionScores: [],
        band: "",
        feedback: "",
        revenue: 0,
        revenueDelta: 0,
        coinsBanked: salary.credited ? salary.total : 0,
        salary,
      },
    });

  const lines: NonNullable<StageOutcome["salary"]>["lines"] = [
    {
      unitId: "cafe.l1.s1",
      stageId: "cafe.l1",
      base: 100,
      note: "You found out she'd want it on every visit.",
      percent: 120,
      amount: 120,
    },
    {
      unitId: "cafe.l1.s2",
      stageId: "cafe.l1",
      base: 100,
      note: "The right drink went out quickly.",
      percent: 80,
      amount: 80,
    },
    {
      unitId: "cafe.succession.pick",
      stageId: "cafe.succession",
      base: 500,
      note: "",
      percent: 100,
      amount: 500,
    },
  ];

  it("shows the total, that it was paid, and what each decision added", () => {
    exitWith({ total: 700, lines, handedOver: true, credited: true, paid: 700, balance: 800 });
    render(<Report onClose={() => {}} />);
    expect(screen.getByText("$700")).toBeInTheDocument();
    expect(screen.getByText(/paid at every review/)).toBeInTheDocument();
    expect(screen.getByText("The oat milk request")).toBeInTheDocument();
    expect(screen.getByText("Choosing who gets it")).toBeInTheDocument();
    expect(screen.getByText("120% of $100")).toBeInTheDocument();
    expect(screen.getByText("80% of $100")).toBeInTheDocument();
    expect(screen.getByText("100% of $500")).toBeInTheDocument();
    expect(screen.getByText("The right drink went out quickly.")).toBeInTheDocument();
    expect(document.body.textContent).not.toMatch(/best choice|worst choice|normal choice/i);
  });

  it("keeps what was earned when you leave early, with no bonus", () => {
    exitWith({
      total: 200,
      lines: lines.slice(0, 2),
      handedOver: false,
      credited: true,
      paid: 200,
      balance: 300,
    });
    render(<Report onClose={() => {}} />);
    expect(screen.getByText(/paid at every review/)).toBeInTheDocument();
    expect(screen.queryByText(/bonus/)).toBeNull();
  });

  it("says how much was new when an earlier career was paid for some of it", () => {
    exitWith({ total: 700, lines, handedOver: true, credited: true, paid: 500, balance: 800 });
    render(<Report onClose={() => {}} />);
    expect(screen.getByText(/\$500 of this was paid in this career/)).toBeInTheDocument();
  });

  it("says when an earlier career was already paid", () => {
    exitWith({ total: 700, lines, handedOver: true, credited: false, paid: 0, balance: 800 });
    render(<Report onClose={() => {}} />);
    expect(screen.getByText(/in an earlier career, so not again/)).toBeInTheDocument();
  });
});
