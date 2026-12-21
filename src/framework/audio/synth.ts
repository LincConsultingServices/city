// Sounds made in code rather than loaded from a file: the bank's chime, its
// passbook printer, a coin on the counter, the announcement chime, and the
// note-counting machine behind the counter; and the Café's milk steamer,
// grinder, cup on a saucer, door bell, till and promotion fanfare.
//
// Each one is a pure function of the sample rate. It returns plain samples, so
// it is unit-testable without WebAudio, and the audio manager turns it into a
// buffer once and caches it like any file it fetched.

export type SynthName =
  | "bank_ding"
  | "bank_call"
  | "bank_print"
  | "bank_coin"
  | "bank_announce"
  | "bank_cash"
  | "cafe_steam"
  | "cafe_grind"
  | "cafe_cup"
  | "cafe_bell"
  | "cafe_till"
  | "cafe_promo"
  | "phone_buzz";

const TAU = Math.PI * 2;

/** A small, seeded random source, so a sound is the same every time it is made. */
function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return ((s >>> 0) / 0xffffffff) * 2 - 1;
  };
}

/** A two-pole band-pass filter (RBJ cookbook), run over a buffer in place. */
function bandpass(x: Float32Array, sr: number, freq: number, q: number): Float32Array {
  const w = (TAU * freq) / sr;
  const alpha = Math.sin(w) / (2 * q);
  const a0 = 1 + alpha;
  const b0 = alpha / a0;
  const b2 = -alpha / a0;
  const a1 = (-2 * Math.cos(w)) / a0;
  const a2 = (1 - alpha) / a0;
  const out = new Float32Array(x.length);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < x.length; i++) {
    const y = b0 * x[i] + b2 * x2 - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x[i];
    y2 = y1;
    y1 = y;
    out[i] = y;
  }
  return out;
}

/** A one-pole low-pass, in place. */
function lowpass(x: Float32Array, sr: number, freq: number): Float32Array {
  const k = 1 - Math.exp((-TAU * freq) / sr);
  let y = 0;
  for (let i = 0; i < x.length; i++) {
    y += (x[i] - y) * k;
    x[i] = y;
  }
  return x;
}

/** Scale so the loudest sample sits at `peak`. */
function normalise(x: Float32Array, peak: number): Float32Array {
  let max = 0;
  for (let i = 0; i < x.length; i++) max = Math.max(max, Math.abs(x[i]));
  if (max > 0) for (let i = 0; i < x.length; i++) x[i] = (x[i] / max) * peak;
  return x;
}

/** A bell-ish tone: a few partials, each dying away on its own. */
function bell(
  out: Float32Array,
  sr: number,
  at: number,
  freq: number,
  gain: number,
  decay: number,
): void {
  const partials: Array<[ratio: number, level: number, decayMul: number]> = [
    [1, 1, 1],
    [2, 0.35, 0.6],
    [3.01, 0.12, 0.4],
  ];
  const start = Math.floor(at * sr);
  for (let i = start; i < out.length; i++) {
    const t = (i - start) / sr;
    // A 4ms attack, so it never clicks.
    const attack = Math.min(1, t / 0.004);
    let v = 0;
    for (const [ratio, level, dm] of partials) {
      v += level * Math.sin(TAU * freq * ratio * t) * Math.exp(-t / (decay * dm));
    }
    out[i] += v * attack * gain;
  }
}

/** The soft one-note chime when the Now Serving screen moves on. */
function ding(sr: number): Float32Array {
  const out = new Float32Array(Math.floor(sr * 1.1));
  bell(out, sr, 0, 1318.5, 0.5, 0.35); // E6
  return normalise(out, 0.6);
}

/** The two-note chime when it is your number: ding-dong. */
function call(sr: number): Float32Array {
  const out = new Float32Array(Math.floor(sr * 1.8));
  bell(out, sr, 0, 1318.5, 0.5, 0.45); // E6
  bell(out, sr, 0.32, 1046.5, 0.55, 0.6); // C6
  return normalise(out, 0.7);
}

