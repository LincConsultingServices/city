import { describe, expect, it } from "vitest";
import { BANK_BAR_S, BANK_PROGRESSION, MELODY_HIGH, MELODY_LOW, composeBankBar } from "./bankMusic";
import { BAR_S, composeBar } from "./music";

describe("the bank's music", () => {
  it("cycles its four chords", () => {
    const chords = Array.from({ length: 8 }, (_, n) => composeBankBar(n).chord);
    expect(chords).toEqual([...BANK_PROGRESSION, ...BANK_PROGRESSION].map((c) => c.name));
  });

  it("is slower than the street's", () => {
    expect(BANK_BAR_S).toBeGreaterThan(BAR_S);
  });

  it("keeps the melody low, inside the bar, and made of chord tones", () => {
    for (let n = 0; n < 32; n++) {
      const bar = composeBankBar(n);
      const pcs = BANK_PROGRESSION[n % 4].notes.map((m) => m % 12);
      for (const note of bar.melody) {
        expect(note.midi).toBeGreaterThanOrEqual(MELODY_LOW);
        expect(note.midi).toBeLessThanOrEqual(MELODY_HIGH);
        expect(pcs).toContain(note.midi % 12);
        expect(note.at + note.dur).toBeLessThanOrEqual(BANK_BAR_S + 1e-9);
      }
    }
  });

  it("is sparser than the street's, and rests every fourth bar", () => {
    let bank = 0;
    let city = 0;
    for (let n = 0; n < 32; n++) {
      bank += composeBankBar(n).melody.length;
      city += composeBar(n).melody.length;
      if (n % 4 === 3) expect(composeBankBar(n).melody).toEqual([]);
    }
    expect(bank).toBeLessThan(city);
  });

  it("is the same every time", () => {
    expect(composeBankBar(9)).toEqual(composeBankBar(9));
  });
});
