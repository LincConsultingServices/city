import { beforeEach, describe, expect, it } from "vitest";
import { findPath } from "@/lib/pathfinding";
import { stageById } from "./journey";
import { GATES, NO_GATES_OPEN, SPAWN, STATIONS, exitNear, gateNear, makeRoomGrid } from "./room";
import { speakerOf } from "./counterShift";
import {
  DISPUTE_UNIT,
  PARTIES,
  ROW_ROADS,
  SIDES,
  TOGETHER_ROADS,
  disputeNote,
  heardOut,
  placesFor,
  postsFor,
  promptFor,
  resetDispute,
  talkAt,
  useDispute,
  waitForLull,
  type DisputeStep,
} from "./dispute";

const STEPS: readonly DisputeStep[] = ["row", "hear", "together"];
const open = makeRoomGrid(new Set(GATES.map((g) => g.id)));
const pass = STATIONS.find((s) => s.id === "st_pass")!.cell;

describe("the argument between Tomas and Dev", () => {
  beforeEach(resetDispute);

  it("is a scene of the branch, and its roads are that scene's three letters", () => {
    const scene = stageById("cafe.l2")!.scenes!.find((s) => s.unitId === DISPUTE_UNIT)!;
    const letters = [...ROW_ROADS, ...TOGETHER_ROADS]
      .map((r) => r.id)
      .filter((id) => id !== "wait");
    expect(letters.sort()).toEqual(Object.keys(scene.choices!).sort());
  });

  it("goes row, each side in either order, then both together", () => {
    for (const order of [PARTIES, [...PARTIES].reverse()]) {
      resetDispute();
      expect(placesFor(useDispute.getState()).map((p) => p.talk)).toEqual(["row"]);
      waitForLull();
      expect(placesFor(useDispute.getState()).map((p) => p.talk)).toEqual([...PARTIES]);
      heardOut(order[0]);
      expect(useDispute.getState().step).toBe("hear");
      expect(placesFor(useDispute.getState()).map((p) => p.talk)).toEqual([order[1]]);
      heardOut(order[1]);
      expect(placesFor(useDispute.getState()).map((p) => p.talk)).toEqual(["together"]);
    }
  });

  it("can always be walked to, and starts a conversation where it sends you", () => {
    for (const step of STEPS) {
      for (const place of placesFor({ step, heard: [] })) {
        expect(findPath(open, pass, place.cell).length, place.label).toBeGreaterThan(0);
        expect(talkAt({ step, heard: [] }, place.cell), place.label).toBe(place.talk);
        // Never somewhere the door or the flap would take the E key instead.
        expect(exitNear(place.cell) || gateNear(place.cell) !== null, place.label).toBe(false);
      }
    }
  });

  it("has a side you can hear from the public floor, flap down", () => {
    const shut = makeRoomGrid(NO_GATES_OPEN);
    for (const step of ["hear", "together"] as const)
      for (const place of placesFor({ step, heard: [] }))
        expect(findPath(shut, SPAWN, place.cell).length, place.label).toBeGreaterThan(0);
  });

  it("does not start by itself: you are out of earshot at the pass", () => {
    // The scene opens with you at the pass, and walking over is the point.
    expect(talkAt({ step: "row", heard: [] }, pass)).toBeNull();
  });

  it("stands everyone on open floor they can reach from work", () => {
    for (const step of STEPS) {
      const posts = postsFor(step);
      expect(posts.map((p) => p.who).sort()).toEqual([...PARTIES].sort());
      for (const p of posts) expect(open.isWalkable(p.at.x, p.at.y)).toBe(true);
    }
  });

  it("does not ask you to hear the same side twice", () => {
    const heard = { step: "hear" as const, heard: ["tomas" as const] };
    expect(talkAt(heard, { x: 8, y: 7 })).toBeNull();
    expect(disputeNote(heard)).toMatch(/Dev/);
    expect(promptFor("crew_kitchen")).toBe("hear Dev out");
  });

  it("knows who is talking, and gives neither side a longer say", () => {
    for (const p of PARTIES) expect(speakerOf(p)?.name).toBeTruthy();
    const words = PARTIES.map((p) => `${SIDES[p].line} ${SIDES[p].more}`.split(" ").length);
    expect(Math.abs(words[0] - words[1])).toBeLessThanOrEqual(8);
    // No road looks like the thorough one: length is the oldest tell there is.
    for (const roads of [ROW_ROADS, TOGETHER_ROADS]) {
      const [x, y] = roads.map((r) => r.text.length);
      expect(Math.abs(x - y)).toBeLessThanOrEqual(25);
    }
  });
});
