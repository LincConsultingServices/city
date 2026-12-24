// The food truck decision (cafe.l3.s2), played outdoors: what is said, and by
// whom. Which step you are on and where it happens is framework/city/foodTruck.
//
// The decision itself is untouched. It is the authored tree in trees.ts, the
// same two letters go to the server, and the third beat is the one every CEO
// scene has. What is here is the ground between them: things to look at, and a
// Saturday to work. None of it is scored, and none of it says which answer is
// the good one — a notice reads the same to somebody about to say yes and to
// somebody about to say no.
import type { Cell } from "@/lib/pathfinding";
import { CROWD } from "@/ui/characters";
import {
  stepWith,
  truckStep,
  type TruckPlace,
  type TruckSave,
  type TruckTask,
} from "@/framework/city/foodTruck";
import type { Speaker } from "./Sheet";

export const TRUCK_UNIT = "cafe.l3.s2";

/**
 * Where Priya waits for you when the truck brings you back indoors: at the
 * counter, not on her round, so the place you are sent to is where she is.
 */
export const PRIYA_WAITS = {
  who: "priya",
  at: { x: 6, y: 1 } as Cell,
  face: "S" as const,
  cross: false,
};
/** The customer side of the counter, across from her. */
export const PRIYA_FROM: Cell = { x: 6, y: 3 };

export const nearPriya = (c: Cell): boolean =>
  Math.abs(c.x - PRIYA_WAITS.at.x) + Math.abs(c.y - PRIYA_WAITS.at.y) <= 2;

/** Ray, at your table, before you have seen the truck. */
export const PITCH = {
  line: "I've got a food truck, and I'd like to park it outside here at weekends, starting this Saturday. Your crowd, my chips. I need an answer by tomorrow. It's out there now, so come and look at it before you say anything.",
  ok: "I'll come out and look",
};

export interface Notice {
  title: string;
  lines: readonly { text: string; detail?: string }[];
  note?: string;
}

/** What there is to read round the truck, before you answer him. */
export const NOTICES: Readonly<Record<"menu" | "cab", Notice>> = {
  menu: {
    title: "Ray's menu",
    lines: [
      { text: "Chips", detail: "$4" },
      { text: "Loaded chips", detail: "$7" },
      { text: "Toastie", detail: "$6" },
      { text: "Can of drink", detail: "$2" },
    ],
    note: "No coffee and no cakes. There's a space at the bottom where something has been rubbed out.",
  },
  cab: {
    title: "The card in the cab window",
    lines: [
      { text: "Monday to Friday", detail: "Market square" },
      { text: "Saturday", detail: "Free" },
      { text: "Sunday", detail: "Free" },
    ],
    note: "From here to your door there's room for about a dozen people. Any more would stand across your window.",
  },
};

const inQueue = (n: number): Speaker => ({
  name: "Customer",
  role: "in the queue",
  look: CROWD[n % CROWD.length],
});

export interface Talk {
  speaker: "ray" | "priya" | Speaker;
  line: string;
  ok: string;
}

/** The errands of the first Saturday, by which way you answered him. */
export function talksFor(task: TruckTask, seed: string | undefined): readonly Talk[] {
  switch (task) {
    case "order":
      return [
        {
          speaker: "ray",
          line: "There you are. I've two here asking for flat whites, and I don't do coffee. Can you bring them out?",
          ok: "I'll get them",
        },
      ];
    case "tray":
      return [
        {
          speaker: "priya",
          line:
            seed === "a"
              ? "Two flat whites, for outside. That's the first coffee anybody out there has asked for since ten."
              : "Two flat whites, for outside. It's been like this since nine. Neither of us has had a break yet.",
          ok: "Take the tray",
        },
      ];
    case "deliver":
      return [
        {
          speaker: inQueue(2),
          line:
            seed === "a"
              ? "Oh, lovely. I didn't know the coffee was from in there. I thought it was all one thing."
              : "Oh, lovely. Do I pay you or him? Nobody seems to know.",
          ok: "Hand it over",
        },
        {
          speaker: inQueue(5),
          line:
            seed === "a"
              ? "Thanks. My lot only want chips, so I'll drink it while I wait."
              : "Thanks. I come past here every day, and I've never been inside. Is it nice?",
          ok: "Hand it over",
        },
      ];
    case "queue":
      return [
        {
          speaker: inQueue(2),
          line: "I was on my way to the café, to be honest. Then I smelled the chips.",
          ok: "Fair enough",
        },
        {
          speaker: inQueue(5),
          line: "Ten minutes, he says. I don't mind. It's a nice day for it.",
          ok: "Leave them to it",
        },
      ];
  }
}

/** What Ray says when there is nothing to settle. A plain rotation, like the cast's. */
export const RAY_SMALL_TALK: readonly string[] = [
  "Ray: “All right? Chips are on if you want some.”",
  "Ray: “Mind the step. It's caught me twice today.”",
  "Ray: “Same fryer eleven years. She's older than some of the customers.”",
];

/** What you overhear while they wait: about the wait, and never about you. */
export const QUEUE_REMARKS: readonly string[] = [
  "In the queue: “Is this the end of the line?”",
  "In the queue: “Is it always this slow?”",
  "In the queue: “I've got a bus at quarter past.”",
  "Ray: “Bear with us, folks. Coffees are on their way.”",
];
/** The first is heard after this long, and the rest this far apart. */
export const REMARK_EVERY_MS = 20_000;

/** How many remarks are due by now. */
export const remarksDue = (waitingSince: number | null, now = Date.now()): number =>
  waitingSince === null
    ? 0
    : Math.min(QUEUE_REMARKS.length, Math.floor((now - waitingSince) / REMARK_EVERY_MS));

/** What pressing E does at each place on the street. */
export function streetPrompt(place: TruckPlace, save: TruckSave | null): string {
  const step = truckStep(save);
  switch (place) {
    case "menu":
      return "read the menu";
    case "cab":
      return "look at the card in the window";
    case "queue":
      return step === "deliver" ? "hand out the coffees" : "talk to the queue";
    case "ray":
      return "talk to Ray";
    case "hatch":
      return step === "look" ? "give Ray your answer" : "talk to Ray";
  }
}

/** The line under the scene's title while you are indoors and the step is not. */
export function indoorNote(save: TruckSave | null): string | null {
  switch (truckStep(save)) {
    case "look":
      return "Ray's truck is outside. Go out and look at it.";
    case "order":
      return "It's Saturday, and Ray's truck is open. Go out to the hatch.";
    case "tray":
      return "Priya has the two flat whites. Get them from her.";
    case "deliver":
      return "Take the coffees out to the queue.";
    case "queue":
      return "Ray's truck is across the road. Go out and see.";
    case "follow":
      return stepWith(save) === "priya"
        ? "Priya wants a word."
        : "Ray wants a word at his hatch, outside.";
    case "later":
      return stepWith(save) === "ray"
        ? "Ray is outside the café. Go and see what he wants."
        : "Ray has something to ask. He's at his hatch, outside.";
    default:
      return null;
  }
}
