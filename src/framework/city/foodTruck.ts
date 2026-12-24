// Ray's food truck, out on the real street.
//
// The café's third level has one decision that does not happen at a table: a
// man wants to park his truck outside, and the way to answer him is to go and
// look at it. So the level leaves the building. You hear him out indoors, walk
// round the truck at your kerb, answer him at his own hatch, work the first
// Saturday between the two of you, and settle it wherever the truck ended up.
//
// This file is the part both halves share: which step you are on, where that
// step happens, and where the truck is parked. It reads the café's saved career
// and keeps nothing of its own, so the street, the guide box and the room can
// never disagree. It knows nothing about what is said or chosen — that is the
// café's (buildings/cafe/truckLevel.ts) — and nothing here is ever scored.
import { create } from "zustand";
import type { Cell } from "@/lib/pathfinding";
import { readSession } from "@/framework/session/sync";

// ── Where it parks ───────────────────────────────────────────────────────────

/** At the café's kerb, or across the road by the park. */
export type TruckSpot = "kerb" | "across";

export interface TruckSite {
  /** The two cells it stands on. Nobody walks through a truck. */
  body: readonly [Cell, Cell];
  /** Where you stand to talk to whoever is at the hatch. */
  hatch: Cell;
  /** The chalk menu on the pavement. */
  menu: Cell;
  /** The cab end, where his week is written on a card in the window. */
  cab: Cell;
  /** The people waiting, nearest the hatch first. */
  queue: readonly Cell[];
}

const site = (x: number, y: number): TruckSite => ({
  body: [
    { x, y },
    { x: x + 1, y },
  ],
  hatch: { x, y: y + 1 },
  menu: { x: x - 1, y: y + 1 },
  cab: { x: x + 2, y },
  queue: [1, 2, 3, 4].map((d) => ({ x: x + d, y: y + 1 })),
});

export const TRUCK_SITES: Readonly<Record<TruckSpot, TruckSite>> = {
  kerb: site(28, 9),
  across: site(28, 12),
};

/** Where Ray waits for you when he has come without the truck: by the café's door. */
export const RAY_AT_DOOR: Cell = { x: 26, y: 9 };

// ── How far the level has got ────────────────────────────────────────────────

/** The things you do on the first Saturday, between the decisions. */
export type TruckTask = "order" | "tray" | "deliver" | "queue";

/** Kept in the café's save from the moment Ray has made his pitch. */
export interface TruckProgress {
  done: TruckTask[];
  /** The level has ended, and whether you have been back inside since. */
  over?: "street" | "inside";
}

export function isTruckProgress(v: unknown): v is TruckProgress {
  if (typeof v !== "object" || v === null) return false;
  const t = v as Record<string, unknown>;
  return (
    Array.isArray(t.done) &&
    t.done.every((d) => typeof d === "string") &&
    (t.over === undefined || t.over === "street" || t.over === "inside")
  );
}

/** The parts of the café's save this file reads. */
export interface TruckSave {
  taken?: { seed?: string; follow?: string; transfer?: string };
  world?: { truck?: string };
  truck?: TruckProgress;
}

/**
 * What there is to do now:
 *   look    — go round the truck, then answer Ray at the hatch
 *   order   — Ray wants two coffees for somebody in his queue
 *   tray    — Priya has them, inside
 *   deliver — take them out to the queue
 *   queue   — you said no: have a look at the queue across the road
 *   follow  — how it is going, with whoever is bringing it up
 *   later   — Ray's next offer
 *   back    — done out here; the rest of your day is indoors
 */
export type TruckStep = TruckTask | "look" | "follow" | "later" | "back";

/** Who the step is with. */
export type TruckWith = "truck" | "priya" | "ray" | "cafe";

export function truckStep(save: TruckSave | null): TruckStep | null {
  const t = save?.truck;
  if (!t) return null;
  if (t.over) return t.over === "street" ? "back" : null;
  const taken = save.taken ?? {};
  if (!taken.seed) return "look";
  if (!taken.follow) {
    const tasks: TruckTask[] = taken.seed === "b" ? ["queue"] : ["order", "tray", "deliver"];
    return tasks.find((x) => !t.done.includes(x)) ?? "follow";
  }
  return taken.transfer ? null : "later";
}

export function truckSpot(save: TruckSave | null): TruckSpot | null {
  if (truckStep(save) === "look") return "kerb";
  if (save?.world?.truck === "parked") return "kerb";
  if (save?.world?.truck === "gone_rival") return "across";
  return null;
}

export function stepWith(save: TruckSave | null): TruckWith | null {
  switch (truckStep(save)) {
    case null:
      return null;
    case "tray":
      return "priya";
    case "back":
      return "cafe";
    case "follow":
      // He is over the road and not talking to you yet: Priya brings it up.
      return save?.taken?.seed === "b" ? "priya" : "truck";
    case "later":
      return save?.world?.truck === "parked" ? "truck" : "ray";
    default:
      return "truck";
  }
}

/** Whether people are queueing: his Saturdays, and not the day he comes to ask. */
export function truckBusy(save: TruckSave | null): boolean {
  const step = truckStep(save);
  return step !== null && step !== "look" && step !== "later" && step !== "back";
}

// ── The guide box ────────────────────────────────────────────────────────────