/** A passbook printer: a dot-matrix head buzzing across the line, three passes. */
function print(sr: number): Float32Array {
  const len = 1.25;
  const out = new Float32Array(Math.floor(sr * len));
  const noise = rng(7);
  const passes = [
    [0.0, 0.32],
    [0.42, 0.74],
    [0.84, 1.16],
  ];
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const pass = passes.find(([a, b]) => t >= a && t < b);
    if (!pass) continue;
    const local = (t - pass[0]) / (pass[1] - pass[0]);
    // Ease in and out of each pass, so the edges are soft.
    const env = Math.sin(Math.PI * local) ** 0.6;
    // The pins: a fast square-ish chatter, gated noise on top.
    const pins = Math.sin(TAU * 180 * t) > 0.2 ? 1 : 0.25;
    out[i] = (noise() * 0.6 + Math.sin(TAU * 360 * t) * 0.25) * pins * env;
  }
  const shaped = bandpass(out, sr, 2200, 0.9);
  // The paper feeding between passes: a low thunk.
  for (const [, end] of passes) {
    const start = Math.floor(end * sr);
    for (let i = start; i < Math.min(out.length, start + sr * 0.06); i++) {
      const t = (i - start) / sr;
      shaped[i] += Math.sin(TAU * 140 * t) * Math.exp(-t / 0.015) * 0.5;
    }
  }
  return normalise(shaped, 0.5);
}

/** A coin set down on the counter: a short, bright, inharmonic ring. */
function coin(sr: number): Float32Array {
  const out = new Float32Array(Math.floor(sr * 0.45));
  const partials: Array<[freq: number, level: number, decay: number]> = [
    [2793, 1, 0.12],
    [4186, 0.6, 0.08],
    [5920, 0.4, 0.05],
    [7459, 0.2, 0.03],
  ];
  const noise = rng(3);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    let v = 0;
    for (const [f, level, d] of partials) v += level * Math.sin(TAU * f * t) * Math.exp(-t / d);
    // The tap itself.
    v += noise() * Math.exp(-t / 0.004) * 0.6;
    out[i] = v * Math.min(1, t / 0.001);
  }
  return normalise(out, 0.5);
}

/**
 * The airport-style chime before an announcement: three soft notes climbing,
 * the last one left to ring.
 */
function announce(sr: number): Float32Array {
  const out = new Float32Array(Math.floor(sr * 2.4));
  bell(out, sr, 0, 783.99, 0.45, 0.5); // G5
  bell(out, sr, 0.3, 987.77, 0.45, 0.5); // B5
  bell(out, sr, 0.6, 1174.66, 0.5, 0.9); // D6
  return normalise(lowpass(out, sr, 5000), 0.55);
}

/**
 * A note-counting machine behind the counter: the motor spins up, the notes
 * riffle through — a fast, papery flutter — and it winds down with a thump as
 * the stack settles.
 */
function cash(sr: number): Float32Array {
  const len = 2.2;
  const out = new Float32Array(Math.floor(sr * len));
  const noise = rng(19);
  const run = [0.25, 1.85];
  // The motor: a soft low hum under everything while it runs.
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const on =
      Math.min(1, Math.max(0, (t - 0.05) / 0.2)) * Math.min(1, Math.max(0, (2.0 - t) / 0.2));
    out[i] += (Math.sin(TAU * 96 * t) * 0.5 + Math.sin(TAU * 192 * t) * 0.2) * on * 0.12;
  }
  // The notes: one crisp flick each, about twenty a second, never quite even.
  let t = run[0];
  while (t < run[1]) {
    const start = Math.floor(t * sr);
    const level = 0.6 + (noise() + 1) * 0.2;
    for (let i = 0; i < sr * 0.018 && start + i < out.length; i++) {
      const u = i / sr;
      out[start + i] += noise() * Math.exp(-u / 0.004) * level;
    }
    t += 0.048 + noise() * 0.006;
  }
  const papery = bandpass(out, sr, 3200, 0.8);
  // Keep the motor's hum, which the band-pass would have taken away.
  for (let i = 0; i < out.length; i++) papery[i] += out[i] * 0.25;
  // The stack settling.
  const thump = Math.floor(run[1] * sr) + Math.floor(sr * 0.04);
  for (let i = thump; i < Math.min(out.length, thump + sr * 0.08); i++) {
    const u = (i - thump) / sr;
    papery[i] += Math.sin(TAU * 110 * u) * Math.exp(-u / 0.02) * 0.4;
  }
  return normalise(papery, 0.45);
}

