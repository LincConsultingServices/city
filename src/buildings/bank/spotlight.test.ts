import { describe, expect, it } from "vitest";
import { mapToWorld } from "@/lib/iso";
import { STATIONS } from "./room";
import { staffAtStation } from "./cast";
import { resetRoomState, useRoomStore } from "./roomStore";
import {
  DARK_STRONG,
  DARK_WALKING,
  LOOK_S,
  LOST_S,
  SETTLE_S,
  spotArea,
  spotlightOff,
  stepSpotlight,
  type Spotlight,
  type SpotlightInput,
} from "./spotlight";

const base: SpotlightInput = {
  task: "chapter 2:st_accounts",
  arrived: false,
  locked: false,
  moving: false,
  reduced: false,
};
/** Run it for some seconds at 50 frames a second. */
const run = (s: Spotlight, seconds: number, over: Partial<SpotlightInput> = {}) => {
  for (let i = 0; i < Math.round(seconds * 50); i++)
    s = stepSpotlight(s, { ...base, ...over }, 0.02);
  return s;
};
const started = () => run(spotlightOff(), SETTLE_S + 1.5);

describe("the spotlight", () => {
  it("goes dark at the start of a task and looks over at the place", () => {
    const s = started();
    expect(s.dark).toBeCloseTo(DARK_STRONG, 2);
    expect(s.looking).toBe(true);
  });

  it("then comes back to you and stays dimmed while you walk", () => {
    const s = run(started(), LOOK_S + 1);
    expect(s.looking).toBe(false);
    expect(s.dark).toBeCloseTo(DARK_WALKING, 2);
  });

  it("gives you the camera back as soon as you set off", () => {
    expect(run(started(), 0.1, { moving: true }).looking).toBe(false);
  });

  it("goes back to normal when you stand in the light, and stays that way", () => {
    let s = run(started(), 2, { arrived: true });
    expect(s.dark).toBe(0);
    s = run(s, LOST_S * 2);
    expect(s.dark).toBe(0);
  });

  it("lights up again for the next task, even at the same place", () => {
    const done = run(started(), 2, { arrived: true });
    expect(run(done, SETTLE_S + 1.5, { task: "chapter 3:st_accounts" }).dark).toBeGreaterThan(0.7);
  });

  it("never goes dark when you are already there", () => {
    expect(run(spotlightOff(), 5, { arrived: true }).dark).toBe(0);
  });

  it("goes properly dark again when you are still looking", () => {
    expect(run(started(), LOOK_S + LOST_S + 2, { moving: true }).dark).toBeCloseTo(DARK_STRONG, 2);
  });

  it("stays out of the way of a card, and starts over when it closes", () => {
    let s = run(started(), 2, { locked: true });
    expect(s.dark).toBe(0);
    expect(s.looking).toBe(false);
    s = run(s, SETTLE_S + 1.5);
    expect(s.looking).toBe(true);
    expect(s.dark).toBeCloseTo(DARK_STRONG, 2);
  });

  it("leaves the camera alone for someone who asked for less motion", () => {
    const s = run(spotlightOff(), SETTLE_S + 0.1, { reduced: true });
    expect(s.looking).toBe(false);
    expect(s.dark).toBe(DARK_STRONG);
  });

  it("is off when there is nowhere to go", () => {
    expect(run(started(), 2, { task: null }).dark).toBe(0);
  });
});

describe("the pool of light", () => {
  it.each(STATIONS.map((s) => [s.id]))("covers where you stand and who works at %s", (id) => {
    const a = spotArea(id)!;
    const station = STATIONS.find((s) => s.id === id)!;
    const cells = [station.cell];
    const staff = staffAtStation(id);
    if (staff && station.prop !== "counter_window") cells.push(staff.anchor);
    for (const c of cells) {
      const p = mapToWorld(c.x, c.y);
      expect(Math.hypot((p.x - a.x) / a.rx, (p.y - a.y) / a.ry)).toBeLessThan(0.8);
    }
  });
});

describe("what it follows", () => {
  it("is the marker's own place, and knows one task from the next", () => {
    resetRoomState();
    const { setGuideStation } = useRoomStore.getState();
    setGuideStation("st_atm", "chapter 4");
    const first = useRoomStore.getState().guideTask;
    setGuideStation("st_atm", "chapter 9");
    expect(useRoomStore.getState().guideStation).toBe("st_atm");
    expect(useRoomStore.getState().guideTask).not.toBe(first);
    setGuideStation(null, "chapter 9");
    expect(useRoomStore.getState().guideTask).toBeNull();
    resetRoomState();
  });
});
