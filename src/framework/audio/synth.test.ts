import { describe, expect, it } from "vitest";
import { isSynth, synthesize, type SynthName } from "./synth";

const SR = 22050;
const NAMES: SynthName[] = [
  "bank_ding",
  "bank_call",
  "bank_print",
  "bank_coin",
  "bank_announce",
  "bank_cash",
  "cafe_steam",
  "cafe_grind",
  "cafe_cup",
  "cafe_bell",
  "cafe_till",
  "cafe_promo",
  "phone_buzz",
];

describe("sounds made in code", () => {
  it("knows its own names, and no others", () => {
    for (const n of NAMES) expect(isSynth(n)).toBe(true);
    expect(isSynth("ui_click")).toBe(false);
  });

  it.each(NAMES)("%s is finite, audible and never clips", (name) => {
    const s = synthesize(name, SR);
    expect(s.length).toBeGreaterThan(SR * 0.2);
    let peak = 0;
    let finite = true;
    for (const v of s) {
      if (!Number.isFinite(v)) finite = false;
      peak = Math.max(peak, Math.abs(v));
    }
    expect(finite).toBe(true);
    expect(peak).toBeGreaterThan(0.1);
    expect(peak).toBeLessThanOrEqual(1);
  });

  it("makes the same sound every time", () => {
    expect(synthesize("bank_print", SR)).toEqual(synthesize("bank_print", SR));
  });
});
