// The sound of the bank between the things you do: now and then the Now Serving
// screen chimes as it calls someone, now and then the hall speaker chimes and
// says something, and once in a long while the note-counting machine behind
// the counter riffles through a stack. The music under it is the bank's own
// score (framework/audio/bankMusic.ts), swapped in by the shell.
//
// Everything here follows the sound switch: nothing plays while muted, and an
// announcement being spoken stops the moment sound goes off.
import { audio } from "@/framework/audio/audioManager";
import { advanceHall, useRoomStore } from "./roomStore";

/**
 * What the hall speaker says. Facts about the branch, never advice: the same
 * rule as everything the staff say (cast.ts).
 */
export const ANNOUNCEMENTS: readonly string[] = [
  "Thank you for banking with Meridian Bank.",
  "Window three is closed today. Please use windows one and two.",
  "For cheques and passbook updates, please take a B ticket for window two.",
  "A reminder: Meridian staff will never ask for your PIN or your password.",
  "The passbook printer and the cash machines by the wall need no ticket.",
  "Please keep your ticket until your number is called.",
];

export type AmbientEvent = "chime" | "announce" | "cash";

/** Seconds until the next of each, after the last one: [shortest, longest]. */
export const GAP_S: Record<AmbientEvent, readonly [number, number]> = {
  chime: [25, 50],
  announce: [75, 140],
  cash: [160, 320],
};

/** Seconds before the first of each, after you walk in. */
export const FIRST_S: Record<AmbientEvent, readonly [number, number]> = {
  chime: [8, 16],
  announce: [25, 40],
  cash: [70, 130],
};

/** A gap in a range, given a random number in [0, 1). */
export const gapIn = (range: readonly [number, number], r: number) =>
  range[0] + (range[1] - range[0]) * r;

/** The voice to read announcements in: a natural English one if there is one. */
function pickVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | undefined {
  const english = voices.filter((v) => v.lang.toLowerCase().startsWith("en"));
  return (
    english.find((v) => /natural|neural/i.test(v.name)) ??
    english.find((v) => /female|zira|aria|jenny|samantha|serena|libby|sonia/i.test(v.name)) ??
    english.find((v) => v.lang.toLowerCase() === "en-gb") ??
    english[0]
  );
}

function speech(): SpeechSynthesis | null {
  return typeof window !== "undefined" && "speechSynthesis" in window
    ? window.speechSynthesis
    : null;
}

/** Say a line over the hall speaker, if this browser has a voice. */
function speak(text: string): void {
  const synth = speech();
  if (!synth || synth.speaking) return;
  const u = new SpeechSynthesisUtterance(text);
  const voice = pickVoice(synth.getVoices());
  if (voice) {
    u.voice = voice;
    u.lang = voice.lang;
  }
  u.rate = 0.9;
  u.pitch = 1;
  // A speaker across the hall, not a voice in your ear.
  u.volume = Math.min(1, audio.getSettings().effectsVolume * 0.6);
  synth.speak(u);
}

/** How long the chime rings before the voice comes in. */
const CHIME_TO_VOICE_MS = 1700;
/** When something is open over the room, try again this much later. */
const BUSY_RETRY_S = 12;

/**
 * Start the bank's ambience. Returns a stop that cancels everything pending,
 * including a line half-spoken.
 */
export function startBankAmbience(random: () => number = Math.random): () => void {
  const timers = new Set<number>();
  let stopped = false;
  let lastLine = -1;

  const later = (s: number, fn: () => void) => {
    const t = window.setTimeout(() => {
      timers.delete(t);
      if (!stopped) fn();
    }, s * 1000);
    timers.add(t);
  };

  const canPlay = () => audio.isEnabled() && document.visibilityState === "visible";

  const events: Record<AmbientEvent, () => number> = {
    // The screen calls somebody else. Its own ding comes from the queue.
    chime: () => {
      if (document.visibilityState === "visible") advanceHall();
      return gapIn(GAP_S.chime, random());
    },
    announce: () => {
      // Never talk over a panel someone is reading.
      if (useRoomStore.getState().panel !== null) return BUSY_RETRY_S;
      if (canPlay()) {
        audio.play("bank_announce", { volume: 0.55 });
        let i = Math.floor(random() * ANNOUNCEMENTS.length);
        if (i === lastLine) i = (i + 1) % ANNOUNCEMENTS.length;
        lastLine = i;
        const line = ANNOUNCEMENTS[i];
        later(CHIME_TO_VOICE_MS / 1000, () => {
          if (canPlay()) speak(line);
        });
      }
      return gapIn(GAP_S.announce, random());
    },
    cash: () => {
      if (canPlay()) audio.play("bank_cash", { volume: 0.35 });
      return gapIn(GAP_S.cash, random());
    },
  };

  const loop = (e: AmbientEvent) => () => later(events[e](), loop(e));
  for (const e of Object.keys(events) as AmbientEvent[])
    later(gapIn(FIRST_S[e], random()), loop(e));

  // Muting stops a line mid-sentence, as it stops everything else.
  const offMute = audio.subscribe((on) => {
    if (!on) speech()?.cancel();
  });

  return () => {
    stopped = true;
    timers.forEach((t) => window.clearTimeout(t));
    timers.clear();
    offMute();
    speech()?.cancel();
  };
}
