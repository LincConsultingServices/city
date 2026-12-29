// Straight legs on a cushion are a person standing on a chair. These hold the
// drawing to what sitting looks like: over the seat, knees past its front edge.
import { describe, expect, it } from "vitest";
import { FURNITURE, seatAt } from "./room";
import { SEATS } from "./customers";
import { CAST } from "./cast";
import { COUNTER_H, PERSON, SEAT_HALF, SEAT_TOP, TABLE_H } from "./proportions";
import { lookFrom, seatShift, sittingAt } from "./sitting";
import { TILE_W } from "@/lib/iso";

describe("sitting down", () => {
  it("puts the hips on the cushion and the knees out in front of it", () => {
    const screen = { N: [1, -1], E: [1, 1], S: [-1, 1], W: [-1, -1] } as const;
    for (const { seat } of FURNITURE.filter((p) => p.seat)) {
      const { hip, knee } = sittingAt(seat!.style, seat!.faces);
      const cushion = seatShift(seat!.style, seat!.faces).y - SEAT_TOP[seat!.style];
      expect(Math.abs(hip.y - cushion)).toBeLessThan(4);
      const [sx, sy] = screen[seat!.faces];
      expect(Math.sign(knee.x - hip.x)).toBe(sx);
      expect(Math.sign(knee.y - hip.y)).toBe(sy);
    }
  });

  it("knows the chair under everybody who sits", () => {
    for (const s of SEATS) expect(seatAt(s.chair), `${s.chair.x},${s.chair.y}`).toBeTruthy();
    for (const m of CAST.filter((c) => c.seated)) expect(seatAt(m.anchor), m.id).toBeTruthy();
  });

  it("lets them look to the side but never through the back of the chair", () => {
    expect(lookFrom("E", "S")).toBe("S");
    expect(lookFrom("E", "E")).toBe("E");
    expect(lookFrom("E", "W")).toBe("E");
    expect(lookFrom("S", "N")).toBe("S");
  });
});

describe("the furniture is sized to the people", () => {
  it("has seats their own legs reach the floor from", () => {
    for (const h of Object.values(SEAT_TOP)) expect(h).toBeLessThanOrEqual(PERSON.leg);
  });

  it("has a chair about as wide as somebody and an armchair not three times it", () => {
    // The side of the seat, as it is seen on screen.
    const side = (half: number) => half * 2 * (TILE_W / 2);
    expect(side(SEAT_HALF.cafe)).toBeGreaterThan(PERSON.width);
    expect(side(SEAT_HALF.cafe)).toBeLessThan(PERSON.width * 1.5);
    expect(side(SEAT_HALF.armchair)).toBeLessThan(PERSON.width * 2);
  });

  it("goes seat, table, counter, shoulder", () => {
    expect(SEAT_TOP.cafe).toBeLessThan(TABLE_H);
    expect(TABLE_H).toBeLessThan(COUNTER_H);
    expect(COUNTER_H).toBeLessThan(PERSON.shoulder);
  });
});
