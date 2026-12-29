// How whoever is in front of you takes what you just chose: the look on their
// face, and the one line they say.
//
// A face says how somebody FEELS, in the moment. It is not a mark. People are
// pleased by the easy answer and unsure about the careful one, as they are in
// life, and what came of it is told underneath in its own words. So the happiest
// face must never be a way to find the best-paid answer; the server, which is
// the only place that knows which that is, tests it (journeykeys_test.go).
//
// The Level 1 and Level 2 lines are also in the server's copy of the content,
// because whoever writes what happened next has to know how it was taken.
// scripts/check_journey_mirror.mjs keeps the two the same.
import type { CharacterLook } from "@/ui/characters";

/** The faces there are, unhappiest first. */
export const MOODS = ["upset", "let_down", "unsure", "calm", "pleased", "delighted"] as const;
export type Mood = (typeof MOODS)[number];

export interface Reaction {
  mood: Mood;
  /** What they say, in their own words. A generated beat has a face and no line. */
  says?: string;
  /** Cast or crew id, when it is not simply whoever asked. */
  who?: string;
}

/** The face as a word: "Nadia looks pleased". */
export const MOOD_WORD: Readonly<Record<Mood, string>> = {
  upset: "upset",
  let_down: "let down",
  unsure: "unsure",
  calm: "calm",
  pleased: "pleased",
  delighted: "delighted",
};

/** Whatever the server sent, as a face: calm when it sent none we can draw. */
export const moodOf = (m: string | null | undefined): Mood =>
  MOODS.find((known) => known === m) ?? "calm";

/** The same person, pulling that face. */
export const withMood = (look: CharacterLook, mood: Mood): CharacterLook => ({
  ...look,
  // "calm" at rest is a small smile. Taking something calmly is a straight face.
  expression: mood === "calm" ? "neutral" : mood,
});

type Trio = Readonly<Record<"a" | "b" | "c", Reaction>>;

// ── Levels 1 and 2: by scene, then letter ────────────────────────────────────

const SCENES: Readonly<Record<string, Trio>> = {
  "cafe.l1.s1": {
    a: { mood: "pleased", says: "Oh, thanks for passing it on." },
    b: { mood: "calm", says: "Soy's fine. Thanks." },
    c: { mood: "pleased", says: "Every visit, honestly. Nobody's asked me that before." },
  },
  "cafe.l1.s2": {
    a: { mood: "calm", says: "Right. That's the one I ordered." },
    b: { mood: "delighted", says: "Oh, you didn't have to do that. Thank you!" },
    c: { mood: "pleased", says: "No harm done. Thanks for sorting it out." },
  },
  "cafe.l1.s3": {
    a: { mood: "delighted", says: "You're a lifesaver. Thank you." },
    b: { mood: "let_down", says: "Okay. I understand. Goodnight." },
    c: { mood: "delighted", says: "Really? Thank you so much." },
  },
  "cafe.l1.s4": {
    a: { mood: "pleased", says: "Well, thanks for saying so." },
    b: { mood: "calm", says: "Good. Somebody should tell them." },
    c: { mood: "pleased", says: "You're timing it? Well, that's new." },
  },
  "cafe.l2.s1": {
    a: { mood: "pleased", says: "The school run moved. Fifteen minutes would sort it." },
    b: { mood: "calm", says: "It's the bus as well. Have a look at the times." },
    c: { mood: "let_down", says: "Right. It won't happen again." },
  },
  "cafe.l2.s2": {
    a: { mood: "upset", says: "Fine. I'll get back to it.", who: "tomas" },
    b: {
      mood: "pleased",
      says: "I didn't know his griddle was full. We're all right now.",
      who: "tomas",
    },
    c: {
      mood: "calm",
      says: "Flag it, park it, finish the rush. I can live with that.",
      who: "tomas",
    },
  },
  "cafe.l2.s3": {
    a: { mood: "pleased", says: "Oh. Thanks!" },
    b: { mood: "delighted", says: "It was nothing, really. But thank you." },
    c: { mood: "pleased", says: "Thanks. It'd be nice if everyone got that." },
  },
  "cafe.l2.s4": {
    a: { mood: "unsure", says: "Sure. We'll get through it." },
    b: { mood: "pleased", says: "It's the back-to-back weekends. That's the bit that hurts." },
    c: { mood: "pleased", says: "The whole season, up front? I can plan around that." },
  },
  // The interviews you give: whoever's answer you backed. They have had their
  // say already, so there is only the face.
  "cafe.succession.q1": {
    a: { mood: "calm" },
    b: { mood: "pleased" },
    c: { mood: "delighted" },
  },
  "cafe.succession.q2": {
    a: { mood: "pleased" },
    b: { mood: "calm" },
    c: { mood: "pleased" },
  },
};

