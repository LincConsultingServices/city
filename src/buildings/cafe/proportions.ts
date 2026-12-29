// How big things are next to a person.
//
// Everybody in the city is drawn to one rig (world/characterArt.ts): 38px tall,
// with their shoulders at 25 and 9px of leg. That is the ruler. The room used to
// be measured against its floor tiles instead, so the chairs were three people
// wide, the counter was as tall as the barista, and anyone who sat down needed
// legs they do not have. Furniture is sized to the person, never the other way.
import type { SeatStyle } from "./room";

/** The rig, in pixels. */
export const PERSON = { height: 38, shoulder: 25, leg: 9, width: 14 } as const;

/** To the top of each seat's cushion: a little under the length of a leg. */
export const SEAT_TOP: Record<SeatStyle, number> = { cafe: 8, armchair: 7 };
/** Half the width of each seat, in cells. */
export const SEAT_HALF: Record<SeatStyle, number> = { cafe: 0.125, armchair: 0.2 };
/**
 * How far each seat is pulled in toward its table, in cells. The chair and the
 * table are on neighbouring cells, and a cell is five people wide.
 */
export const SEAT_IN: Record<SeatStyle, number> = { cafe: 0.24, armchair: 0.16 };

export const TABLE_H = 16;
export const COUNTER_H = 22;
export const SILL_H = 12;

/** What stands on a counter or a table, against the size it was first drawn. */
export const ON_COUNTER = 0.62;
export const ON_TABLE = 0.62;
