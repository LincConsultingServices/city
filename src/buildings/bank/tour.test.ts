// Rosa's tour is optional: skipped before it starts, ended part-way, or walked
// to the end, chapter 1 is behind you and Daniel's desk opens.
import { beforeEach, describe, expect, it } from "vitest";
import { checkDue, introDue, useBankProgress, type ChapterId } from "./chapters";
import { actHere, resetRoomState, useRoomStore } from "./roomStore";
import { stationOpen } from "./stages";
import { endTour, skipTour, startTour } from "./tour";

const progress = () => useBankProgress.getState();
const room = () => useRoomStore.getState();

beforeEach(() => {
  window.localStorage.clear();
  resetRoomState();
  useBankProgress.setState({
    chapters: new Set<ChapterId>(),
    checks: {},
    intros: new Set<ChapterId>([1]),
    tried: new Set(),
    seen: new Set(),
  });
});

describe("skipping Rosa's tour", () => {
  it("opens chapter 2, and only chapter 2", () => {
    expect(stationOpen("st_accounts", progress().chapters)).toBe(false);
    skipTour();
    expect([...progress().chapters]).toEqual([1]);
    expect(stationOpen("st_accounts", progress().chapters)).toBe(true);
    expect(stationOpen("st_window1", progress().chapters)).toBe(false);
    expect(introDue(progress(), 2)).toBe(2);
  });

  it("praises nobody for it, and holds the quick check until the next visit", () => {
    skipTour();
    expect(room().doneCard).toBeNull();
    expect(checkDue(progress(), room().checksLater)).toBeNull();
    resetRoomState();
    expect(checkDue(progress(), room().checksLater)).toBe(1);
  });

  it("closes the card it was chosen from, and says the tour is still there", () => {
    room().setPanel({ kind: "stage_intro", chapter: 1 });
    skipTour();
    expect(room().panel).toBeNull();
    expect(room().note.text).toMatch(/Daniel/);
    expect(room().note.text).toMatch(/tour later/);
  });
});

describe("ending the tour part-way", () => {
  it("counts as skipping the rest, the first time", () => {
    startTour();
    expect(room().tour).toEqual({ stop: 0, card: false });
    endTour(false);
    expect(room().tour).toBeNull();
    expect(room().rosaGoal).toBeNull();
    expect(progress().chapters.has(1)).toBe(true);
  });

  it("changes nothing on a later walk round", () => {
    skipTour();
    const before = progress();
    const said = room().note.seq;
    startTour();
    endTour(false);
    expect(progress()).toBe(before);
    expect(room().note.seq).toBe(said);
  });

  it("is what a closed desk tells you, while the tour is running", () => {
    startTour();
    room().setNearStation("st_accounts");
    expect(actHere()).toBe(false);
    expect(room().note.text).toMatch(/end the tour/);
  });
});

it("a tour walked to the end is left for the room to notice, so it gets its card", () => {
  startTour();
  endTour(true);
  expect(progress().tried?.has("tour")).toBe(true);
  expect(progress().chapters.has(1)).toBe(false);
  expect(room().checksLater).toBe(0);
});
