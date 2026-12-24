// The argument between Tomas and Dev (cafe.l2.s2), played in the room.
//
// Every other scene of the branch is somebody coming to you. This one is two
// people who are not going to come to you, so you go to them: to the row
// itself, then to each of them for their side, then to the both of them.
//
// What you do IS the answer. The scene still has the three authored roads, and
// still sends one letter — stepping in and leaving it there is "a", bringing
// them together is "b", and bringing them together and setting a rule for next
// time is "c" — so the marking, the saves and the follow-up questions are the
// ones every other scene uses. Nothing on screen says which road is which.
//
// Pure data and rules, plus the small store that holds where you have got to.
// It is not saved: a player who leaves half-way walks back in on the row, the
// way every scene starts again from its beginning.
import { create } from "zustand";
import type { Cell } from "@/lib/pathfinding";
import type { Cardinal } from "@/world/assets";

/** The scene this is. */
export const DISPUTE_UNIT = "cafe.l2.s2";

export type Party = "tomas" | "crew_kitchen";
export const PARTIES: readonly Party[] = ["tomas", "crew_kitchen"];
export const PARTY_NAME: Readonly<Record<Party, string>> = { tomas: "Tomas", crew_kitchen: "Dev" };

/** The row; hearing each side once the rush is over; the three of you together. */
export type DisputeStep = "row" | "hear" | "together";

/** Which conversation is open: the row, one of them on their own, or both. */
export type DisputeTalk = "row" | Party | "together";

interface DisputeState {
  step: DisputeStep;
  heard: readonly Party[];
  talk: DisputeTalk | null;
}

const fresh = (): DisputeState => ({ step: "row", heard: [], talk: null });

export const useDispute = create<DisputeState>(fresh);

export function resetDispute(): void {
  useDispute.setState(fresh());
}

/** Where somebody stands for a step, and whether they are cross about it. */
export interface Post {
  who: Party;
  at: Cell;
  face: Cardinal;
  cross: boolean;
}

const POSTS: Readonly<Record<DisputeStep, readonly Post[]>> = {
  // Dev has come down the counter to Tomas's end to have it out with him.
  row: [
    { who: "tomas", at: { x: 5, y: 1 }, face: "E", cross: true },
    { who: "crew_kitchen", at: { x: 6, y: 1 }, face: "W", cross: true },
  ],
  // Tomas has taken himself off to the window; Dev is back at the griddle.
  hear: [
    { who: "tomas", at: { x: 9, y: 7 }, face: "N", cross: false },
    { who: "crew_kitchen", at: { x: 9, y: 1 }, face: "S", cross: false },
  ],
  together: [
    // Up the room a little, clear of the talking box.
    { who: "tomas", at: { x: 9, y: 4 }, face: "W", cross: false },
    { who: "crew_kitchen", at: { x: 8, y: 4 }, face: "E", cross: false },
  ],
};

export const postsFor = (step: DisputeStep): readonly Post[] => POSTS[step];

/** Where you stand to talk: a cell you can walk to, beside them or across the counter. */
const APPROACH: Readonly<Record<string, Cell>> = {
  row: { x: 7, y: 1 },
  tomas: { x: 8, y: 7 },
  crew_kitchen: { x: 9, y: 3 },
  together: { x: 8, y: 5 },
};

export interface DisputePlace {
  talk: DisputeTalk;
  /** What the go-to list calls it. */
  label: string;
  cell: Cell;
}

/** The people still to go to, in the order the marker points at them. */
export function placesFor(s: Pick<DisputeState, "step" | "heard">): DisputePlace[] {
  if (s.step === "row") return [{ talk: "row", label: "the argument", cell: APPROACH.row }];
  if (s.step === "together")
    return [{ talk: "together", label: "Tomas and Dev", cell: APPROACH.together }];
  return PARTIES.filter((p) => !s.heard.includes(p)).map((p) => ({
    talk: p,
    label: PARTY_NAME[p],
    cell: APPROACH[p],
  }));
}

/** The tag the marker carries over them. */
export const markerName = (p: DisputePlace): string => (p.talk === "row" ? "Go over" : p.label);

