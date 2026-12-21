import { describe, expect, it } from "vitest";
import {
  CAFE_BAR_S,
  CAFE_PROGRESSION,
  LEAD_HIGH,
  LEAD_LOW,
  STRUM_AT,
  composeCafeBar,
  leadOf,
  strumOf,
} from "./cafeMusic";
import { BAR_S } from "./music";

describe("the Café's music", () => {
  it("cycles its four chords", () => {
    const chords = Array.from({ length: 8 }, (_, n) => composeCafeBar(n).chord);
    expect(chords).toEqual([...CAFE_PROGRESSION, ...CAFE_PROGRESSION].map((c) => c.name));
  });

  it("is quicker than the street's", () => {
    expect(CAFE_BAR_S).toBeLessThan(BAR_S);
  });

  it("strums every chord tone on each strum", () => {
    for (let n = 0; n < 8; n++) {
      const strum = strumOf(composeCafeBar(n));
      expect(strum).toHaveLength(STRUM_AT.length * 4);
      const chord = CAFE_PROGRESSION[n % 4].notes;
      for (const note of strum) expect(chord).toContain(note.midi);
    }
  });

  it("keeps the tune in its range, inside the bar, and made of chord tones", () => {
    for (let n = 0; n < 32; n++) {
      const pcs = CAFE_PROGRESSION[n % 4].notes.map((m) => m % 12);
      for (const note of leadOf(composeCafeBar(n))) {
        expect(note.midi).toBeGreaterThanOrEqual(LEAD_LOW);
        expect(note.midi).toBeLessThanOrEqual(LEAD_HIGH);
        expect(pcs).toContain(note.midi % 12);
        expect(note.at + note.dur).toBeLessThanOrEqual(CAFE_BAR_S + 1e-9);
      }
    }
  });

  it("lets the tune rest every fourth bar, and plays it in the others", () => {
    let heard = 0;
    for (let n = 0; n < 32; n++) {
      const lead = leadOf(composeCafeBar(n));
      if (n % 4 === 3) expect(lead).toEqual([]);
      else heard += lead.length;
    }
    expect(heard).toBeGreaterThan(24);
  });

  it("is the same every time", () => {
    expect(composeCafeBar(5)).toEqual(composeCafeBar(5));
  });
});
