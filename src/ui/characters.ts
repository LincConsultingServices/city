// The character sheet — every person in CEO City, designed once.
//
// Each design is the single source for how someone looks: the conversation
// portrait (ui/Portrait.tsx) draws it large, and the walking figure in the
// world (world/characterArt.ts) draws the same hair, beard, glasses and clothes
// at twelve pixels, via `paletteOf`. Change someone here and they change
// everywhere they appear.
//
// The looks follow the people as they are written: the café's staff in the
// house uniform, Owen in the suit of the one person who does not work in the
// room, the customers in their own clothes; MAISON's seven as PRD_Building_
// MAISON.md §5 describes them (Élise's tape measure and reading glasses, Ines's
// sunglasses pushed into her hair, Hélène dressed one stop cooler than the room).
import type { PersonPalette } from "@/world/characterArt";

export type HairStyle =
  | "short" // a side-parted crop
  | "swept" // neat, combed back from a side part
  | "buzz" // close-cropped
  | "curly"
  | "bun"
  | "ponytail"
  | "long"
  | "bob"
  | "receding" // higher at the temples
  | "wavy" // to the shoulder, parted at the side
  | "afro"
  | "braids" // two plaits, over the shoulders
  | "spiky"
  | "fade"; // tall on top, cut close at the sides

export type Clothes =
  | "uniform" // the café's white shirt and black bib apron
  | "chef" // white double-breasted jacket
  | "suit" // jacket, white shirt, tie
  | "blazer" // jacket over a plain top
  | "tee"
  | "hoodie"
  | "cardigan" // open, over a tee in `accent`
  | "bomber"
  | "coat" // heavy coat with a scarf in `accent`
  | "shirt"; // collared shirt, sleeves rolled

export interface CharacterLook {
  /** Years. Fifty and over shows in the face: lines at the eyes and brow. */
  age?: number;
  skin: number;
  hair: number;
  hairStyle: HairStyle;
  /** Iris colour. Defaults to a warm brown. */
  eyes?: number;
  beard?: "stubble" | "moustache" | "goatee" | "circle" | "short" | "full" | "long";
  clothes: Clothes;
  /** The main garment's colour. */
  top: number;
  /** Second colour: the apron, the tie, the scarf, the tee under a cardigan. */
  accent?: number;
  /** Trousers or skirt, for the walking figure. */
  legs: number;
  /** Frame colour, when they wear glasses. */
  glasses?: number;
  /** Glasses pushed up onto the head rather than worn. */
  glassesUp?: boolean;
  earrings?: "hoops" | "studs";
  freckles?: boolean;
  hat?: "toque" | "cap";
  hatColor?: number;
  /** Sunglasses pushed into the hair. */
  sunglasses?: boolean;
  /** A tape measure around the neck. */
  tapeMeasure?: boolean;
  /**
   * The first three are how somebody looks at rest, and are part of who they
   * are. The rest are how they have just taken something you did.
   */
  expression?:
    | "smile"
    | "grin"
    | "calm"
    | "delighted"
    | "pleased"
    | "neutral"
    | "unsure"
    | "let_down"
    | "upset";
  /** Uses a wheelchair — drawn seated in it, in the world and in portraits. */
  wheelchair?: boolean;
  /**
   * The player's own build, face shape and gender (framework/player/identity.ts).
   * Unset — as for every NPC — draws the rig exactly as it always has been.
   */
  gender?: "male" | "female";
  build?: "slim" | "average" | "broad" | "curvy";
  face?: "oval" | "square" | "angular" | "round" | "heart";
}

export interface CharacterDesign {
  name: string;
  role: string;
  look: CharacterLook;
}

// ── The player ───────────────────────────────────────────────────────────────

export const PLAYER: CharacterDesign = {
  name: "You",
  role: "new in town",
  look: {
    age: 23,
    skin: 0xf0d9b5,
    hair: 0x3b2d23,
    hairStyle: "short",
    eyes: 0x4a6b8a,
    clothes: "bomber",
    top: 0x3d78d8,
    accent: 0x1f3d70,
    legs: 0x2a3350,
    expression: "grin",
  },
};