/** The line for the street's guide box, and which marker it lights. */
export function truckObjective(
  save: TruckSave | null,
): { label: string; line: string; venueId: string } | null {
  const step = truckStep(save);
  const out = (label: string, line: string, venueId = TRUCK_VENUE) => ({ label, line, venueId });
  switch (step) {
    case "look":
      return out("Ray's truck", "He's parked by the café. Have a look round, then talk to him.");
    case "order":
      return out("First Saturday", "Ray's truck is open. Go to the hatch.");
    case "tray":
      return out("First Saturday", "Get two flat whites from Priya in the café.", "cafe");
    case "deliver":
      return out("First Saturday", "Take the coffees to the queue at the truck.");
    case "queue":
      return out("Two Saturdays later", "Ray's truck is across the road. Go and see.");
    case "follow":
      return stepWith(save) === "priya"
        ? out("Two Saturdays later", "Go back to the café. Priya wants a word.", "cafe")
        : out("Ray's truck", "Ray wants a word at the hatch.");
    case "later":
      return stepWith(save) === "ray"
        ? out("Ray's truck", "Ray is outside the café. Go and see what he wants.")
        : out("Ray's truck", "Ray has something to ask. Go to the hatch.");
    case "back":
      return out("Next", "Go back into the café and carry on.", "cafe");
    default:
      return null;
  }
}

/** What the truck is called where a venue id is wanted. It is not a venue. */
export const TRUCK_VENUE = "food_truck";

// ── What the street is showing ───────────────────────────────────────────────

/** Something on the street you can go up to. */
export type TruckPlace = "hatch" | "menu" | "cab" | "queue" | "ray";

interface TruckState {
  spot: TruckSpot | null;
  step: TruckStep | null;
  with: TruckWith | null;
  busy: boolean;
  /** When the queue began waiting for the coffees you went to get, or null. */
  waitingSince: number | null;
  /** Ray is on foot, by the café's door. */
  rayOut: boolean;
  /** The conversation or notice that is open, if any. The street holds still for it. */
  open: TruckPlace | "beat" | null;
}

const NO_TRUCK: TruckState = {
  spot: null,
  step: null,
  with: null,
  busy: false,
  waitingSince: null,
  rayOut: false,
  open: null,
};

export const useTruck = create<TruckState>(() => ({ ...NO_TRUCK }));

/** Clear the street. The next player to sign in here has a save of their own. */
export const forgetTruck = (): void => useTruck.setState({ ...NO_TRUCK });

export function truckSave(): TruckSave | null {
  return readSession("cafe") as TruckSave | null;
}

/** Read the café's save again. Called whenever it may have moved on. */
export function refreshTruck(): void {
  const save = truckSave();
  const waiting = truckStep(save) === "tray" || truckStep(save) === "deliver";
  const next = {
    spot: truckSpot(save),
    step: truckStep(save),
    with: stepWith(save),
    busy: truckBusy(save),
    waitingSince: waiting ? (useTruck.getState().waitingSince ?? Date.now()) : null,
    rayOut: stepWith(save) === "ray",
  };
  const cur = useTruck.getState();
  const same = (Object.keys(next) as (keyof typeof next)[]).every((k) => cur[k] === next[k]);
  if (!same) useTruck.setState(next);
}

// ── How busy it is ───────────────────────────────────────────────────────────

/** People waiting when the hatch opens, and when they have waited a long while. */
export const QUEUE_START = 4;
export const QUEUE_FULL = 8;
const JOIN_EVERY_MS = 15_000;

/**
 * How many are in the queue. While they wait for the coffees you went to get,
 * another joins every so often. That is all that happens: there is no clock on
 * screen, nothing runs out, and it changes nobody's pay.
 */
export function queueLength(
  s: Pick<TruckState, "busy" | "waitingSince"> = useTruck.getState(),
  now = Date.now(),
): number {
  if (!s.busy) return 0;
  if (s.waitingSince === null) return QUEUE_START;
  const joined = Math.floor(Math.max(0, now - s.waitingSince) / JOIN_EVERY_MS);
  return Math.min(QUEUE_FULL, QUEUE_START + joined);
}

const dist = (a: Cell, b: Cell) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

/** What you could go up to from this cell, if anything. */
export function truckPlaceNear(
  cell: Cell,
  s: Pick<TruckState, "spot" | "step" | "busy" | "rayOut"> = useTruck.getState(),
): TruckPlace | null {
  if (s.rayOut && dist(cell, RAY_AT_DOOR) <= 1) return "ray";
  if (!s.spot) return null;
  const at = TRUCK_SITES[s.spot];
  // Coffees in hand, or come to see: it is the queue you are here for.
  const queueing = s.step === "deliver" || s.step === "queue";
  if (queueing) return at.queue.some((q) => dist(cell, q) <= 1) ? "queue" : null;
  if (s.step === "look") {
    if (dist(cell, at.menu) === 0) return "menu";
    if (dist(cell, at.cab) <= 1) return "cab";
  }
  return dist(cell, at.hatch) <= 1 ? "hatch" : null;
}

/** Where the current step wants you on the street, for the guide and the click. */
export function truckGoal(
  s: Pick<TruckState, "spot" | "step" | "rayOut"> = useTruck.getState(),
): Cell | null {
  if (s.rayOut) return RAY_AT_DOOR;
  if (!s.spot) return null;
  const at = TRUCK_SITES[s.spot];
  return s.step === "deliver" || s.step === "queue" ? at.queue[0] : at.hatch;
}
