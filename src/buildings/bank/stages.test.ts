import { describe, expect, it } from "vitest";
import type { BankAccount } from "@/framework/api";
import { CHAPTERS, chaptersDoneNow, type ChapterId } from "./chapters";
import { STATIONS, stationById } from "./room";
import {
  closedLine,
  reachedChapter,
  stageTasks,
  stationOpen,
  STATION_OPENS,
  type TaskInput,
} from "./stages";
import { TOUR } from "./tour";
import type { Explored } from "./nextStep";

const done = (...c: ChapterId[]) => new Set<ChapterId>(c);
const input = (more: Partial<TaskInput> = {}): TaskInput => ({
  account: null,
  statement: [],
  cheques: [],
  explored: new Set<Explored>(),
  deposits: 0,
  loans: 0,
  touring: false,
  reviewPassed: false,
  ...more,
});

describe("the bank's stages", () => {
  it("open each place at its own chapter, and keep it open", () => {
    expect(stationOpen("st_welcome", done())).toBe(true);
    expect(stationOpen("st_accounts", done())).toBe(false);
    expect(stationOpen("st_accounts", done(1))).toBe(true);
    expect(stationOpen("st_atm", done(1, 2))).toBe(false);
    expect(stationOpen("st_atm", done(1, 2, 3))).toBe(true);
    expect(stationOpen("st_loans", done(1, 2, 3, 4, 5, 6))).toBe(false);
    expect(stationOpen("st_manager", done(1, 2, 3, 4, 5, 6, 7, 8))).toBe(false);
    expect(stationOpen("st_manager", done(1, 2, 3, 4, 5, 6, 7, 8, 9))).toBe(true);
  });

  it("never take back a place a player has already used", () => {
    // An older save, done out of order: loans were done before the ATM chapter.
    expect(stationOpen("st_loans", done(1, 2, 3, 8))).toBe(true);
    expect(reachedChapter(done(1, 2, 3, 8))).toBe(4);
  });

  it("only name real places", () => {
    for (const id of Object.keys(STATION_OPENS)) expect(stationById(id), id).toBeTruthy();
  });

  it("say which chapter a closed place belongs to, and what to do now", () => {
    const line = closedLine("st_loans", done(1, 2));
    expect(line).toMatch(/chapter 8/);
    expect(line).toMatch(/chapter 3/);
  });

  it("have a task list for every chapter, none done at the start", () => {
    for (const c of CHAPTERS) {
      const tasks = stageTasks(c.id, input());
      expect(tasks.length, `chapter ${c.id}`).toBeGreaterThan(0);
      expect(tasks.every((t) => !t.done)).toBe(true);
    }
  });

  it("finish chapter 1 with the tour, and tick it as it goes", () => {
    expect(stageTasks(1, input({ touring: true })).map((t) => t.done)).toEqual([true, false]);
    const toured = new Set<Explored>(["tour"]);
    expect(stageTasks(1, input({ explored: toured })).every((t) => t.done)).toBe(true);
    expect(
      chaptersDoneNow({ account: null, statement: [], cheques: [], explored: toured }),
    ).toEqual([1]);
    expect(
      chaptersDoneNow({ account: null, statement: [], cheques: [], explored: new Set() }),
    ).toEqual([]);
  });

  it("tick chapter 2 off with the account, then the card", () => {
    const a = { cardIssuedAt: undefined } as unknown as BankAccount;
    expect(stageTasks(2, input({ account: a })).map((t) => t.done)).toEqual([true, false]);
    const withCard = { cardIssuedAt: "2026-12-22" } as unknown as BankAccount;
    expect(stageTasks(2, input({ account: withCard })).every((t) => t.done)).toBe(true);
  });
});

describe("Rosa's walking tour", () => {
  it("stops at real places, each once, with a picture's worth of parts", () => {
    const seen = new Set<string>();
    for (const s of TOUR) {
      expect(stationById(s.station), s.station).toBeTruthy();
      expect(seen.has(s.station)).toBe(false);
      seen.add(s.station);
      expect(s.parts.length).toBeGreaterThanOrEqual(3);
      expect(s.parts.length).toBeLessThanOrEqual(6);
      for (const text of [s.walk, s.what, s.when, s.journey])
        expect(text.length).toBeGreaterThan(5);
    }
  });

  it("begins at Rosa's desk and covers every place that opens later", () => {
    expect(TOUR[0].station).toBe("st_welcome");
    for (const id of Object.keys(STATION_OPENS)) {
      expect(
        TOUR.some((s) => s.station === id),
        id,
      ).toBe(true);
    }
  });

  it("stays in the bank's world: no talk of games, no advice", () => {
    const all = TOUR.flatMap((s) => [
      s.walk,
      s.what,
      s.when,
      s.journey,
      ...s.parts.map((p) => `${p.label} ${p.text}`),
    ]);
    for (const line of all) {
      expect(line).not.toMatch(/\bgame\b|\bplay\b/i);
      expect(line).not.toMatch(/\byou should\b|\bbest\b|recommend/i);
    }
  });

  it("names only stations the room knows", () => {
    const ids = new Set(STATIONS.map((s) => s.id));
    for (const s of TOUR) expect(ids.has(s.station)).toBe(true);
  });
});