/** The house uniform's colours: white shirt, black apron, black trousers. */
const UNIFORM_TOP = 0xf4f4f2;
const UNIFORM_APRON = 0x1d1d22;

// ── What the player wears ────────────────────────────────────────────────────

/**
 * The player's wardrobe. Their own clothes on the street and at the interview;
 * the house uniform once they work the counter; a suit once the branch, and then
 * the business, is theirs. The same face throughout — only the clothes change.
 */
export type PlayerOutfit = "casual" | "uniform" | "professional";

/**
 * The player dressed for an outfit. The face, hair and accessories are theirs
 * in every one (framework/player/identity.ts); only the clothes change. At
 * work the cap comes off — the counter has a dress code, and so does a board.
 *
 * `suit` is the colour of their suit once promoted; `tie` the tie on it.
 */
export function dressPlayer(
  look: CharacterLook,
  outfit: PlayerOutfit,
  suit = 0x2f3a4f,
  tie = 0x3d78d8,
): CharacterLook {
  switch (outfit) {
    case "uniform":
      return {
        ...look,
        clothes: "uniform",
        top: UNIFORM_TOP,
        accent: UNIFORM_APRON,
        legs: UNIFORM_APRON,
        hat: undefined,
        hatColor: undefined,
        sunglasses: undefined,
        expression: "smile",
      };
    case "professional":
      return {
        ...look,
        clothes: "suit",
        top: suit,
        accent: tie,
        legs: suit,
        hat: undefined,
        hatColor: undefined,
        sunglasses: undefined,
        expression: "smile",
      };
    default:
      return look;
  }
}

/** The default player in each outfit, for the character gallery. */
export const PLAYER_OUTFITS: Readonly<Record<PlayerOutfit, CharacterDesign>> = {
  casual: PLAYER,
  uniform: { name: "You", role: "on the counter", look: dressPlayer(PLAYER.look, "uniform") },
  professional: {
    name: "You",
    role: "running the business",
    look: dressPlayer(PLAYER.look, "professional"),
  },
};

/** What the player wears for a career role (cafe journey roles; anything else is casual). */
export function playerOutfitFor(role: string | null | undefined): PlayerOutfit {
  switch (role) {
    case "employee":
      return "uniform";
    case "branch_manager":
    case "ceo":
      return "professional";
    default:
      return "casual";
  }
}

// ── The café ─────────────────────────────────────────────────────────────────

