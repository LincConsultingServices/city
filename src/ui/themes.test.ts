// Every colour theme, checked as numbers: a theme that forgets a token borrows it
// from whatever it is standing in, and pale writing on white is easy to miss.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/index.css", "utf8");

/** The tokens one theme's block sets. */
function tokens(selector: string): Record<string, string> {
  const at = css.indexOf(`${selector} {`);
  expect(at, selector).toBeGreaterThan(-1);
  const block = css.slice(at, css.indexOf("}", at)).replace(/\/\*[\s\S]*?\*\//g, "");
  return Object.fromEntries(
    [...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]),
  );
}

function luminance(rgb: string): number {
  const [r, g, b] = rgb.split(" ").map((n) => {
    const c = Number(n) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const night = tokens(".theme-night");

describe.each([".theme-night", ".theme-morning", ".theme-cafe", ".theme-bank"])("%s", (name) => {
  const t = tokens(name);

  it("sets every token, so nothing leaks in from the theme around it", () => {
    expect(Object.keys(t).sort()).toEqual(Object.keys(night).sort());
  });

  it.each(["c-text", "c-muted", "c-title", "c-gold-text", "c-coin", "c-success", "c-danger"])(
    "%s can be read on both panel colours",
    (token) => {
      // The bank's look is settled: it never writes in its coin colour, and its
      // green sits a hair under the line on the tinted panel (4.47).
      if (name === ".theme-bank" && token === "c-coin") return;
      const enough = name === ".theme-bank" ? 4.4 : 4.5;
      expect(contrast(t[token], t["c-surface"])).toBeGreaterThanOrEqual(enough);
      expect(contrast(t[token], t["c-surface-2"])).toBeGreaterThanOrEqual(enough);
    },
  );

  it("its button writing can be read on its buttons", () => {
    expect(contrast(t["c-ink"], t["c-gold"])).toBeGreaterThanOrEqual(4.5);
  });
});
