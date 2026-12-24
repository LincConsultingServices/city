// The three people who want the café, and the interview you give them.
//
// You are the one asking. All three come in and stand at your table; you put
// the same question to each, each answers in their own words, and then you say
// whose answer you back. Only when both questions are done do you choose who
// gets it.
//
// The answers are the lettered lines the scene already ships (journey.ts), and
// the letter you back is what goes on the wire, so a decision here is recorded
// exactly like any other. This file only says who speaks which line, and where
// everybody stands. It says nothing about which is better, and must not.
import { create } from "zustand";
import type { Cell } from "@/lib/pathfinding";
import type { Cardinal } from "@/world/assets";
import type { PersonPalette } from "@/world/characterArt";
import { presentationOrder } from "@/lib/decisionTree";
import { CAFE_CANDIDATES, paletteOf } from "@/ui/characters";
import { DOOR } from "./customers";
import type { Scene, Stage, Successor } from "./journey";
import type { Speaker } from "./Sheet";

/** What the room is told once all three are standing at the table. */
export const CANDIDATES_HERE = "candidates";

/** Successor key → who they are. */
const WHO: Readonly<Record<string, keyof typeof CAFE_CANDIDATES>> = {
  a: "candidate_influencer",
  b: "candidate_manager",
  c: "candidate_young",
};

/** Scene → the letter of the answer each successor gives to it. */
const SAYS: Readonly<Record<string, Readonly<Record<string, string>>>> = {
  "cafe.succession.q1": { a: "b", b: "a", c: "c" },
  "cafe.succession.q2": { a: "a", b: "b", c: "c" },
};

/** In a row across the table from you, up the room a little, clear of the box. */
const STAND: Readonly<Record<string, Cell>> = {
  a: { x: 7, y: 4 },
  b: { x: 8, y: 4 },
  c: { x: 9, y: 4 },
};

/** Seconds between one coming in through the door and the next. */
export const FOLLOW_S = 0.9;

export interface CandidatePost {
  who: string;
  at: Cell;
  face: Cardinal;
  cross: boolean;
  talking: boolean;
}

/** One answer to a question: who gives it, and the letter it is recorded as. */
export interface CandidateAnswer {
  candidate: Successor;
  letter: string;
  text: string;
}

/** True for a scene the candidates answer rather than you. */
export const isInterview = (unitId: string | undefined): boolean => !!unitId && unitId in SAYS;

/** The three answers to a question, in the order you hear them. */
export function answersTo(stage: Stage, scene: Scene): CandidateAnswer[] {
  const says = SAYS[scene.unitId];
  if (!says) return [];
  const all = (stage.successors ?? []).map((candidate) => ({
    id: candidate.key,
    candidate,
    letter: says[candidate.key],
    text: scene.choices?.[says[candidate.key]] ?? "",
  }));
  return presentationOrder(scene.unitId, [], all).map(({ candidate, letter, text }) => ({
    candidate,
    letter,
    text,
  }));
}

/** Whoever gave the answer recorded as `letter`. */
export function whoSaid(stage: Stage, unitId: string, letter: string): Successor | null {
  const key = Object.entries(SAYS[unitId] ?? {}).find(([, l]) => l === letter)?.[0];
  return stage.successors?.find((c) => c.key === key) ?? null;
}

/** A candidate as the talking box shows them. */
export function candidateSpeaker(c: Successor): Speaker {
  const id = WHO[c.key];
  return { id, name: c.name, look: CAFE_CANDIDATES[id].look };
}

/** A candidate as the room draws them: in from the street, and back out to it. */
export function candidatePerson(id: string): { palette: PersonPalette; home: Cell } | null {
  const design = CAFE_CANDIDATES[id as keyof typeof CAFE_CANDIDATES];
  return design ? { palette: paletteOf(design.look), home: DOOR } : null;
}

/** Where they stand, `seconds` after you asked for them: they come in one by one. */
export function candidatePosts(seconds: number, speaking: string | null): CandidatePost[] {
  return Object.keys(WHO)
    .slice(0, 1 + Math.floor(seconds / FOLLOW_S))
    .map((key) => ({
      who: WHO[key],
      at: STAND[key],
      face: "S" as const,
      cross: false,
      talking: key === speaking,
    }));
}

/** How many stand at the table when everybody is in. */
export const CANDIDATE_COUNT = Object.keys(WHO).length;

// ── Where the interview has got to ───────────────────────────────────────────

interface InterviewState {
  /** The question being put to them. */
  unitId: string | null;
  /** 0 before you ask it; then who is answering, from 1; past the last, it is yours. */
  step: number;
}

export const useInterview = create<InterviewState>(() => ({ unitId: null, step: 0 }));

/** How far into `unitId` you are. A new question starts from the asking. */
export const interviewStep = (s: InterviewState, unitId: string): number =>
  s.unitId === unitId ? s.step : 0;

/** Ask it, or hear from the next one. */
export function nextAnswer(unitId: string): void {
  useInterview.setState((s) => ({ unitId, step: interviewStep(s, unitId) + 1 }));
}

export function resetInterview(): void {
  useInterview.setState({ unitId: null, step: 0 });
}

/** The key of whoever is answering now, for the bubble over their head. */
export function speakingNow(stage: Stage, scene: Scene | undefined): string | null {
  if (!scene) return null;
  const step = interviewStep(useInterview.getState(), scene.unitId);
  return answersTo(stage, scene)[step - 1]?.candidate.key ?? null;
}