export const CAFE_CAST = {
  priya: {
    name: "Priya",
    role: "head barista",
    look: {
      age: 29,
      skin: 0xc98e5a,
      hair: 0x241d18,
      hairStyle: "bun",
      eyes: 0x4a2c18,
      clothes: "uniform",
      top: UNIFORM_TOP,
      accent: UNIFORM_APRON,
      legs: UNIFORM_APRON,
      earrings: "hoops",
      expression: "smile",
    },
  },
  owen: {
    name: "Owen",
    role: "the area manager",
    look: {
      age: 46,
      skin: 0xe8c9a6,
      hair: 0x2a2320,
      hairStyle: "swept",
      eyes: 0x5a4632,
      clothes: "suit",
      top: 0x2b3240,
      accent: 0x7a2a33,
      legs: 0x2b3240,
      expression: "smile",
    },
  },
  tomas: {
    name: "Tomas",
    role: "second barista",
    look: {
      age: 52,
      skin: 0xf0d9b5,
      hair: 0x6a6a6a,
      hairStyle: "buzz",
      eyes: 0x5b7a8c,
      beard: "stubble",
      clothes: "uniform",
      top: UNIFORM_TOP,
      accent: UNIFORM_APRON,
      legs: UNIFORM_APRON,
      expression: "calm",
    },
  },
  marcus: {
    name: "Marcus",
    role: "the regular",
    look: {
      age: 72,
      skin: 0x8d5a3b,
      hair: 0xd8d2c8,
      hairStyle: "receding",
      eyes: 0x3a2618,
      beard: "full",
      clothes: "coat",
      top: 0x5c3a28,
      accent: 0x9c3b30,
      legs: 0x3a3134,
      glasses: 0x6b5a3a,
      expression: "calm",
    },
  },
  nadia: {
    name: "Nadia",
    role: "the commuter",
    look: {
      age: 34,
      skin: 0xe8c9a0,
      hair: 0x201a14,
      hairStyle: "long",
      eyes: 0x3d2a1c,
      clothes: "cardigan",
      top: 0x96453f,
      accent: 0xe8dfd0,
      legs: 0x2c3a45,
      earrings: "studs",
      expression: "smile",
    },
  },
  ray: {
    name: "Ray",
    role: "the food truck",
    look: {
      age: 41,
      skin: 0xd9a066,
      hair: 0x2e2622,
      hairStyle: "curly",
      eyes: 0x3a2618,
      beard: "full",
      clothes: "tee",
      top: 0xc9a227,
      legs: 0x4a4139,
      hat: "cap",
      hatColor: 0x9c3b30,
      expression: "grin",
    },
  },
  ellery: {
    name: "Ellery",
    role: "the office buyer",
    look: {
      age: 38,
      skin: 0xf5e0c4,
      hair: 0x3b2d23,
      hairStyle: "bob",
      eyes: 0x4f6b4a,
      clothes: "blazer",
      top: 0x9fb7bd,
      accent: 0xf4f4f2,
      legs: 0x33415e,
      glasses: 0x2a2a30,
      earrings: "studs",
      freckles: true,
      expression: "calm",
    },
  },
  leela: {
    name: "Leela",
    role: "the architect",
    // A regular who works from the table by the door, laptop open. She uses a
    // wheelchair; that is how she gets about, not who she is.
    look: {
      age: 41,
      skin: 0xa9714b,
      hair: 0x1d1712,
      hairStyle: "long",
      eyes: 0x3a2618,
      clothes: "blazer",
      top: 0x5b4a7a,
      accent: 0xe8dfd0,
      legs: 0x2c2f38,
      glasses: 0x22262e,
      earrings: "studs",
      expression: "smile",
      wheelchair: true,
    },
  },
} as const satisfies Record<string, CharacterDesign>;

export const CAFE_CREW = {
  crew_till: {
    name: "Sam",
    role: "on the till",
    look: {
      age: 22,
      skin: 0xe8c9a0,
      hair: 0x5a3a24,
      hairStyle: "ponytail",
      eyes: 0x4a2c18,
      clothes: "uniform",
      top: UNIFORM_TOP,
      accent: UNIFORM_APRON,
      legs: UNIFORM_APRON,
      freckles: true,
      expression: "smile",
    },
  },
  crew_kitchen: {
    name: "Dev",
    role: "the cook",
    look: {
      age: 31,
      skin: 0x8d5a3b,
      hair: 0x101010,
      hairStyle: "buzz",
      eyes: 0x2a1a10,
      beard: "goatee",
      clothes: "chef",
      top: UNIFORM_TOP,
      accent: UNIFORM_APRON,
      legs: UNIFORM_APRON,
      hat: "toque",
      expression: "grin",
    },
  },
} as const satisfies Record<string, CharacterDesign>;