// ── Level 3: by business scene, then the path taken through it ───────────────

const TREES: Readonly<Record<string, Readonly<Record<string, Reaction>>>> = {
  "C2-SCA-01": {
    a: { who: "priya", mood: "pleased", says: "Sweet. They all said sweet. I can fix sweet." },
    b: { who: "priya", mood: "unsure", says: "Four again today. I'm just saying." },
    c: { who: "priya", mood: "calm", says: "Seven a day. Well, it's a number." },
    "a.a": { who: "priya", mood: "pleased", says: "It's selling. I'll take that." },
    "a.b": { who: "priya", mood: "pleased", says: "The cortado was a spelling problem? Ha." },
    "a.c": { who: "priya", mood: "calm", says: "It's on the inside of the cupboard door." },
    "b.a": { who: "priya", mood: "let_down", says: "Another month. Okay. You're the boss." },
    "b.b": { who: "priya", mood: "calm", says: "It's off the board. Nobody's asked about it." },
    "b.c": { who: "priya", mood: "delighted", says: "Thanks for saying that. I backed it too." },
    "c.a": { who: "priya", mood: "calm", says: "Another week of counting, then." },
    "c.b": { who: "priya", mood: "pleased", says: "Seven a day. I won't argue with that." },
    "c.c": { who: "priya", mood: "pleased", says: "One change at a time. I'll rule the docket." },
  },
  "C3-SCA-01": {
    a: { who: "ray", mood: "delighted", says: "Deal! You won't know this street on Saturday." },
    b: { who: "ray", mood: "calm", says: "No problem. I'll find somewhere." },
    c: { who: "ray", mood: "pleased", says: "A month, and then we talk. Fair enough." },
    "a.a": { who: "ray", mood: "pleased", says: "Go on, then. I'd have asked for the same." },
    "a.b": { who: "ray", mood: "delighted", says: "That's the spirit. See you Saturday!" },
    "a.c": { who: "ray", mood: "calm", says: "Coffee first? Worth a try." },
    "b.a": { who: "ray", mood: "pleased", says: "Saturdays are gone. I could do you a Thursday." },
    "b.b": { who: "priya", mood: "unsure", says: "It's quiet in here. Some of them like it." },
    "b.c": { who: "priya", mood: "pleased", says: "The long table, and papers from ten. Nice." },
    "c.a": { who: "ray", mood: "pleased", says: "Same again, then. Suits me." },
    "c.b": { who: "ray", mood: "calm", says: "That's what we agreed. No hard feelings." },
    "c.c": { who: "ray", mood: "unsure", says: "A number? All right. Write it down." },
  },
  "C4-SCA-01": {
    a: { who: "tomas", mood: "delighted", says: "Look at that machine. It's beautiful!" },
    b: { who: "priya", mood: "delighted", says: "The loyalty cards? Finally!" },
    c: { who: "tomas", mood: "unsure", says: "Not very exciting, is it? But okay." },
    "a.a": { who: "priya", mood: "unsure", says: "Eleven weeks. Let me see what we can cut." },
    "a.b": { who: "priya", mood: "unsure", says: "If you say so. I'll keep an eye on the rota." },
    "a.c": { who: "priya", mood: "pleased", says: "The window? I've wanted that fixed for ages." },
    "b.a": { who: "priya", mood: "delighted", says: "Double stamps! They're going to love that." },
    "b.b": { who: "priya", mood: "calm", says: "So we leave the cards alone. Fine by me." },
    "b.c": { who: "tomas", mood: "calm", says: "Mondays are dead anyway." },
    "c.a": { who: "tomas", mood: "calm", says: "Another month, then. Let's see." },
    "c.b": { who: "tomas", mood: "unsure", says: "We're a third short. At least we know." },
    "c.c": { who: "tomas", mood: "calm", says: "Back in the tin it goes." },
  },
  "C9-SCA-01": {
    a: { who: "marcus", mood: "pleased", says: "Cheaper? I won't say no to that." },
    b: { who: "marcus", mood: "pleased", says: "You want to know why I come in? Sit down." },
    c: { who: "priya", mood: "unsure", says: "So it's good, and it's fast. Now what?" },
    "a.a": { who: "marcus", mood: "delighted", says: "A dollar off? I'll have two!" },
    "a.b": { who: "priya", mood: "pleased", says: "One line under the menu. I can do that." },
    "a.c": { who: "priya", mood: "unsure", says: "Five weeks is a long time to wait." },
    "b.a": { who: "marcus", mood: "delighted", says: "Another big table! Now you're talking." },
    "b.b": { who: "marcus", mood: "calm", says: "Well. You did ask." },
    "b.c": {
      who: "marcus",
      mood: "unsure",
      says: "The chairs? Somebody complained about the chairs?",
    },
    "c.a": { who: "priya", mood: "pleased", says: "It looks lovely out there in the sun." },
    "c.b": { who: "priya", mood: "unsure", says: "So we sit tight. And if it doesn't rain?" },
    "c.c": { who: "marcus", mood: "delighted", says: "A stool by the window. That'll do me." },
  },
};

