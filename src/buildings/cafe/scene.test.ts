// Nobody can be under what lies on the floor. Sorted with their own row, the rug
// tiles were drawn over anyone stepping onto them, who sank into the floor and
// came back. The rug is part of the floor now; the doormat keeps the rule.
import { describe, expect, it } from "vitest";
import { Z_CAST, depthOf } from "./scene";
import { FURNITURE } from "./room";

describe("what lies on the floor", () => {
  const flat = FURNITURE.filter((p) => !p.blocking && !p.overlay);

  it("is under everybody, wherever in the room they stand", () => {
    expect(flat.length).toBeGreaterThan(0);
    const furthestBack = 0 + Z_CAST;
    for (const p of flat) expect(depthOf(p)).toBeLessThan(furthestBack);
  });

  it("is under every piece of furniture too", () => {
    const upright = FURNITURE.filter((p) => !flat.includes(p)).map(depthOf);
    for (const p of flat) expect(depthOf(p)).toBeLessThan(Math.min(...upright));
  });
});

describe("the seats", () => {
  it("all face the table they are at", () => {
    const step = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] } as const;
    const seats = FURNITURE.filter((p) => p.kind === "chair");
    expect(seats.length).toBeGreaterThan(0);
    for (const p of seats) {
      const [dx, dy] = step[p.seat!.faces];
      // The table is straight ahead of it, and no further than the next cell.
      const faced = FURNITURE.find((q) => {
        if (!q.kind.startsWith("table")) return false;
        const [x, y] = [q.cell.x - p.cell.x, q.cell.y - p.cell.y];
        const ahead = x * dx + y * dy;
        return Math.abs(x * dy - y * dx) < 0.01 && ahead > 0.4 && ahead <= 1;
      });
      expect(faced, `the seat at ${p.cell.x},${p.cell.y}`).toBeDefined();
    }
  });
});