/** The three who want the café after you (buildings/cafe/candidates.ts). */
export const CAFE_CANDIDATES = {
  candidate_influencer: {
    name: "The Influencer",
    role: "wants the café",
    look: {
      age: 29,
      skin: 0xc98e5a,
      hair: 0x3a1f16,
      hairStyle: "long",
      eyes: 0x3a2618,
      clothes: "bomber",
      top: 0xd987b5,
      accent: 0xf4f0e6,
      legs: 0x2c3a45,
      earrings: "hoops",
      sunglasses: true,
      expression: "grin",
    },
  },
  candidate_manager: {
    name: "Your Branch Manager",
    role: "wants the café",
    look: {
      age: 44,
      skin: 0xe8c9a0,
      hair: 0x4a3a2c,
      hairStyle: "swept",
      eyes: 0x4f6b4a,
      beard: "stubble",
      clothes: "shirt",
      top: 0x5b7389,
      legs: 0x2c2f38,
      expression: "calm",
    },
  },
  candidate_young: {
    name: "The Eighteen-Year-Old",
    role: "wants the café",
    look: {
      age: 18,
      skin: 0x8d5a3b,
      hair: 0x17120e,
      hairStyle: "curly",
      eyes: 0x2a1a10,
      clothes: "hoodie",
      top: 0x5fae6f,
      accent: 0xf4f0e6,
      legs: 0x33415e,
      expression: "smile",
    },
  },
} as const satisfies Record<string, CharacterDesign>;

// ── MAISON ───────────────────────────────────────────────────────────────────

export const MAISON_CAST = {
  elise: {
    name: "Élise",
    role: "head of atelier",
    look: {
      age: 54,
      skin: 0xe8cfb2,
      hair: 0xc9c6bf,
      hairStyle: "bun",
      eyes: 0x5b6b7a,
      clothes: "shirt",
      top: 0x8e9199,
      legs: 0x3f4149,
      glasses: 0x3a3a40,
      glassesUp: true,
      tapeMeasure: true,
      expression: "calm",
    },
  },
  kobby: {
    name: "Kobby",
    role: "junior designer",
    look: {
      age: 26,
      skin: 0x8a5a3c,
      hair: 0x241a14,
      hairStyle: "curly",
      eyes: 0x2a1a10,
      clothes: "bomber",
      top: 0x2f8f86,
      accent: 0xd9a03a,
      legs: 0x2b2f3a,
      earrings: "studs",
      expression: "grin",
    },
  },
  vera: {
    name: "Véra",
    role: "the mentor",
    look: {
      age: 64,
      skin: 0xecd6bc,
      hair: 0xd8d5cf,
      hairStyle: "bob",
      eyes: 0x6a8296,
      clothes: "blazer",
      top: 0x22242a,
      accent: 0x22242a,
      legs: 0x1b1d22,
      earrings: "studs",
      expression: "calm",
    },
  },
  ines: {
    name: "Ines",
    role: "the stylist",
    look: {
      age: 35,
      skin: 0xdfba95,
      hair: 0x2b2119,
      hairStyle: "long",
      eyes: 0x4a2c18,
      clothes: "coat",
      top: 0xbb9b6a,
      accent: 0xe8dfd0,
      legs: 0x35323a,
      sunglasses: true,
      earrings: "hoops",
      expression: "grin",
    },
  },
  helene: {
    name: "Hélène",
    role: "the buyer",
    look: {
      age: 47,
      skin: 0xefd9bd,
      hair: 0x453a30,
      hairStyle: "swept",
      eyes: 0x5b7a8c,
      clothes: "suit",
      top: 0x5a6a80,
      accent: 0xb9c4cf,
      legs: 0x2c333f,
      earrings: "studs",
      expression: "calm",
    },
  },
  dov: {
    name: "Dov",
    role: "the investor",
    look: {
      age: 58,
      skin: 0xe6c9a6,
      hair: 0x5b5148,
      hairStyle: "receding",
      eyes: 0x5a4632,
      beard: "stubble",
      clothes: "cardigan",
      top: 0x7c7466,
      accent: 0xf4f4f2,
      legs: 0x3a352f,
      glasses: 0x5a4632,
      expression: "smile",
    },
  },
  rio: {
    name: "Rio",
    role: "the offer",
    look: {
      age: 33,
      skin: 0xc79a72,
      hair: 0x1d1712,
      hairStyle: "swept",
      eyes: 0x2a1a10,
      beard: "stubble",
      clothes: "shirt",
      top: 0xd9d3c6,
      legs: 0x24262b,
      sunglasses: true,
      expression: "grin",
    },
  },
} as const satisfies Record<string, CharacterDesign>;

