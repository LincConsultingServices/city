// The ink and the colour sums every part of a portrait is drawn with.

export const INK = "#24180f";
export const LINE = 4;

export const hex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;

/** A colour multiplied: darker below 1, lighter above it. */
export function shade(n: number, k: number): string {
  const r = Math.min(255, Math.round(((n >> 16) & 0xff) * k));
  const g = Math.min(255, Math.round(((n >> 8) & 0xff) * k));
  const b = Math.min(255, Math.round((n & 0xff) * k));
  return hex((r << 16) | (g << 8) | b);
}

/** `n` moved `t` of the way to `to`. Unlike `shade`, it lightens black too. */
export function mix(n: number, to: number, t: number): string {
  const ch = (s: number) => Math.round(((n >> s) & 0xff) * (1 - t) + ((to >> s) & 0xff) * t);
  return hex((ch(16) << 16) | (ch(8) << 8) | ch(0));
}
