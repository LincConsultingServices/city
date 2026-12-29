// The spotlight on where to go next.
//
// When a new task starts, the hall goes dark except for the place the task
// happens: the desk, whoever works there, and the spot you stand on. The camera
// glides over to it and back. While you walk there the hall stays dimmed, and
// if you are still looking after a while it goes properly dark again. Step into
// the light and the hall is back to normal, until the next task.
//
// It follows `guideStation`, the same thing the orange marker follows, so the
// two can never point at different places. This file decides; BankCanvas draws.
import { TILE_H, TILE_W, mapToWorld } from "@/lib/iso";
import type { Cell } from "@/lib/pathfinding";
import { FURNITURE, stationById, stationForProp } from "./room";
import { staffAtStation } from "./cast";

/** How dark the hall goes when a task starts, and when you seem lost. */
export const DARK_STRONG = 0.72;
/** How dark it stays while you walk there. */
export const DARK_WALKING = 0.42;
/** A card may be about to open over the room: wait this long before starting. */
export const SETTLE_S = 0.45;
/** How long the strong light, and the look over at the place, last. */
export const LOOK_S = 2.2;
/** Still not there after this long on your feet: the strong light comes back. */
export const LOST_S = 20;
/** How quickly the light comes and goes (per second). */
const FADE = 5;

export interface Spotlight {
  /** The task it is lit for; a new one starts it again. */
  task: string | null;
  phase: "settle" | "look" | "walk" | "off";
  /** Seconds in this phase. */
  clock: number;
  /** How dark the hall is right now: 0 is normal. */
  dark: number;
  /** The camera is over at the place, not on you. */
  looking: boolean;
}

export const spotlightOff = (): Spotlight => ({
  task: null,
  phase: "off",
  clock: 0,
  dark: 0,
  looking: false,
});

export interface SpotlightInput {
  task: string | null;
  /** Standing in the light. */
  arrived: boolean;
  /** A card or a desk is open over the room. */
  locked: boolean;
  /** The player is on the move. */
  moving: boolean;
  /** The player asked for less motion: the camera stays put and nothing fades. */
  reduced: boolean;
}

/** One frame of it. */
export function stepSpotlight(s: Spotlight, input: SpotlightInput, dt: number): Spotlight {
  let { phase, clock, looking } = s;
  if (input.task !== s.task) {
    phase = input.task === null ? "off" : "settle";
    clock = 0;
    looking = false;
  }
  if (phase !== "off" && input.arrived) phase = "off";

  if (input.locked) {
    // Not under a card. A look that was cut short starts again afterwards.
    if (phase === "look") phase = "settle";
    if (phase === "settle") clock = 0;
    looking = false;
  } else if (phase !== "off") {
    clock += dt;
    if (phase === "settle" && clock >= SETTLE_S) {
      phase = "look";
      clock = 0;
      looking = !input.reduced && !input.moving;
    } else if (phase === "look") {
      // Setting off brings the camera straight back to you.
      if (input.moving) looking = false;
      if (clock >= LOOK_S) {
        phase = "walk";
        clock = 0;
      }
    }
  }
  if (phase !== "look") looking = false;

  const goal =
    input.locked || phase === "off" || phase === "settle"
      ? 0
      : phase === "look" || clock >= LOST_S
        ? DARK_STRONG
        : DARK_WALKING;
  let dark = input.reduced ? goal : s.dark + (goal - s.dark) * Math.min(1, dt * FADE);
  if (Math.abs(goal - dark) < 0.005) dark = goal;
  return { task: input.task, phase, clock, dark, looking };
}

/** Room for a head, or the top of a machine, above the floor it stands on. */
const HEADROOM = 62;
/** The windows have their sign up over the counter, and it is how you know them. */
const WINDOW_HEADROOM = 104;

/** The pool of light over a station, in world pixels: an ellipse. */
export function spotArea(
  stationId: string,
): { x: number; y: number; rx: number; ry: number } | null {
  const station = stationById(stationId);
  if (!station) return null;
  const cells: Cell[] = [station.cell];
  // At a window it is the window and its sign: the teller stands well back, half
  // behind the next window's sign, and lighting them would light that one too.
  const atWindow = station.prop === "counter_window";
  const staff = staffAtStation(stationId);
  if (staff && !atWindow) cells.push(staff.anchor);
  for (const p of FURNITURE)
    if (stationForProp(p.kind, p.cell)?.id === stationId) cells.push(p.cell);

  const at = cells.map((c) => mapToWorld(c.x, c.y));
  const left = Math.min(...at.map((p) => p.x)) - TILE_W / 2;
  const right = Math.max(...at.map((p) => p.x)) + TILE_W / 2;
  const top = Math.min(...at.map((p) => p.y)) - (atWindow ? WINDOW_HEADROOM : HEADROOM);
  const bottom = Math.max(...at.map((p) => p.y)) + TILE_H / 2;
  return {
    x: (left + right) / 2,
    y: (top + bottom) / 2,
    // A little past the box, so its soft edge falls outside it, but short of the
    // next desk along.
    rx: ((right - left) / 2) * 1.3,
    ry: ((bottom - top) / 2) * 1.35,
  };
}