// ── Meridian Bank (docs/PRD_Building_Bank.md §6) ─────────────────────────────
// Navy and gold is the house; everyone who works the hall wears some of it, so
// staff read as staff from across the room before anybody says a word.

export const BANK_CAST = {
  rosa: {
    name: "Rosa Calder",
    role: "welcome desk",
    look: {
      age: 31,
      skin: 0xc68b62,
      hair: 0x2b1d16,
      hairStyle: "ponytail",
      eyes: 0x3b2618,
      clothes: "blazer",
      top: 0x26385f,
      accent: 0xd8b25c,
      legs: 0x1e2433,
      earrings: "studs",
      expression: "smile",
      gender: "female",
    },
  },
  daniel: {
    name: "Daniel Osei",
    role: "accounts officer",
    look: {
      age: 38,
      skin: 0x6b4330,
      hair: 0x1a1410,
      hairStyle: "buzz",
      eyes: 0x24160e,
      clothes: "suit",
      top: 0x2c3e66,
      accent: 0xb8862f,
      legs: 0x2c3e66,
      glasses: 0x26262b,
      expression: "calm",
      gender: "male",
    },
  },
  mei: {
    name: "Mei Lin",
    role: "teller, window 1",
    look: {
      age: 27,
      skin: 0xf0d3b4,
      hair: 0x161210,
      hairStyle: "bob",
      eyes: 0x2a1a12,
      clothes: "blazer",
      top: 0x26385f,
      accent: 0xf4f1ea,
      legs: 0x1e2433,
      expression: "smile",
      gender: "female",
    },
  },
  omar: {
    name: "Omar Yusuf",
    role: "teller, window 2",
    look: {
      age: 45,
      skin: 0xa8714c,
      hair: 0x2a2420,
      hairStyle: "receding",
      beard: "full",
      eyes: 0x2a1a10,
      clothes: "shirt",
      top: 0xbcd0e6,
      legs: 0x3a3f4a,
      expression: "calm",
      gender: "male",
    },
  },
  farah: {
    name: "Farah Siddiqui",
    role: "savings officer",
    look: {
      age: 34,
      skin: 0xb57d56,
      hair: 0x1b1310,
      hairStyle: "long",
      eyes: 0x2a1a10,
      clothes: "cardigan",
      top: 0x5f8a6b,
      accent: 0xf2efe6,
      legs: 0x2c2c34,
      earrings: "hoops",
      expression: "smile",
      gender: "female",
    },
  },
  sofia: {
    name: "Sofia Reyes",
    role: "loans officer",
    look: {
      age: 41,
      skin: 0xd9a77e,
      hair: 0x4a2c1c,
      hairStyle: "bun",
      eyes: 0x3a2414,
      clothes: "blazer",
      top: 0x7a2e3b,
      accent: 0xf0e8dc,
      legs: 0x262630,
      glasses: 0x5a3a2a,
      expression: "calm",
      gender: "female",
    },
  },
  gregory: {
    name: "Gregory Hale",
    role: "branch manager",
    look: {
      age: 58,
      skin: 0xeac8a8,
      hair: 0xbdbab3,
      hairStyle: "swept",
      eyes: 0x4a5a6a,
      clothes: "suit",
      top: 0x1f2a44,
      accent: 0x8a1c2b,
      legs: 0x1f2a44,
      glasses: 0x8a7a5a,
      expression: "calm",
      gender: "male",
    },
  },
  ben: {
    name: "Ben Carter",
    role: "security guard",
    look: {
      age: 50,
      skin: 0x8d5a3b,
      hair: 0x141210,
      hairStyle: "buzz",
      eyes: 0x24160e,
      clothes: "blazer",
      top: 0x1c1f27,
      accent: 0x3b3f48,
      legs: 0x1c1f27,
      hat: "cap",
      hatColor: 0x1c1f27,
      expression: "calm",
      gender: "male",
    },
  },
} as const satisfies Record<string, CharacterDesign>;

