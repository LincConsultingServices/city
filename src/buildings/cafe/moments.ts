// The words for the Café's in-between moments, and the small decisions about
// when each one happens. Pure, so the rules are testable without a room.
//
//   - waiting while a stage settles, in the voice of whoever ran it;
//   - a promotion;
//   - the end of four months on a level, and what the business did over it;
//   - coming back to a career left part-way.
//
// What none of these may do is the rule every screen in this building keeps:
// say how a decision went. The waiting lines describe what is happening and
// never hint at a verdict. Those figures are the stage totals ADR-007
// §11 allows at a boundary — never one decision's worth, and never coloured
// as good or bad. And the room's state is described, not judged.
import { STAGES, ROLE_LABEL, stageById, type Role, type Stage } from "./journey";
import type { StageRecord } from "./journeySession";
import type { World } from "./world";
import { castById, type CastId } from "./cast";
import { STATIONS } from "./room";

// ── Waiting ──────────────────────────────────────────────────────────────────

/**
 * What the host says while a stage settles, one line every few seconds and
 * stopping at the last. Null for a stage nobody hosts — that wait keeps the cup.
 */
export function readingLines(stage: Stage): string[] | null {
  if (!stage.hostNpc) return null;
  if (stage.kind === "qa") {
    return [
      "Give me a moment — I want to read these back properly.",
      "Still reading.",
      "Nearly there.",
    ];
  }
  if (stage.kind === "scenarios") {
    return stage.hostNpc === "priya"
      ? [
          "That's four months at the counter. Let me cash up the till and see how they went.",
          "Counting the drawer.",
          "Nearly there.",
        ]
      : [
          "That's another four months. Let me pull the numbers together.",
          "Still adding it up.",
          "Nearly there.",
        ];
  }
  return null;
}

// ── Promotion ────────────────────────────────────────────────────────────────

export interface Promotion {
  role: Role;
  title: string;
  /** What the new job is, in a sentence. */
  blurb: string;
  /** Who says something about it, and what. */
  from: CastId;
  quote: string;
}

const PROMOTIONS: Partial<Record<Role, Omit<Promotion, "role">>> = {
  employee: {
    title: "You're hired",
    blurb:
      "You'll work the till. Customers come to you one at a time, and each of them is a decision.",
    from: "priya",
    quote: "Welcome to the team. Come and find me at the counter when you're ready.",
  },
  branch_manager: {
    title: "You're running the branch",
    blurb:
      "You'll work the pass. The team brings its problems to you, and how you handle them shapes the place.",
    from: "tomas",
    quote: "So you're the boss now. Go easy on the rota.",
  },
  ceo: {
    title: "You're running the business",
    blurb:
      "The big calls are yours now: what to sell, who to work with, the money and the competition.",
    from: "priya",
    quote: "From the till to the top table. Don't forget who makes the coffee.",
  },
};

/** The card for reaching `role`, or null for a posting that is not a promotion. */
export function promotionFor(role: Role): Promotion | null {
  const p = PROMOTIONS[role];
  return p ? { role, ...p } : null;
}

// ── Four months on ───────────────────────────────────────────────────────────

/**
 * The room as it stands, in plain sentences: who is coming in, how the team is,
 * what is across the road. Only what differs from a quiet opening week is said,
 * so a stretch where nothing moved says so in one line. `change` is how much more
 * a month leaves over than when you were hired.
 */
export function roomLines(world: World, change?: number): string[] {
  const out: string[] = [];
  const regulars: Record<World["regulars"], string | null> = {
    full: "The regulars are all still coming in.",
    steady: "Most of the regulars are still coming in.",
    thin: "Fewer regulars are coming in than when you started.",
    returning: "Regulars who had drifted off are coming back.",
  };
  const staff: Record<World["staff"], string | null> = {
    easy: "The team is relaxed.",
    strained: "The team is stretched.",
    trusting: "The team trusts you to make the call.",
  };
  const till: Record<World["till"], string | null> = {
    // "The way it was when you arrived" is only true while the books are where
    // they were; next to a figure that says they are up, it would contradict it.
    tight:
      typeof change === "number" && change > 0
        ? "The books are up, but day to day the till still feels tight."
        : "Money is tight, the way it was when you arrived.",
    healthy: "The till is healthy.",
    strained: "The till is under strain.",
  };
  out.push(regulars[world.regulars] ?? "", staff[world.staff] ?? "", till[world.till] ?? "");
  if (world.truck === "parked") out.push("Ray's food truck is parked at your kerb.");
  if (world.truck === "gone_rival") out.push("Ray's truck parks across the road now.");
  if (world.rival === "open") out.push("There's a café open across the street.");
  if (world.rival === "promo") out.push("The café across the street is running a promotion.");
  if (world.machine === "upgraded") out.push("The espresso machine has been upgraded.");
  if (world.beans === "cheap") out.push("You're on cheaper beans.");
  if (world.chalkboard !== "base")
    out.push("The board over the counter has changed since you started.");
  return out.filter(Boolean);
}