/** How close is close enough to speak: across the counter counts. */
const TALK_RADIUS = 2;
/** The row you walk right up to: the pass, where the scene finds you, is not there yet. */
const ROW_RADIUS = 1;

/** The conversation you could start from this cell, if any. */
export function talkAt(
  s: Pick<DisputeState, "step" | "heard">,
  cell: Cell,
): DisputePlace["talk"] | null {
  const dist = (c: Cell) => Math.abs(c.x - cell.x) + Math.abs(c.y - cell.y);
  let best: { talk: DisputeTalk; d: number } | null = null;
  for (const post of postsFor(s.step)) {
    const d = dist(post.at);
    if (d > (s.step === "row" ? ROW_RADIUS : TALK_RADIUS)) continue;
    if (s.step === "hear" && s.heard.includes(post.who)) continue;
    if (!best || d < best.d) best = { talk: s.step === "hear" ? post.who : s.step, d };
  }
  return best?.talk ?? null;
}

/** What E does there, in the room's words. */
export function promptFor(talk: DisputeTalk): string {
  if (talk === "row") return "go over to them";
  if (talk === "together") return "talk to them both";
  return `hear ${PARTY_NAME[talk]} out`;
}

/** The one quiet line under the scene's title. */
export function disputeNote(s: Pick<DisputeState, "step" | "heard">): string {
  if (s.step === "row") return "Raised voices behind the counter. Go and see.";
  if (s.step === "together") return "They're both by the window. Go and talk to them.";
  const left = placesFor(s).map((p) => p.label);
  return left.length > 1
    ? "The rush is over. Tomas is by the window, and Dev is back at the griddle."
    : `You still need to hear ${left[0]}'s side.`;
}

export function openTalk(talk: DisputeTalk): void {
  useDispute.setState({ talk });
}

/** Leave it until the rush is over. */
export function waitForLull(): void {
  useDispute.setState({ step: "hear", heard: [], talk: null });
}

/** You have heard this side. Once it is both of them, Dev comes over to Tomas. */
export function heardOut(who: Party): void {
  const { heard } = useDispute.getState();
  const now = heard.includes(who) ? heard : [...heard, who];
  useDispute.setState({
    heard: now,
    talk: null,
    step: now.length === PARTIES.length ? "together" : "hear",
  });
}

// ── What is said ─────────────────────────────────────────────────────────────

export const ROW_LINE =
  "Tomas and Dev are arguing in the middle of the rush, loud enough for customers to hear. “I said wait!” “You said no, in front of a customer!”";

/**
 * Each side, in two halves: what they are cross about, and what they tell you
 * if you ask them for more. Each has half the story, and neither has the half
 * that explains the other.
 */
export const SIDES: Readonly<Record<Party, { line: string; ask: string; more: string }>> = {
  tomas: {
    line: "I had six people waiting and three toasties to give out. I ask him how long, and he shouts no at me. In front of everyone.",
    ask: "What had you asked him for?",
    more: "All three at once. I'd put the tickets up together, because they came in together. I didn't look at what he already had on.",
  },
  crew_kitchen: {
    line: "He puts three tickets up in one go and wants them now. I had the griddle full. I told him to wait, and he starts on me.",
    ask: "Did he know the griddle was full?",
    more: "No. I had my back to him, and I didn't turn round. It's loud up here. I suppose wait and no sound the same from the till.",
  },
};

export const TOGETHER_LINE =
  "They look at you, then at each other. Dev goes first. “I had a full griddle. I should have said so.” Tomas nods. “I should have looked.”";

/** The roads, in the authored order. The sheet shuffles them, as every decision does. */
export const ROW_ROADS = [
  {
    id: "a",
    text: "Step in now. Customers are waiting, so tell them both to stop and get back to work, then carry on with the shift.",
  },
  {
    id: "wait",
    text: "Keep the counter moving for now, and talk to each of them on their own once the rush dies down.",
  },
] as const;

export const TOGETHER_ROADS = [
  {
    id: "b",
    text: "Have them agree how they'll handle the next busy stretch, and tell them both you're around if it comes up again.",
  },
  {
    id: "c",
    text: "Have them agree how they'll handle the next busy stretch, and settle one simple rule for disagreements during a shift.",
  },
] as const;
