// The roadmap's rules: where you are on the road, and how each stop looks.
// Roadmap.tsx draws it; the chapters themselves are chapters.ts.
import { CHAPTERS, nextChapter, type ChapterId } from "./chapters";

/** One short line per chapter: what it is about, never what to do with your money. */
export const CHAPTER_ABOUT: Readonly<Record<ChapterId, string>> = {
  1: "Meet Rosa and see the bank.",
  2: "Open an account and get your card.",
  3: "Pay in cash and print your passbook.",
  4: "Take out cash with your PIN.",
  5: "Pay in a cheque and spot a bad one.",
  6: "Send money, or have your pay go in.",
  7: "See how savings add up.",
  8: "See your credit score and what a loan costs.",
  9: "Deal with a strange text message.",
  10: "Show Mr Hale what you've learned.",
};

/** How the roadmap is showing: opened by you, or by itself after a chapter. */
export type RoadmapView = { kind: "open" } | { kind: "peek"; from: ChapterId };

/** How long it shows itself for after a chapter, and when you set off along it. */
export const PEEK_MS = 3600;
export const PEEK_WALK_MS = 900;

/**
 * The chapter you are on: the one the guide box is leading you to, so the two
 * always agree, or else the first not done. Null when every chapter is done.
 */
export function whereOnRoad(
  done: ReadonlySet<ChapterId>,
  leadingTo: ChapterId | null,
): ChapterId | null {
  if (leadingTo !== null && !done.has(leadingTo)) return leadingTo;
  return nextChapter(done)?.id ?? null;
}

export type StopState = "done" | "here" | "ahead";

export function stopState(
  id: ChapterId,
  done: ReadonlySet<ChapterId>,
  here: ChapterId | null,
): StopState {
  if (done.has(id)) return "done";
  return id === here ? "here" : "ahead";
}

/** Stops in a row. The second row runs back the other way, like a road. */
export const PER_ROW = 5;

/** A stop's square on the road, from 0: which column, which row. */
export function stopAt(id: ChapterId): { col: number; row: number } {
  const row = Math.floor((id - 1) / PER_ROW);
  const along = (id - 1) % PER_ROW;
  return { row, col: row % 2 === 0 ? along : PER_ROW - 1 - along };
}

export const ROAD_ROWS = Math.ceil(CHAPTERS.length / PER_ROW);
