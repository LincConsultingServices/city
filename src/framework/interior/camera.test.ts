// The camera the close-shot rooms share: it stops at the walls, keeps you clear
// of an open card, and looks over at a new place only when you cannot see it.
import { describe, expect, it } from "vitest";
import {
  CAMERA_ZOOM_MAX,
  CAMERA_ZOOM_MIN,
  LOOK_LAST_S,
  LOOK_SETTLE_S,
  cameraOffset,
  edgeArrow,
  followCamera,
  newCamera,
  noLook,
  stepLook,
  zoomFor,
  type Look,
} from "./camera";

const ROOM = { left: -1000, right: 1000, top: -400, bottom: 900 };
const SCREEN = { w: 1265, h: 585 };

const settle = (target: { x: number; y: number }, screen = SCREEN, covered = 0) => {
  const cam = newCamera();
  followCamera(cam, target, ROOM, screen, 1 / 60, { covered });
  const o = cameraOffset(cam, screen);
  return { cam, you: { x: o.x + target.x * cam.zoom, y: o.y + target.y * cam.zoom } };
};

describe("following", () => {
  it("starts on you with a cut, then glides", () => {
    const { cam } = settle({ x: 0, y: 200 });
    expect(cam).toMatchObject({ x: 0, y: 150, set: true });
    followCamera(cam, { x: 300, y: 200 }, ROOM, SCREEN, 1 / 60);
    expect(cam.x).toBeGreaterThan(0);
    expect(cam.x).toBeLessThan(300);
    for (let i = 0; i < 240; i++) followCamera(cam, { x: 300, y: 200 }, ROOM, SCREEN, 1 / 60);
    expect(cam.x).toBeCloseTo(300, 0);
  });

  it("goes there at once when asked to cut", () => {
    const { cam } = settle({ x: 0, y: 200 });
    followCamera(cam, { x: 300, y: 200 }, ROOM, SCREEN, 1 / 60, { cut: true });
    expect(cam.x).toBe(300);
  });

  it("never shows beyond the walls", () => {
    const { cam } = settle({ x: 990, y: 890 });
    expect(cam.x + SCREEN.w / 2 / cam.zoom).toBeLessThanOrEqual(ROOM.right + 0.01);
    expect(cam.y + SCREEN.h / 2 / cam.zoom).toBeLessThanOrEqual(ROOM.bottom + 0.01);
  });

  it("centres a room that fits the screen", () => {
    const { cam } = settle({ x: 900, y: 0 }, { w: 6000, h: 500 });
    expect(cam.x).toBe(0);
  });

  it("keeps you above a card, even at the near wall", () => {
    const covered = 347;
    for (const y of [-300, 0, 400, 880]) {
      const { you } = settle({ x: 0, y }, SCREEN, covered);
      expect(you.y).toBeGreaterThan(0);
      expect(you.y).toBeLessThan(SCREEN.h - covered);
    }
  });

  it("stays inside its zoom limits", () => {
    expect(zoomFor({ w: 390, h: 844 })).toBe(CAMERA_ZOOM_MIN);
    expect(zoomFor({ w: 3840, h: 2160 })).toBe(CAMERA_ZOOM_MAX);
  });
});

describe("the look over at the next place", () => {
  const input = {
    key: "owen" as string | null,
    outOfView: true,
    locked: false,
    moving: false,
    reduced: false,
  };
  const run = (s: Look, over: Partial<typeof input>, seconds: number) => {
    for (let t = 0; t < seconds; t += 0.05) s = stepLook(s, { ...input, ...over }, 0.05);
    return s;
  };

  it("looks once, then comes back and does not go again", () => {
    let s = run(noLook(), {}, LOOK_SETTLE_S + 0.3);
    expect(s.looking).toBe(true);
    s = run(s, {}, LOOK_LAST_S + 0.1);
    expect(s).toMatchObject({ looking: false, phase: "done" });
    expect(run(s, {}, 5).looking).toBe(false);
  });

  it("does not for a place you can see, on the move, or with less motion asked for", () => {
    for (const over of [{ outOfView: false }, { moving: true }, { reduced: true }, { key: null }])
      expect(run(noLook(), over, 1).looking).toBe(false);
  });

  it("comes straight back when you set off", () => {
    const s = run(noLook(), {}, LOOK_SETTLE_S + 0.3);
    expect(run(s, { moving: true }, 0.05).looking).toBe(false);
  });

  it("waits for a card to close, and a finished look is not repeated by one", () => {
    let s = run(noLook(), {}, 0.2);
    s = run(s, { locked: true, key: null }, 5);
    expect(s.looking).toBe(false);
    s = run(s, {}, LOOK_SETTLE_S + 0.3);
    expect(s.looking).toBe(true);
    s = run(s, {}, LOOK_LAST_S + 0.1);
    s = run(s, { locked: true, key: null }, 1);
    expect(run(s, {}, 1).looking).toBe(false);
  });
});

describe("the arrow at the edge", () => {
  const screen = { w: 1400, h: 860 };
  it("is only there while the place is out of view", () => {
    expect(edgeArrow({ x: 700, y: 400 }, screen)).toBeNull();
    expect(edgeArrow({ x: 2000, y: 430 }, screen)).toMatchObject({ y: 430, angle: 0 });
  });
  it("stays on the screen and points the right way", () => {
    const a = edgeArrow({ x: -500, y: -400 }, screen)!;
    expect(a.x).toBeGreaterThan(0);
    expect(a.x).toBeLessThan(700);
    expect(a.y).toBeGreaterThan(0);
    expect(a.y).toBeLessThan(430);
  });
});
