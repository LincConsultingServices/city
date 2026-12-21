// The Café's music — composed in code, like the city's (./music.ts).
//
// The street's score is already "a café on a quiet morning", so the Café's own
// has to sound like being *inside* one when it is open: a light bossa-nova
// lilt. A guitar-ish strum on the off-beats instead of a held pad, a walking
// bass that answers itself, and a brighter melody up top with plenty of air.
// Quicker than the street and warmer than the bank. The same split as the other
// scores: `composeCafeBar` is pure and tested, and the city's player plays it.
import type { Bar, Note, Score } from "./music";

export const CAFE_BPM = 88;
export const CAFE_BEATS_PER_BAR = 4;
export const CAFE_BAR_S = (60 / CAFE_BPM) * CAFE_BEATS_PER_BAR;

/**
 * Dmaj7 → Bm7 → Em7 → A7: the ii–V that every café playlist leans on, and
 * always home again. Close voicings around middle C, as MIDI note numbers.
 */
export const CAFE_PROGRESSION: ReadonlyArray<{ name: string; notes: readonly number[] }> = [
  { name: "Dmaj7", notes: [50, 54, 57, 61] },
  { name: "Bm7", notes: [50, 54, 57, 59] },
  { name: "Em7", notes: [52, 55, 59, 62] },
  { name: "A7", notes: [52, 55, 57, 61] },
];

/** Root and fifth for the bass, an octave and more below the chords. */
const BASS: ReadonlyArray<readonly [root: number, fifth: number]> = [
  [38, 45],
  [35, 42],
  [40, 47],
  [33, 40],
];

/** Where the tune lives: F#4 to A5, above the strum and clear of it. */
export const LEAD_LOW = 66;
export const LEAD_HIGH = 81;

/** Where the strum lands, in beats: the bossa push on the "and" of two. */
export const STRUM_AT: readonly number[] = [0, 1.5, 3];

function seeded(seed: number): () => number {
  let s = (seed * 2654435761 + 97) >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) % 10000) / 10000;
  };
}

/** One bar's chords as a guitar would play them: short, soft, all at once. */
export function strumOf(bar: Bar): Note[] {
  return bar.melody.filter((n) => n.midi < LEAD_LOW);
}

/** One bar's tune, without the strum under it. */
export function leadOf(bar: Bar): Note[] {
  return bar.melody.filter((n) => n.midi >= LEAD_LOW);
}

/** Bar `n` of the Café's score. */
export function composeCafeBar(n: number): Bar {
  const i = ((n % CAFE_PROGRESSION.length) + CAFE_PROGRESSION.length) % CAFE_PROGRESSION.length;
  const chord = CAFE_PROGRESSION[i];
  const beat = 60 / CAFE_BPM;
  const rand = seeded(n + 11);

  // A breath of pad under the strum, for warmth; the score turns it well down.
  const pad: Note[] = chord.notes.map((midi) => ({ midi, at: 0, dur: CAFE_BAR_S, vel: 0.4 }));

  // Root, fifth, root, fifth — long-short, the bossa walk.
  const [root, fifth] = BASS[i];
  const bass: Note[] = [
    { midi: root, at: 0, dur: beat * 1.3, vel: 0.85 },
    { midi: fifth, at: beat * 1.5, dur: beat * 0.45, vel: 0.6 },
    { midi: root, at: beat * 2, dur: beat * 1.3, vel: 0.75 },
    { midi: fifth, at: beat * 3.5, dur: beat * 0.45, vel: 0.55 },
  ];

  // The strum: every chord tone at once, short, quieter on the push.
  const melody: Note[] = [];
  for (const at of STRUM_AT) {
    const vel = at === 0 ? 0.34 : 0.26;
    for (const midi of chord.notes) melody.push({ midi, at: at * beat, dur: beat * 0.55, vel });
  }

  // The tune, three bars in four; the fourth is the strum alone.
  if (n % 4 !== 3) {
    const tones = [...new Set(chord.notes.flatMap((m) => [m + 12, m + 24]))]
      .filter((m) => m >= LEAD_LOW && m <= LEAD_HIGH)
      .sort((a, b) => a - b);
    let last = tones[Math.floor(rand() * tones.length)];
    // Eighth-note slots, starting a little late now and then, like a singer.
    for (let slot = rand() < 0.4 ? 1 : 0; slot < CAFE_BEATS_PER_BAR * 2; slot++) {
      if (rand() < 0.55) continue;
      const near = tones.filter((t) => Math.abs(t - last) <= 4);
      const pool = near.length > 0 && rand() < 0.8 ? near : tones;
      last = pool[Math.floor(rand() * pool.length)];
      const at = (slot * beat) / 2;
      const long = rand() < 0.35 ? beat : beat / 2;
      const dur = Math.min(long, CAFE_BAR_S - at) * 0.9;
      melody.push({ midi: last, at, dur, vel: 0.5 + rand() * 0.25 });
      if (long === beat) slot++;
    }
  }

  return { chord: chord.name, pad, bass, melody };
}

/** The Café's score, for the city's music player. */
export const CAFE_SCORE: Score = {
  barS: CAFE_BAR_S,
  beatS: 60 / CAFE_BPM,
  compose: composeCafeBar,
  // A touch brighter than the street: it is daytime and the door is open.
  brightnessHz: 3000,
  level: { pad: 0.35, bass: 0.8, keys: 0.95 },
};
