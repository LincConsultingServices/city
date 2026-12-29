import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";

const api = vi.hoisted(() => ({
  aiConsequence: vi.fn().mockRejectedValue(new Error("offline")),
  journeyFollowup: vi.fn().mockRejectedValue(new Error("offline")),
}));
vi.mock("@/framework/api", () => ({ api }));

import { Decision } from "./Decision";
import {
  CANDIDATE_COUNT,
  FOLLOW_S,
  answersTo,
  candidatePerson,
  candidatePosts,
  resetInterview,
  speakingNow,
  whoSaid,
} from "./candidates";
import { stageById } from "./journey";
import { freshJourney, loadJourney, saveJourneyNow } from "./journeySession";
import { transcriptFor } from "./history";
import { resetJourney, useJourneyStore } from "./journeyStore";
import { NO_GATES_OPEN, STATIONS, makeRoomGrid } from "./room";

const stage = stageById("cafe.succession")!;
const scenes = stage.scenes!;

beforeEach(() => {
  localStorage.clear();
  resetJourney();
  resetInterview();
  vi.clearAllMocks();
  window.matchMedia = ((q: string) => ({ matches: q.includes("reduce") })) as never;
});

describe("the interview you give", () => {
  it("has each candidate give one of the three answers, and every answer given once", () => {
    for (const scene of scenes) {
      const said = answersTo(stage, scene);
      expect(new Set(said.map((a) => a.candidate.key)).size).toBe(3);
      expect(new Set(said.map((a) => a.letter))).toEqual(new Set(Object.keys(scene.choices!)));
      for (const a of said) {
        expect(a.text).toBe(scene.choices![a.letter]);
        expect(whoSaid(stage, scene.unitId, a.letter)).toBe(a.candidate);
      }
    }
  });

  it("asks, hears all three, and only then lets you choose — then asks who gets it", () => {
    useJourneyStore.setState({ stageId: stage.id, index: 0, decided: [] });
    render(<Decision />);
    for (const [i, scene] of scenes.entries()) {
      const said = answersTo(stage, scene);
      // Asking: the question is yours, and nobody's answer is on offer yet.
      expect(screen.queryByText(new RegExp(said[0].text.slice(0, 30)))).toBeNull();
      expect(screen.getAllByRole("button")).toHaveLength(1);
      fireEvent.click(screen.getByRole("button", { name: /Ask all three/ }));
      for (const [n, a] of said.entries()) {
        expect(screen.getByRole("dialog", { name: `${a.candidate.name} is answering` }));
        expect(speakingNow(stage, scene)).toBe(a.candidate.key);
        expect(screen.getAllByRole("button")).toHaveLength(1);
        fireEvent.click(screen.getByRole("button", { name: n < 2 ? /^Next: / : /all three/ }));
      }
      expect(speakingNow(stage, scene)).toBeNull();
      fireEvent.click(screen.getByRole("button", { name: new RegExp(said[1].candidate.name) }));
      expect(useJourneyStore.getState().decided[i]).toEqual({
        unitId: scene.unitId,
        choice: said[1].letter,
      });
      expect(screen.getAllByText(said[1].candidate.name)[0]).toBeInTheDocument();
      fireEvent.click(
        screen.getByRole("button", { name: i ? "Decide who gets it" : "Ask the next question" }),
      );
    }
    expect(screen.getByText(/You can only hand it to one/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /The Influencer/ }));
    expect(useJourneyStore.getState().decided[2]).toEqual({
      unitId: "cafe.succession.pick",
      choice: "a",
    });
    expect(useJourneyStore.getState().index).toBe(3);
    // Their words are never handed to the writer as something you did.
    expect(api.aiConsequence).not.toHaveBeenCalled();
    expect(api.journeyFollowup).not.toHaveBeenCalled();
  });

  it("remembers it as whose answer you backed, and who you chose", () => {
    const kept = transcriptFor(
      stage,
      [],
      [
        { unitId: scenes[0].unitId, choice: "c" },
        { unitId: stage.pickUnitId!, choice: "b" },
      ],
    );
    expect(kept[0].answer).toMatch(/^You backed The Eighteen-Year-Old: “I'd automate/);
    expect(kept[1]).toEqual({ unitId: stage.pickUnitId, answer: "Your Branch Manager" });
  });
});

describe("a save from when the pick came first", () => {
  const load = (index: number, decided: { unitId: string; choice: string }[]) => {
    saveJourneyNow({ ...freshJourney(), stageId: stage.id, role: "ceo", index, decided });
    const j = loadJourney()!;
    return { index: j.index, decided: j.decided.map((d) => d.unitId) };
  };
  const pick = { unitId: "cafe.succession.pick", choice: "a" };
  const q1 = { unitId: "cafe.succession.q1", choice: "a" };
  const q2 = { unitId: "cafe.succession.q2", choice: "b" };
  const before = { unitId: "cafe.l3.s1", choice: "a.a" };

  it("skips no question and asks for the pick again, after them", () => {
    expect(load(0, [before])).toEqual({ index: 0, decided: [before.unitId] });
    expect(load(1, [before, pick])).toEqual({ index: 0, decided: [before.unitId] });
    expect(load(2, [pick, q1])).toEqual({ index: 1, decided: [q1.unitId] });
  });

  it("leaves a finished one finished, and a new one where it was", () => {
    expect(load(3, [pick, q1, q2]).index).toBe(3);
    expect(load(1, [q1]).index).toBe(1);
    expect(load(2, [q1, q2]).index).toBe(2);
  });
});

describe("where they stand", () => {
  it("brings all three to floor by the table, one by one, clear of you and each other", () => {
    const grid = makeRoomGrid(NO_GATES_OPEN);
    expect(candidatePosts(0, null)).toHaveLength(1);
    const all = candidatePosts(FOLLOW_S * 10, "b");
    expect(all).toHaveLength(CANDIDATE_COUNT);
    const you = STATIONS.find((s) => s.id === stage.station)!.cell;
    const cells = [you, ...all.map((p) => p.at)].map((c) => `${c.x},${c.y}`);
    expect(new Set(cells).size).toBe(4);
    for (const p of all) {
      expect(grid.isWalkable(p.at.x, p.at.y)).toBe(true);
      expect(candidatePerson(p.who)).not.toBeNull();
    }
    expect(all.filter((p) => p.talking)).toHaveLength(1);
  });
});