// ── The Café ─────────────────────────────────────────────────────────────────

/**
 * The milk steamer: a soft, breathy hiss that swells, holds and settles, with
 * the low gurgle of the jug underneath. Kept in the middle of the range and
 * rolled off on top — a bright hiss is the "insects" the bank's first pass was.
 */
function steam(sr: number): Float32Array {
  const len = 2.2;
  const out = new Float32Array(Math.floor(sr * len));
  const noise = rng(23);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const env = Math.min(1, t / 0.35) * Math.min(1, Math.max(0, (len - t) / 0.6));
    // A slow wobble, as the jug is moved under the wand.
    const wobble = 0.75 + 0.25 * Math.sin(TAU * 3.1 * t) * Math.sin(TAU * 0.7 * t);
    out[i] = noise() * env * wobble;
  }
  const hiss = lowpass(bandpass(out, sr, 1700, 0.7), sr, 3200);
  // The gurgle: a low, wandering bubble under the hiss.
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const env = Math.min(1, t / 0.5) * Math.min(1, Math.max(0, (len - t) / 0.5));
    const f = 140 + 40 * Math.sin(TAU * 5.3 * t);
    hiss[i] += Math.sin(TAU * f * t) * 0.18 * env * (0.6 + 0.4 * Math.sin(TAU * 7.7 * t));
  }
  return normalise(hiss, 0.4);
}

/** The grinder: a motor buzz with beans crunching through it, a second and a half. */
function grind(sr: number): Float32Array {
  const len = 1.6;
  const out = new Float32Array(Math.floor(sr * len));
  const noise = rng(29);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const env = Math.min(1, t / 0.08) * Math.min(1, Math.max(0, (len - t) / 0.25));
    // The beans: noise that comes in grains rather than a steady wash.
    const grains = 0.55 + 0.45 * Math.abs(Math.sin(TAU * 31 * t + Math.sin(TAU * 4 * t)));
    out[i] = noise() * grains * env;
  }
  const crunch = bandpass(out, sr, 1100, 0.8);
  for (let i = 0; i < out.length; i++) {
    const t = i / sr;
    const env = Math.min(1, t / 0.08) * Math.min(1, Math.max(0, (len - t) / 0.25));
    // The motor, sagging a little as the burrs take the load.
    const f = 118 - 10 * Math.min(1, t / 0.4);
    crunch[i] += (Math.sin(TAU * f * t) * 0.35 + Math.sin(TAU * f * 2 * t) * 0.15) * env;
  }
  return normalise(crunch, 0.45);
}

/** A cup set down on its saucer: two small porcelain taps, the second softer. */
function cup(sr: number): Float32Array {
  const out = new Float32Array(Math.floor(sr * 0.5));
  const noise = rng(31);
  const partials: Array<[freq: number, level: number, decay: number]> = [
    [2350, 1, 0.07],
    [3720, 0.5, 0.05],
    [5480, 0.25, 0.03],
  ];
  for (const [at, level] of [
    [0, 1],
    [0.075, 0.45],
  ] as const) {
    const start = Math.floor(at * sr);
    for (let i = start; i < out.length; i++) {
      const t = (i - start) / sr;
      let v = 0;
      for (const [f, l, d] of partials) v += l * Math.sin(TAU * f * t) * Math.exp(-t / d);
      v += noise() * Math.exp(-t / 0.003) * 0.4;
      out[i] += v * level * Math.min(1, t / 0.0008);
    }
  }
  return normalise(out, 0.4);
}

/** The bell over the door: a little brass bell, struck twice as the door swings. */
function doorBell(sr: number): Float32Array {
  const out = new Float32Array(Math.floor(sr * 1.4));
  bell(out, sr, 0, 2093, 0.5, 0.28); // C7
  bell(out, sr, 0.11, 2349.3, 0.35, 0.3); // D7
  bell(out, sr, 0.26, 2093, 0.2, 0.35);
  return normalise(lowpass(out, sr, 6000), 0.45);
}

