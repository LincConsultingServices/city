// When the background music plays.
//
// Three conditions, all of them the player's: sound is on, music is on, and the
// tab is in view. Music in a background tab is music nobody chose to hear, so
// it fades out when the tab is hidden and back in when it returns.
//
// Browsers will not start audio before the player has interacted with the page,
// so a player who left sound on last time hears nothing until their first click
// or keypress — at which point the music fades in. That is the browser's rule
// and also the polite one.
//
// Which piece plays is the place's: the street has the city's score, and a
// building with its own (the bank, the Café) swaps it in while you are inside. Only one
// ever plays; the other fades out as it comes in.
import { audio } from "./audioManager";
import { CITY_SCORE, createMusic, type Music, type Score } from "./music";
import { BANK_SCORE } from "./bankMusic";
import { CAFE_SCORE } from "./cafeMusic";

export type ScoreId = "city" | "bank" | "cafe";
const SCORES: Record<ScoreId, Score> = { city: CITY_SCORE, bank: BANK_SCORE, cafe: CAFE_SCORE };

const players = new Map<ScoreId, Music>();
let active: ScoreId = "city";
/** The attached controller's re-check, while one is attached. */
let resync: (() => void) | null = null;

function playerFor(id: ScoreId): Music {
  let m = players.get(id);
  if (!m) {
    m = createMusic(() => audio.bgmOutput(), SCORES[id]);
    players.set(id, m);
  }
  return m;
}

/**
 * Change the piece: the current one fades out and this one fades in, if music
 * is playing at all. A building calls this on the way in, and puts the city's
 * back on the way out.
 */
export function setMusicScore(id: ScoreId): void {
  if (id === active) return;
  active = id;
  resync?.();
}

// Development only: a hot-replaced copy of this module would leave its music
// running, unreachable by the new one. Stop it on the way out.
if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    players.forEach((m) => m.stop());
    players.clear();
  });
}

/** True when everything says the music should be playing. */
export function shouldPlay(s: { enabled: boolean; music: boolean }, visible: boolean): boolean {
  return s.enabled && s.music && visible;
}

/**
 * Start following the settings. Returns a detach that stops the music and
 * removes every listener — the city screen calls it on unmount.
 */
export function attachMusic(): () => void {
  const sync = () => {
    const want = shouldPlay(audio.getSettings(), document.visibilityState === "visible");
    for (const [id, m] of players) if (id !== active && m.isPlaying()) m.stop();
    const m = playerFor(active);
    if (want && !m.isPlaying()) m.start();
    else if (!want && m.isPlaying()) m.stop();
  };
  resync = sync;

  const unsubscribe = audio.subscribeSettings(sync);
  document.addEventListener("visibilitychange", sync);

  // The first gesture unlocks audio: wake the context (a no-op once running),
  // then try again. Music already "playing" into a suspended context starts
  // sounding the moment it resumes.
  const unlock = () => {
    if (audio.getSettings().enabled) audio.bgmOutput();
    sync();
  };
  window.addEventListener("pointerdown", unlock, { once: true });
  window.addEventListener("keydown", unlock, { once: true });

  sync();

  return () => {
    unsubscribe();
    document.removeEventListener("visibilitychange", sync);
    window.removeEventListener("pointerdown", unlock);
    window.removeEventListener("keydown", unlock);
    if (resync === sync) resync = null;
    players.forEach((m) => m.stop());
  };
}
