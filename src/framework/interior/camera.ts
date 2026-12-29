// The camera inside a building, shared by the rooms that are shot close.
//
// A room framed whole shrinks everybody in it to a few pixels, so the camera
// sits close, follows you the way the street does, and stops at the walls. The
// frame, the zoom limits and the pace live here so that every room feels the
// same to walk around. Pure: it decides, the room's canvas draws.

export const CAMERA_ZOOM_MAX = 1.5;
export const CAMERA_ZOOM_MIN = 0.85;
/** Screen pixels a room is designed to fill at zoom 1: about seven tiles across. */
const CAMERA_FRAME_W = 1000;
const CAMERA_FRAME_H = 580;
/** How quickly the camera catches up with you (per second). */
export const CAMERA_EASE = 6;
/** Slower when it looks over at the next place, so you can see which way it went. */
export const CAMERA_LOOK_EASE = 3.5;
/** Keep you a little below centre, so more of the room ahead of you shows. */
const CAMERA_LEAD_Y = -50;

export interface Point {
  x: number;
  y: number;
}

export interface Screen {
  w: number;
  h: number;
}

/** A room's extent in world pixels, walls included. */
export interface Bounds {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

export interface FollowCamera {
  x: number;
  y: number;
  zoom: number;
  /** False until it has been put somewhere: the first frame is a cut, not a glide. */
  set: boolean;
}

export const newCamera = (): FollowCamera => ({ x: 0, y: 0, zoom: 1, set: false });

export function zoomFor(screen: Screen): number {
  return Math.max(
    CAMERA_ZOOM_MIN,
    Math.min(CAMERA_ZOOM_MAX, screen.w / CAMERA_FRAME_W, screen.h / CAMERA_FRAME_H),
  );
}

/** Never show beyond the walls. On an axis where the whole room fits, centre it. */
function clampAxis(v: number, lo: number, hi: number, half: number): number {
  return hi - lo <= half * 2 ? (lo + hi) / 2 : Math.max(lo + half, Math.min(hi - half, v));
}

/** One frame of it: moves `cam` towards `target`. */
export function followCamera(
  cam: FollowCamera,
  target: Point,
  bounds: Bounds,
  screen: Screen,
  dt: number,
  options: {
    /** Move there at once: reduced motion, or somebody put down somewhere new. */
    cut?: boolean;
    ease?: number;
    /** Screen pixels at the bottom under a card: the view is framed in what is left. */
    covered?: number;
  } = {},
): void {
  const { cut = false, ease = CAMERA_EASE, covered = 0 } = options;
  cam.zoom = zoomFor(screen);
  const goalX = clampAxis(target.x, bounds.left, bounds.right, screen.w / 2 / cam.zoom);
  const goalY =
    clampAxis(
      target.y + CAMERA_LEAD_Y,
      bounds.top,
      bounds.bottom,
      (screen.h - covered) / 2 / cam.zoom,
    ) +
    covered / 2 / cam.zoom;
  if (!cam.set || cut) {
    cam.x = goalX;
    cam.y = goalY;
    cam.set = true;
    return;
  }
  const k = Math.min(1, dt * ease);
  cam.x += (goalX - cam.x) * k;
  cam.y += (goalY - cam.y) * k;
}

/** Where the room's own origin sits on the screen. */
export function cameraOffset(cam: FollowCamera, screen: Screen): Point {
  return { x: screen.w / 2 - cam.x * cam.zoom, y: screen.h / 2 - cam.y * cam.zoom };
}

// ── The look over at the next place ───────────────────────────────────────────

/** A card may be about to open over the room: wait this long before looking. */
export const LOOK_SETTLE_S = 0.45;
/** How long the look lasts before the camera comes back to you. */
export const LOOK_LAST_S = 1.8;

export interface Look {
  /** The place it is for; a new one starts it again. */
  key: string | null;
  phase: "settle" | "look" | "done";
  clock: number;
  looking: boolean;
}

export const noLook = (): Look => ({ key: null, phase: "done", clock: 0, looking: false });

/**
 * When there is somewhere new to go and it cannot be seen from here, the camera
 * goes over to show you, once, and comes back. Setting off ends it.
 */
export function stepLook(
  s: Look,
  input: {
    key: string | null;
    outOfView: boolean;
    locked: boolean;
    moving: boolean;
    reduced: boolean;
  },
  dt: number,
): Look {
  // Under a card nothing moves. A look that was cut short starts again after it.
  if (input.locked)
    return { ...s, phase: s.phase === "done" ? "done" : "settle", clock: 0, looking: false };
  if (input.key !== s.key)
    return {
      key: input.key,
      phase: input.key === null ? "done" : "settle",
      clock: 0,
      looking: false,
    };
  if (s.phase === "done") return s;
  const clock = s.clock + dt;
  if (s.phase === "settle") {
    if (clock < LOOK_SETTLE_S) return { ...s, clock };
    const go = input.outOfView && !input.moving && !input.reduced;
    return { ...s, phase: go ? "look" : "done", clock: 0, looking: go };
  }
  if (input.moving || clock >= LOOK_LAST_S)
    return { ...s, phase: "done", clock: 0, looking: false };
  return { ...s, clock };
}

// ── The arrow at the edge ─────────────────────────────────────────────────────

/** This close to the screen's edge, a place counts as out of view. */
const EDGE_X = 56;
const EDGE_Y = 64;
/** The arrow stays further in at the sides: the bank's roadmap button is on the right. */
const ARROW_X = 124;

/**
 * Where the arrow sits and which way it points. Null when the place can be
 * seen. It runs round an oval, which keeps it out of the corners, where the
 * cards are.
 */
export function edgeArrow(
  at: Point,
  screen: Screen,
  /** Taken up at the bottom of the screen, by Rosa's bubble on the bank's tour. */
  bottom = 0,
): { x: number; y: number; angle: number } | null {
  if (at.x >= EDGE_X && at.x <= screen.w - EDGE_X && at.y >= EDGE_Y && at.y <= screen.h - EDGE_Y)
    return null;
  const h = screen.h - bottom;
  const cx = screen.w / 2;
  const cy = h / 2;
  const angle = Math.atan2(at.y - cy, at.x - cx);
  const a = cx - ARROW_X;
  const b = cy - EDGE_Y;
  const r = 1 / Math.hypot(Math.cos(angle) / a, Math.sin(angle) / b);
  return { x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r, angle };
}