// ── The city's people ────────────────────────────────────────────────────────

/**
 * Customers and passers-by: their own clothes, a spread of looks, so a queue of
 * four never reads as four copies of one person. Also used, in order, for the
 * city's pedestrians.
 */
export const CROWD: readonly CharacterLook[] = [
  {
    skin: 0xf0d9b5,
    hair: 0x241d18,
    hairStyle: "short",
    clothes: "tee",
    top: 0xc95f4e,
    legs: 0x33415e,
  },
  {
    skin: 0xc98e5a,
    hair: 0x101010,
    hairStyle: "ponytail",
    clothes: "hoodie",
    top: 0x5fae6f,
    accent: 0x3d7a4c,
    legs: 0x4a4139,
    earrings: "studs",
  },
  {
    skin: 0x8d5a3b,
    hair: 0x201a14,
    hairStyle: "curly",
    clothes: "tee",
    top: 0xe2be78,
    legs: 0x2f3a52,
    beard: "stubble",
  },
  {
    skin: 0xf5e0c4,
    hair: 0x8a4b2c,
    hairStyle: "long",
    clothes: "cardigan",
    top: 0x8a6fd1,
    accent: 0xe8dfd0,
    legs: 0x3a3a3a,
    freckles: true,
  },
  {
    skin: 0xd9a066,
    hair: 0x2e2622,
    hairStyle: "short",
    clothes: "bomber",
    top: 0x4aa3c7,
    accent: 0x2a5f78,
    legs: 0x584a68,
    glasses: 0x2a2a30,
  },
  {
    skin: 0xf0d9b5,
    hair: 0xd8c15a,
    hairStyle: "bob",
    clothes: "hoodie",
    top: 0xd987b5,
    accent: 0xa85f86,
    legs: 0x2c3a45,
  },
  {
    skin: 0xa9714b,
    hair: 0x30281f,
    hairStyle: "buzz",
    clothes: "shirt",
    top: 0x6f8f9c,
    legs: 0x2f2f38,
    beard: "goatee",
  },
  {
    skin: 0xe8c9a0,
    hair: 0x5a5a5a,
    hairStyle: "receding",
    clothes: "coat",
    top: 0xf0954f,
    accent: 0x40506e,
    legs: 0x40506e,
    glasses: 0x6b5a3a,
    beard: "full",
  },
  // Out and about in a wheelchair. Kept out of the café's customers, whose
  // routine ends in sitting down on a café chair (customersView.ts).
  {
    skin: 0xd9a066,
    hair: 0x2e2622,
    hairStyle: "short",
    clothes: "hoodie",
    top: 0x4aa3c7,
    accent: 0x2a5f78,
    legs: 0x2f3a52,
    beard: "stubble",
    wheelchair: true,
  },
];

// ── Into the walking figure ──────────────────────────────────────────────────

/** The world rig's palette for a design: the same person at twelve pixels. */
export function paletteOf(look: CharacterLook): PersonPalette {
  const outfit =
    look.clothes === "uniform"
      ? "uniform"
      : look.clothes === "chef"
        ? "chef"
        : look.clothes === "suit"
          ? "suit"
          : "casual";
  return {
    shirt: look.top,
    legs: look.legs,
    skin: look.skin,
    hair: look.hair,
    outfit,
    accent: look.accent,
    hairStyle: look.hairStyle,
    beard: look.beard !== undefined && look.beard !== "stubble",
    beardShape:
      look.beard === "moustache" || look.beard === "long"
        ? look.beard
        : look.beard === "goatee" || look.beard === "circle"
          ? "chin"
          : undefined,
    glasses: look.glasses !== undefined && !look.glassesUp,
    wheelchair: look.wheelchair || undefined,
  };
}