/** The scripted third question of each business scene, by option id. */
const THIRD: Readonly<Record<string, Reaction>> = {
  o_c2a: { who: "priya", mood: "calm", says: "The old way, just for her. Fine." },
  o_c2b: { who: "priya", mood: "pleased", says: "So what they hated is what she loves." },
  o_c2c: { who: "priya", mood: "pleased", says: "Side by side. I like a race." },
  o_c3a: { who: "ray", mood: "delighted", says: "Sunday it is!" },
  o_c3b: { who: "ray", mood: "let_down", says: "A date. Fine. But I'd hoped for a yes." },
  o_c3c: { who: "ray", mood: "pleased", says: "New deal, same crowd. Go on, then." },
  o_c4a: { who: "tomas", mood: "pleased", says: "It's running again. That's all I ask." },
  o_c4b: { who: "tomas", mood: "unsure", says: "Four things? I only wanted one part." },
  o_c4c: { who: "tomas", mood: "calm", says: "Seven careful weeks, then." },
  o_c9a: { who: "priya", mood: "pleased", says: "Forty-one cards in a week. My hand hurts." },
  o_c9b: { who: "priya", mood: "unsure", says: "A month of empty mornings? If you're sure." },
  o_c9c: { who: "priya", mood: "pleased", says: "You went over there? What's she like?" },
};

export const reactionToScene = (unitId: string, letter: string): Reaction | null =>
  (SCENES[unitId] as Readonly<Record<string, Reaction>> | undefined)?.[letter] ?? null;

/** `path` is the first letter alone, or both: "a", then "a.c". */
export const reactionToTree = (activityId: string, path: string): Reaction | null =>
  TREES[activityId]?.[path] ?? null;

export const reactionToThird = (optionId: string): Reaction | null => THIRD[optionId] ?? null;

// ── Handing it over ──────────────────────────────────────────────────────────

/** Each candidate, chosen and not. What it says is what they do, not whether you were right. */
export const HANDOVER: Readonly<
  Record<string, { chosen: Reaction & { says: string }; line: string; passedOver: Reaction }>
> = {
  a: {
    chosen: { mood: "delighted", says: "Really? Can I tell people?" },
    line: "You give her the keys. She takes a photo of them before they go in her bag.",
    passedOver: { mood: "calm", says: "Well, you know where to find me." },
  },
  b: {
    chosen: { mood: "pleased", says: "Five years I've waited to hear that. Thank you." },
    line: "You give him the keys. He already has a set, so he gives you those instead.",
    passedOver: { mood: "upset", says: "After five years. Right." },
  },
  c: {
    chosen: { mood: "delighted", says: "Me? I'll start tomorrow. I'll start now!" },
    line: "You give him the keys. He rings his mother before he has reached the door.",
    passedOver: { mood: "let_down", says: "Oh. Okay. Thanks for seeing me." },
  },
};
