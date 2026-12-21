// Meridian Bank's music — composed in code, like the city's (./music.ts).
//
// Slower, lower and quieter than the street: sixty beats a minute, warm chords
// in the low-middle of the keyboard, a round bass, and a few long melody notes
// a bar that drift down more than they climb. Something to wait in a queue to.
// The same split as the city's score: `composeBankBar` is pure and tested, and
// the city's player plays it (see `BANK_SCORE`).
import type { Bar, Note, Score } from "./music";

export const BANK_BPM = 60;
export const BANK_BEATS_PER_BAR = 4;
export const BANK_BAR_S = (60 / BANK_BPM) * BANK_BEATS_PER_BAR;

/**
 * Am9 → Fmaj7 → Cmaj7 → G6: settled, a little wistful, and always home again.
 * Close voicings from E3 up, so nothing sits bright.
 */
export const BANK_PROGRESSION: ReadonlyArray<{ name: string; notes: readonly number[] }> = [
  { name: "Am9", notes: [52, 55, 59, 60] },
  { name: "Fmaj7", notes: [53, 57, 60, 64] },
  { name: "Cmaj7", notes: [52, 55, 59, 60] },
  { name: "G6", notes: [50, 55, 59, 64] },
];

/** The bass note under each chord, in the second octave: low, but audible. */
const BASS_ROOT = [45, 41, 48, 43];

/** Where the melody lives: A3 to A4, the low, warm middle. */
export const MELODY_LOW = 57;
export const MELODY_HIGH = 69;

function seeded(seed: number): () => number {
  let s = (seed * 2246822519) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 10000) / 10000;
  };
}

/** Bar `n` of the bank's score. */
export function composeBankBar(n: number): Bar {
  const i = ((n % BANK_PROGRESSION.length) + BANK_PROGRESSION.length) % BANK_PROGRESSION.length;
  const chord = BANK_PROGRESSION[i];
  const beat = 60 / BANK_BPM;
  const rand = seeded(n + 7);

  const pad: Note[] = chord.notes.map((midi) => ({ midi, at: 0, dur: BANK_BAR_S, vel: 0.5 }));
  const bass: Note[] = [{ midi: BASS_ROOT[i], at: 0, dur: beat * 3, vel: 0.75 }];

  // Chord tones inside the melody's range, in every octave they fit.
  const tones = [...new Set(chord.notes.flatMap((m) => [m - 12, m, m + 12]))]
    .filter((m) => m >= MELODY_LOW && m <= MELODY_HIGH)
    .sort((a, b) => a - b);

  const melody: Note[] = [];
  // Every fourth bar the melody rests, and the chords breathe on their own.
  if (n % 4 !== 3 && tones.length > 0) {
    let at = rand() < 0.5 ? 0 : beat;
    let last = tones[Math.floor(rand() * tones.length)];
    while (at < BANK_BAR_S - beat * 0.5) {
      // Mostly a step down or a repeat; sometimes a small step up.
      const down = tones.filter((t) => t <= last && last - t <= 4);
      const up = tones.filter((t) => t > last && t - last <= 4);
      const pool = rand() < 0.7 && down.length > 0 ? down : up.length > 0 ? up : tones;
      last = pool[Math.floor(rand() * pool.length)];
      // Plenty of air: about two beats in five are rests.
      if (rand() < 0.4) {
        at += beat;
        continue;
      }
      // Long notes, but never past the end of the bar.
      const len = Math.min(rand() < 0.5 ? beat * 2 : beat, BANK_BAR_S - at);
      melody.push({ midi: last, at, dur: len * 0.95, vel: 0.5 + rand() * 0.25 });
      at += len;
    }
  }

  return { chord: chord.name, pad, bass, melody };
}

/** The bank's score, for the city's music player. */
export const BANK_SCORE: Score = {
  barS: BANK_BAR_S,
  beatS: 60 / BANK_BPM,
  compose: composeBankBar,
  // Darker than the street: the treble rolled off early.
  brightnessHz: 1500,
  level: { pad: 0.9, bass: 0.85, keys: 1.1 },
};
