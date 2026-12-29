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
import { PLACES } from "./places";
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

const roomIds = new Set(STATIONS.map((s) => s.id));

describe("the places' picture cards", () => {
  it("are of real places, each once, with a picture's worth of parts", () => {
    expect(new Set(PLACES.map((p) => p.station)).size).toBe(PLACES.length);
    for (const p of PLACES) {
      expect(roomIds.has(p.station), p.station).toBe(true);
      expect(p.parts.length).toBeGreaterThanOrEqual(3);
      expect(p.parts.length).toBeLessThanOrEqual(6);
      for (const text of [p.what, p.when]) expect(text.length).toBeGreaterThan(5);
    }
    // Every place that opens at a chapter has one.
    for (const id of Object.keys(STATION_OPENS))
      expect(
        PLACES.some((p) => p.station === id),
        id,
      ).toBe(true);
  });
});

describe("Rosa's walking tour", () => {
  const sights = TOUR.flatMap((s) => s.sights);

  it("is five stops, from Rosa's desk to Daniel's, where chapter 2 begins", () => {
    expect(TOUR).toHaveLength(5);
    expect(TOUR[0].station).toBe("st_welcome");
    expect(TOUR[4].station).toBe("st_accounts");
    expect(TOUR[4].sights.at(-1)?.station).toBe("st_accounts");
    for (const s of TOUR) expect(roomIds.has(s.station), s.station).toBe(true);
  });

  it("points out every place that has a card, each once", () => {
    expect(sights.map((s) => s.station).sort()).toEqual(PLACES.map((p) => p.station).sort());
  });

  it("is short: a line for each place, and no more than 200 words in all", () => {
    for (const s of sights) expect(s.line.split(/\s+/).length, s.line).toBeLessThanOrEqual(12);
    const words = [...TOUR.map((s) => s.walk), ...sights.map((s) => s.line)].join(" ");
    expect(words.split(/\s+/).length).toBeLessThanOrEqual(200);
  });

  it("stays in the bank's world: no talk of games, no advice", () => {
    const all = [
      ...TOUR.map((s) => s.walk),
      ...sights.map((s) => s.line),
      ...PLACES.flatMap((p) => [p.what, p.when, ...p.parts.map((x) => `${x.label} ${x.text}`)]),
    ];
    for (const line of all) {
      expect(line).not.toMatch(/\bgame\b|\bplay\b/i);
      expect(line).not.toMatch(/\byou should\b|\bbest\b|recommend/i);
    }
  });
});
