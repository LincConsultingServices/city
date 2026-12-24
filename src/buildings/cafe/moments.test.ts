import { describe, expect, it, beforeEach } from "vitest";
import { STAGES, stageById } from "./journey";
import { OPENING_WORLD } from "./world";
import { promotionFor, readingLines, recapFor, leftTrail, roomLines, signedMoney } from "./moments";
import { lookAt, readingFor } from "./lookSpots";
import { clearDraft, loadDraft, saveDraft } from "./drafts";
import { isSendKey } from "./answerKeys";
import { careerFacts } from "./careerCard";

/** The words no screen outside the report may use (journeyUi.test.tsx). */
const FORBIDDEN =
  /\b(developing|advanced|proficiency|tier|passed|failed|incorrect|well done|good job|great|bad|poor)\b/i;

describe("waiting while a stage settles", () => {
  it("is in the host's voice for the stages somebody runs, and the cup otherwise", () => {
    expect(readingLines(stageById("cafe.interview")!)?.[0]).toMatch(/read these back/);
    expect(readingLines(stageById("cafe.l1")!)?.[0]).toMatch(/cash up the till/);
    expect(readingLines(stageById("cafe.succession")!)).toBeNull();
    expect(readingLines(stageById("cafe.exit")!)).toBeNull();
  });

  it("never hints at how it went", () => {
    for (const s of STAGES) for (const l of readingLines(s) ?? []) expect(l).not.toMatch(FORBIDDEN);
  });
});

describe("promotions", () => {
  it("has a card for each move up, and none for the candidate", () => {
    expect(promotionFor("candidate")).toBeNull();
    for (const r of ["employee", "branch_manager", "ceo"] as const) {
      const p = promotionFor(r);
      expect(p?.role).toBe(r);
      expect(p?.title).toBeTruthy();
      expect(`${p?.blurb} ${p?.quote}`).not.toMatch(FORBIDDEN);
    }
  });
});

describe("the end of a month", () => {
  it("describes the room without judging it", () => {
    const lines = roomLines({ ...OPENING_WORLD, regulars: "thin", rival: "promo" });
    expect(lines).toContain("Fewer regulars are coming in than when you started.");
    expect(lines).toContain("The café across the street is running a promotion.");
    for (const l of lines) expect(l).not.toMatch(FORBIDDEN);
  });

  it("never says money is as tight as when you arrived next to a rise", () => {
    expect(roomLines(OPENING_WORLD)).toContain("Money is tight, the way it was when you arrived.");
    const up = roomLines(OPENING_WORLD, 1420);
    expect(up.join(" ")).not.toMatch(/when you arrived/);
    for (const l of up) expect(l).not.toMatch(FORBIDDEN);
  });

  it("signs the money and never rounds it into a word", () => {
    expect(signedMoney(1240)).toBe("+$1,240");
    expect(signedMoney(-300)).toBe("−$300");
    expect(signedMoney(0)).toBe("$0");
  });

  it("draws the line from the levels only, latest close of each, in play order", () => {
    const trail = leftTrail([
      { stageId: "cafe.interview", attemptNo: 1, left: 0, entries: [] },
      { stageId: "cafe.l2", attemptNo: 1, left: 900, entries: [] },
      { stageId: "cafe.l1", attemptNo: 1, left: 400, entries: [] },
      { stageId: "cafe.l1", attemptNo: 2, left: 500, entries: [] },
      // An offline close has no figure, and is left off rather than drawn as zero.
      { stageId: "cafe.l3", attemptNo: 1, entries: [] },
    ]);
    expect(trail.map((p) => [p.stageId, p.left])).toEqual([
      ["cafe.l1", 500],
      ["cafe.l2", 900],
    ]);
  });
});

