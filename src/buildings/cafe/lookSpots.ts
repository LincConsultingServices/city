// Things in the room you can stop and read.
//
// Owen says to take a look around before the interview, and until now there
// was nothing to look *at*: people to talk to, and walls. These are the two
// things a customer actually reads in a café — the menu over the till and the
// community noticeboard by the door — and what is on them follows the room's
// state, so a board Priya rewrote mid-career says so when you read it.
//
// Pure: where you stand to read each one, and what it says. Interior.tsx shows
// it in the room's own box.
import type { Cell } from "@/lib/pathfinding";
import type { World } from "./world";

export type LookId = "menu" | "noticeboard";

export interface LookSpot {
  id: LookId;
  /** The prompt pill: "read the menu". */
  prompt: string;
  title: string;
  /** True when you are standing where you can read it. */
  near: (c: Cell) => boolean;
}

export const LOOK_SPOTS: readonly LookSpot[] = [
  {
    id: "menu",
    prompt: "read the menu",
    title: "The menu",
    // The boards hang over the till; you read them from the queue in front of it.
    near: (c) => c.y === 3 && c.x >= 1 && c.x <= 3,
  },
  {
    id: "noticeboard",
    prompt: "look at the noticeboard",
    title: "The noticeboard",
    // On the left wall, where the lane from the door passes it.
    near: (c) => c.x === 1 && Math.abs(c.y - 4) <= 1,
  },
];

/** The spot you can read from `cell`, if any. */
export function lookAt(cell: Cell): LookSpot | null {
  return LOOK_SPOTS.find((s) => s.near(cell)) ?? null;
}

export interface Reading {
  title: string;
  /** One line each: an item and its price, or a notice. */
  lines: { text: string; detail?: string }[];
  /** A short aside under the list, in the room's voice. */
  note?: string;
}

const MENU: Reading["lines"] = [
  { text: "Espresso", detail: "$2.50" },
  { text: "Flat white", detail: "$3.40" },
  { text: "Cappuccino", detail: "$3.40" },
  { text: "Latte", detail: "$3.60" },
  { text: "Pot of tea", detail: "$2.20" },
  { text: "Pastries", detail: "from $2.80" },
  { text: "Toasted sandwich", detail: "$5.50" },
];

/** What the chalkboard adds, in Priya's hand, as the career rewrites it. */
const CHALK: Partial<Record<World["chalkboard"], Reading["lines"][number]>> = {
  oat_asked: { text: "Plant milks?", detail: "ask at the till" },
  oat: { text: "Oat milk", detail: "+40¢" },
  oat_plus: { text: "Oat or almond milk", detail: "+40¢" },
  plant_full: { text: "Oat, almond or soy milk", detail: "+40¢" },
  iced: { text: "Iced latte", detail: "$3.90" },
  iced_renamed: { text: "Cold-brew latte (new name, same drink)", detail: "$3.90" },
  combo: { text: "Coffee + pastry", detail: "$5.50" },
  app: { text: "Now on the delivery app", detail: "" },
  direct: { text: "Order ahead — call the café", detail: "" },
  beans_story: { text: "Beans roasted down the road by our roaster", detail: "" },
};

/** What is on a spot right now. */
export function readingFor(id: LookId, world: World): Reading {
  if (id === "menu") {
    const extra = CHALK[world.chalkboard];
    return {
      title: "The menu",
      lines: extra ? [...MENU, extra] : MENU,
      note:
        world.chalkboard === "base"
          ? "Chalked up in Priya's handwriting. Nothing's been rubbed out yet."
          : "Priya has chalked something new at the bottom.",
    };
  }
  const notices: Reading["lines"] = [
    { text: "We're hiring — ask for Owen" },
    { text: "Open 7am – 6pm, every day" },
    { text: "Lost: grey scarf. It's behind the till" },
    { text: "Yoga in the park — Sundays, 9am, bring a mat" },
    { text: "Open mic, first Friday of the month" },
  ];
  if (world.board === "app_card") notices.push({ text: "A card: “Order us on the delivery app”" });
  if (world.board === "direct_card")
    notices.push({ text: "A card: “Order direct — call us and skip the app”" });
  return {
    title: "The noticeboard",
    lines: notices,
    note: "Pinned three deep. Some of these have been up a while.",
  };
}
