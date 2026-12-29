import { describe, it, expect } from "vitest";
import { VENUES } from "./cityMap";
import { LANDMARKS, pen } from "./landmarks";

describe("the buildings that are drawn", () => {
  it.each(Object.entries(LANDMARKS))("%s covers exactly the cells it stands on", (id, { size }) => {
    const venue = VENUES.find((v) => v.id === id);
    expect(venue, `${id} is not a venue`).toBeTruthy();
    const xs = venue!.footprintTiles.map((t) => t.x);
    const ys = venue!.footprintTiles.map((t) => t.y);
    const w = Math.max(...xs) - Math.min(...xs) + 1;
    const h = Math.max(...ys) - Math.min(...ys) + 1;
    expect(size).toEqual([w, h]);
    // The drawings put their door halfway along the cell above the entrance.
    expect(venue!.entranceTile).toEqual({ x: Math.min(...xs) + 1, y: Math.max(...ys) + 1 });
  });

  it("measures from the front corner, on the city's own axes", () => {
    const k = pen(3, 2);
    expect(k.at(3, 2, 0)).toEqual({ x: 0, y: 0 });
    expect(k.at(2, 2, 0)).toEqual({ x: -66, y: -33 });
    expect(k.at(3, 1, 10)).toEqual({ x: 66, y: -43 });
  });
});