describe("coming back", () => {
  it("says nothing on a first visit", () => {
    expect(
      recapFor({ stageId: "cafe.interview", index: 0, role: "candidate", history: [] }),
    ).toBeNull();
  });

  it("picks up partway through a stage", () => {
    const r = recapFor({ stageId: "cafe.interview", index: 3, role: "candidate", history: [] });
    expect(r?.last).toBe("You were partway through The Interview — 3 of 5 done.");
    expect(r?.next).toMatch(/where you left off/);
  });

  it("names the last finished stage and who is waiting", () => {
    const r = recapFor({
      stageId: "cafe.review1",
      index: 0,
      role: "employee",
      history: [{ stageId: "cafe.l1", attemptNo: 1, entries: [] }],
    });
    expect(r?.posting).toBe("Employee");
    expect(r?.last).toBe("You finished The Counter.");
    expect(r?.next).toBe("Your First Review: Owen is waiting for you at the table.");
  });

  it("sends you where the room does: the host's word first, or the table", () => {
    const at = (stageId: string, index: number, extra = {}) =>
      recapFor({ stageId, index, role: "ceo", history: [], ...extra })?.next;
    // Tomas is behind the counter, not at the table the stage is worked from.
    expect(at("cafe.l3", 0)).toBe("Running It: Tomas wants a word before you start.");
    expect(at("cafe.l3", 2)).toMatch(/where you left off\. Tomas wants a word before you start\.$/);
    // Coming back from the truck carries straight on, with nobody to see first.
    expect(at("cafe.l3", 2, { truck: { done: [] } })).toMatch(/where you left off\.$/);
    expect(at("cafe.succession", 0)).toBe("Who Gets It: Go to the table when you're ready.");
  });

  it("counts choosing the successor as part of the chapter", () => {
    const r = recapFor({ stageId: "cafe.succession", index: 2, role: "ceo", history: [] });
    expect(r?.last).toMatch(/2 of 3 done/);
  });

  it("tells somebody at a gate that there is news", () => {
    const r = recapFor({
      stageId: "cafe.gate1",
      index: 0,
      role: "candidate",
      history: [{ stageId: "cafe.interview", attemptNo: 1, entries: [] }],
    });
    expect(r?.next).toMatch(/Owen has news/);
  });
});

describe("things to read", () => {
  it("is the menu in front of the till and the noticeboard by the door", () => {
    expect(lookAt({ x: 2, y: 3 })?.id).toBe("menu");
    expect(lookAt({ x: 1, y: 4 })?.id).toBe("noticeboard");
    expect(lookAt({ x: 8, y: 6 })).toBeNull();
  });

  it("follows the board as the career rewrites it", () => {
    expect(readingFor("menu", OPENING_WORLD).lines.some((l) => /Oat/.test(l.text))).toBe(false);
    const oat = readingFor("menu", { ...OPENING_WORLD, chalkboard: "oat" });
    expect(oat.lines.some((l) => l.text === "Oat milk")).toBe(true);
    const board = readingFor("noticeboard", { ...OPENING_WORLD, board: "direct_card" });
    expect(board.lines.some((l) => /Order direct/.test(l.text))).toBe(true);
  });
});

describe("drafts", () => {
  beforeEach(() => localStorage.clear());

  it("keeps unsent text until it is sent", () => {
    saveDraft("run:q1", "Half an answer");
    expect(loadDraft("run:q1")).toBe("Half an answer");
    clearDraft("run:q1");
    expect(loadDraft("run:q1")).toBe("");
  });

  it("drops an emptied box, and drafts nobody came back to", () => {
    saveDraft("a", "text");
    saveDraft("a", "   ");
    expect(loadDraft("a")).toBe("");
    saveDraft("old", "stale", 0);
    saveDraft("new", "fresh", 31 * 24 * 60 * 60 * 1000);
    expect(loadDraft("old")).toBe("");
    expect(loadDraft("new")).toBe("fresh");
  });

  it("sends on Ctrl or ⌘ with Enter, and never on Enter alone", () => {
    expect(isSendKey({ key: "Enter", ctrlKey: false, metaKey: false })).toBe(false);
    expect(isSendKey({ key: "Enter", ctrlKey: true, metaKey: false })).toBe(true);
    expect(isSendKey({ key: "Enter", ctrlKey: false, metaKey: true })).toBe(true);
    expect(isSendKey({ key: "a", ctrlKey: true, metaKey: false })).toBe(false);
  });
});

describe("the career card", () => {
  it("marks the postings held and carries no grade", () => {
    const f = careerFacts({
      name: "  Sam ",
      role: "branch_manager",
      decisions: 9,
      answers: 8,
      left: -150,
      salary: null,
      when: new Date(2026, 11, 16),
    });
    expect(f.name).toBe("Sam");
    expect(f.ladder.map((r) => r.reached)).toEqual([true, true, true, false]);
    expect(f.business).toBe("−$150");
    expect(f.salary).toBeNull();
    expect(f.date).toBe("16 December 2026");
    expect(JSON.stringify(f)).not.toMatch(FORBIDDEN);
  });
});
