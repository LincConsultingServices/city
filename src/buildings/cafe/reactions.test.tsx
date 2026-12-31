import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen } from "@testing-library/react";

vi.mock("@/framework/api", async (orig) => ({
  ...(await orig<typeof import("@/framework/api")>()),
  api: new Proxy({}, { get: () => vi.fn().mockRejectedValue(new Error("offline")) }),
}));

import { Portrait } from "@/ui/Portrait";
import { CAFE_CAST } from "@/ui/characters";
import { Decision } from "./Decision";
import { speakerOf } from "./counterShift";
import { followupFor } from "./followups";
import { STAGES } from "./journey";
import {
  choose,
  chooseTreeBeat,
  pickSuccessor,
  resetJourney,
  stageIsDone,
  THINK_MS,
  useJourneyStore,
} from "./journeyStore";
import {
  HANDOVER,
  MOODS,
  moodOf,
  reactionToScene,
  reactionToThird,
  reactionToTree,
  withMood,
  type Reaction,
} from "./reactions";
import { treeFor } from "./trees";

const LETTERS = ["a", "b", "c"];

/** Every reaction there is to a choice that has one written, with where it came from. */
function all(): [string, Reaction | null][] {
  const out: [string, Reaction | null][] = [];
  for (const st of STAGES) {
    for (const sc of st.scenes ?? [])
      for (const l of LETTERS) out.push([`${sc.unitId}.${l}`, reactionToScene(sc.unitId, l)]);
    for (const t of st.trees ?? []) {
      for (const s of LETTERS) {
        out.push([`${t.activityId}.${s}`, reactionToTree(t.activityId, s)]);
        for (const f of LETTERS)
          out.push([`${t.activityId}.${s}.${f}`, reactionToTree(t.activityId, `${s}.${f}`)]);
      }
      for (const o of followupFor(t.activityId)?.options ?? [])
        out.push([o.id, reactionToThird(o.id)]);
    }
  }
  return out;
}

describe("how each choice is taken", () => {
  it("has a face for every option in the café, from somebody who is there", () => {
    const every = all();
    expect(every.length).toBe(8 * 3 + 2 * 3 + 4 * (3 + 9 + 3));
    for (const [id, r] of every) {
      expect(r, id).not.toBeNull();
      expect(MOODS, id).toContain(r!.mood);
      if (r!.who) expect(speakerOf(r!.who), id).not.toBeNull();
      if (!id.startsWith("cafe.succession")) expect(r!.says, id).toBeTruthy();
    }
  });

  it("is short, and never says how the choice was marked", () => {
    const said = [
      ...all().map(([, r]) => r!.says ?? ""),
      ...Object.values(HANDOVER).flatMap((h) => [h.chosen.says, h.line, h.passedOver.says ?? ""]),
    ];
    for (const s of said) {
      expect(s.split(/\s+/).length, s).toBeLessThanOrEqual(18);
      expect(s).not.toMatch(
        /\b(developing|strong|advanced|correct|mistake|best|worst|score)\b|unfortunately|well done/i,
      );
    }
  });

  it("is not all one face at any scene", () => {
    for (const st of STAGES)
      for (const sc of st.scenes ?? [])
        expect(
          new Set(LETTERS.map((l) => reactionToScene(sc.unitId, l)!.mood)).size,
          sc.unitId,
        ).toBeGreaterThan(1);
  });

  it("falls back to a calm face for one the server made up", () => {
    expect(moodOf("smug")).toBe("calm");
    expect(moodOf(undefined)).toBe("calm");
    expect(moodOf("let_down")).toBe("let_down");
  });
});

describe("the faces", () => {
  it("are all different, on a man and on a woman", () => {
    for (const gender of ["male", "female"] as const) {
      const drawn = MOODS.map((m) => {
        const { container } = render(
          <Portrait look={withMood({ ...CAFE_CAST.priya.look, gender }, m)} />,
        );
        return container.innerHTML.replace(/«?:?r[0-9a-z]+:?»?/g, "");
      });
      expect(new Set(drawn).size).toBe(MOODS.length);
    }
  });
});