/** The till: a key press, the drawer sliding out, and the little bell on it. */
function till(sr: number): Float32Array {
  const out = new Float32Array(Math.floor(sr * 1.1));
  const noise = rng(37);
  // The key: a short mechanical clack.
  for (let i = 0; i < sr * 0.03; i++) {
    const t = i / sr;
    out[i] += (noise() * 0.6 + Math.sin(TAU * 900 * t) * 0.4) * Math.exp(-t / 0.006);
  }
  // The drawer: a rumble of runners, then a stop.
  const slide = [0.08, 0.26];
  for (let i = Math.floor(slide[0] * sr); i < Math.floor(slide[1] * sr); i++) {
    const t = i / sr;
    const local = (t - slide[0]) / (slide[1] - slide[0]);
    out[i] += noise() * 0.35 * Math.sin(Math.PI * local);
  }
  const body = bandpass(out, sr, 700, 0.7);
  const stop = Math.floor(slide[1] * sr);
  for (let i = stop; i < Math.min(out.length, stop + sr * 0.05); i++) {
    const u = (i - stop) / sr;
    body[i] += Math.sin(TAU * 180 * u) * Math.exp(-u / 0.012) * 0.5;
  }
  // And the bell on the drawer.
  bell(body, sr, 0.27, 2637, 0.45, 0.32); // E7
  return normalise(body, 0.45);
}

/**
 * A promotion: four warm notes climbing a major chord, the last one left to
 * ring with a shimmer over it. A moment, not a jingle.
 */
function promo(sr: number): Float32Array {
  const out = new Float32Array(Math.floor(sr * 2.6));
  const notes: Array<[at: number, freq: number, gain: number, decay: number]> = [
    [0, 523.25, 0.4, 0.5], // C5
    [0.14, 659.25, 0.4, 0.5], // E5
    [0.28, 783.99, 0.45, 0.6], // G5
    [0.46, 1046.5, 0.55, 1.1], // C6
    [0.46, 1318.5, 0.25, 0.9], // E6, under it
  ];
  for (const [at, f, g, d] of notes) bell(out, sr, at, f, g, d);
  // A soft shimmer once it lands.
  const noise = rng(41);
  const shimmer = new Float32Array(out.length);
  for (let i = Math.floor(0.46 * sr); i < out.length; i++) {
    const t = i / sr - 0.46;
    shimmer[i] = noise() * Math.exp(-t / 0.5) * 0.12;
  }
  const bright = bandpass(shimmer, sr, 6000, 1.2);
  for (let i = 0; i < out.length; i++) out[i] += bright[i];
  return normalise(lowpass(out, sr, 7000), 0.6);
}

/**
 * A phone buzzing on silent: two short bursts of the vibration motor, a low
 * hum with the rattle of the phone against whatever it is lying on.
 */
function phoneBuzz(sr: number): Float32Array {
  const out = new Float32Array(Math.floor(sr * 0.95));
  const noise = rng(47);
  for (const at of [0, 0.5]) {
    const start = Math.floor(at * sr);
    const end = Math.min(out.length, start + Math.floor(0.36 * sr));
    for (let i = start; i < end; i++) {
      const t = (i - start) / sr;
      const env = Math.min(1, t / 0.02) * Math.min(1, (0.36 - t) / 0.04);
      const motor = Math.sin(TAU * 165 * t) + 0.5 * Math.sin(TAU * 330 * t + 0.4);
      // The case rattles at the motor's rate: a little grit, pulsed.
      const rattle = noise() * (0.5 + 0.5 * Math.sin(TAU * 165 * t)) * 0.35;
      out[i] += (motor * 0.6 + rattle) * env;
    }
  }
  return normalise(lowpass(out, sr, 2400), 0.4);
}

const MAKERS: Record<SynthName, (sr: number) => Float32Array> = {
  bank_ding: ding,
  bank_call: call,
  bank_print: print,
  bank_coin: coin,
  bank_announce: announce,
  bank_cash: cash,
  cafe_steam: steam,
  cafe_grind: grind,
  cafe_cup: cup,
  cafe_bell: doorBell,
  cafe_till: till,
  cafe_promo: promo,
  phone_buzz: phoneBuzz,
};

export const isSynth = (name: string): name is SynthName => name in MAKERS;

/** The samples for a made-in-code sound, mono, at the given rate. */
export function synthesize(name: SynthName, sampleRate: number): Float32Array {
  return MAKERS[name](sampleRate);
}