/** One bar of the year so far: what a level's four months left over. */
export interface TrailPoint {
  stageId: string;
  title: string;
  left: number;
}

/**
 * What each level's four months left over, oldest first. A level played twice
 * counts once, at its latest close.
 */
export function leftTrail(history: readonly StageRecord[]): TrailPoint[] {
  const latest = new Map<string, number>();
  for (const r of history) {
    const stage = stageById(r.stageId);
    if (stage?.kind !== "scenarios") continue;
    if (typeof r.left !== "number" || !Number.isFinite(r.left)) continue;
    latest.set(r.stageId, r.left);
  }
  return STAGES.filter((s) => latest.has(s.id)).map((s) => ({
    stageId: s.id,
    title: s.title,
    left: latest.get(s.id)!,
  }));
}

/** "+$1,240", "−$300", "$0": signed, never coloured. */
export function signedMoney(n: number): string {
  const abs = `$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
  return n > 0 ? `+${abs}` : n < 0 ? `−${abs}` : abs;
}

// ── Coming back ──────────────────────────────────────────────────────────────

export interface Recap {
  posting: string;
  /** What the player last did, or null when there is nothing to say. */
  last: string | null;
  /** What is waiting for them now. */
  next: string;
}

/**
 * What to say to somebody walking back into a career they left part-way, or
 * null for a first visit (the room's own opening covers that).
 */
export function recapFor(j: {
  stageId: string;
  index: number;
  role: Role;
  history: readonly StageRecord[];
  /** The food truck level is under way, which carries straight on (Interior.tsx). */
  truck?: unknown;
}): Recap | null {
  const stage = stageById(j.stageId);
  if (!stage) return null;
  const fresh = j.history.length === 0 && j.index === 0 && j.stageId === STAGES[0].id;
  if (fresh) return null;

  const posting = ROLE_LABEL[j.role];
  const items =
    (stage.questions?.length ?? 0) +
    (stage.scenes?.length ?? 0) +
    (stage.trees?.length ?? 0) +
    (stage.pickUnitId ? 1 : 0);

  let last: string | null = null;
  if (j.index > 0 && items > 0) {
    last = `You were partway through ${stage.title} — ${Math.min(j.index, items)} of ${items} done.`;
  } else {
    const done = j.history.length ? stageById(j.history[j.history.length - 1].stageId) : undefined;
    if (done) last = `You finished ${done.title}.`;
  }

  const host = stage.hostNpc ? castById(stage.hostNpc as CastId) : null;
  const place = STATIONS.find((s) => s.id === stage.station)?.label ?? null;
  // Where to go, as the room itself will say it. A shift's host is not at the
  // station: they are at their own spot, and want a word before you start.
  const where = !host
    ? `Go to ${place ?? "your station"} when you're ready.`
    : stage.kind === "scenarios"
      ? `${host.name} wants a word before you start.`
      : `${host.name} is waiting for you${place ? ` at ${place}` : ""}.`;
  let next: string;
  if (stage.kind === "gate") {
    next = `${host?.name ?? "Owen"} has news for you about what comes next.`;
  } else if (stage.kind === "exit") {
    next = "The door — and a look back at your year.";
  } else if (j.index > 0) {
    next = `Pick up ${stage.title} where you left off.${j.truck ? "" : ` ${where}`}`;
  } else {
    next = `${stage.title}: ${where}`;
  }
  return { posting, last, next };
}