describe("on screen", () => {
  beforeEach(() => {
    localStorage.clear();
    resetJourney();
    vi.useFakeTimers();
  });
  afterEach(() => vi.useRealTimers());
  /** Sit out the moment they take over your answer. */
  const thinkItOver = () => act(() => void vi.advanceTimersByTime(THINK_MS + 50));

  // The same for every kind of answer, so that the ones the server writes a
  // reply to cannot be told from the ones already written.
  it("has them think about every answer before they react to it", () => {
    useJourneyStore.setState({ stageId: "cafe.l1", index: 2, role: "employee" });
    void choose("b");
    const { unmount } = render(<Decision />);
    expect(screen.getByText("The customer is thinking about it…")).toBeInTheDocument();
    expect(screen.queryByText("What happened next")).toBeNull();
    thinkItOver();
    expect(screen.getByText("What happened next")).toBeInTheDocument();
    unmount();

    resetJourney();
    useJourneyStore.setState({ stageId: "cafe.l3", index: 3, role: "ceo" });
    chooseTreeBeat("seed", "a");
    render(<Decision />);
    expect(screen.getByText("Marcus is thinking about it…")).toBeInTheDocument();
  });

  it("keeps the customer there with how they feel, and tells what came of it apart", () => {
    useJourneyStore.setState({ stageId: "cafe.l1", index: 2, role: "employee" });
    void choose("b");
    render(<Decision />);
    thinkItOver();
    expect(screen.getByText(/The customer looks let down/)).toBeInTheDocument();
    expect(screen.getByText("“Okay. I understand. Goodnight.”")).toBeInTheDocument();
    expect(screen.getByText("What happened next")).toBeInTheDocument();
  });

  it("has Tomas answer for the argument, which nobody walks up to you with", () => {
    useJourneyStore.setState({ stageId: "cafe.l2", index: 1, role: "branch_manager" });
    void choose("a");
    render(<Decision />);
    thinkItOver();
    expect(screen.getByText(/Tomas looks upset/)).toBeInTheDocument();
  });

  it("shows no face while there is still something to choose", () => {
    useJourneyStore.setState({ stageId: "cafe.l1", index: 0, role: "employee" });
    render(<Decision />);
    expect(screen.queryByText(/looks (pleased|calm|let down|delighted)/)).toBeNull();
    expect(screen.queryByText("Right now")).toBeNull();
  });

  it("puts the one with something to say in front of you, at each step of a business scene", () => {
    useJourneyStore.setState({ stageId: "cafe.l3", index: 3, role: "ceo" });
    expect(treeFor("C9-SCA-01")).not.toBeNull();
    chooseTreeBeat("seed", "a");
    const { unmount } = render(<Decision />);
    thinkItOver();
    expect(screen.getByText(/Marcus looks pleased/)).toBeInTheDocument();
    unmount();
    useJourneyStore.setState({ consequence: null });
    chooseTreeBeat("follow", "c");
    render(<Decision />);
    thinkItOver();
    expect(screen.getByText(/Priya looks unsure/)).toBeInTheDocument();
  });

  it("shows all three candidates taking it, with the choice already made", () => {
    useJourneyStore.setState({ stageId: "cafe.succession", index: 2, role: "ceo", decided: [] });
    pickSuccessor("c");
    expect(stageIsDone()).toBe(true);
    render(<Decision />);
    expect(screen.getByText(/The Eighteen-Year-Old looks delighted/)).toBeInTheDocument();
    expect(screen.getByText(/The Influencer looks calm/)).toBeInTheDocument();
    expect(screen.getByText(/Your Branch Manager looks upset/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Say goodbye" }));
    const s = useJourneyStore.getState();
    expect([s.consequence, s.handedTo, s.decided.length]).toEqual([null, null, 1]);
  });
});
