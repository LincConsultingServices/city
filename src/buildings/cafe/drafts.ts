// What a player has typed but not yet sent, kept on this device.
//
// An answer is saved with the career the moment it is sent (journeyStore's
// `answer`), but the words in the box before that lived only in React state:
// a refresh, a dropped connection or a closed laptop halfway through a long
// answer took them with it. This keeps them, per question, until they are sent.
//
// Local only, on purpose. A draft is not an answer, nothing grades it, and it
// has no business on the server — it is the player's scratch paper.
import { loadJson, saveJson } from "@/lib/persist";
import { ownKey } from "@/framework/auth/owner";

/** Under the player's own key: a half-written answer is nobody else's to read. */
const storageKey = () => ownKey("city.cafe.drafts.v1");
/** Drafts nobody came back to are dropped after a month, so the store never grows forever. */
const KEEP_MS = 30 * 24 * 60 * 60 * 1000;

type Stored = Record<string, { text: string; at: number }>;

function isStored(v: unknown): v is Stored {
  if (!v || typeof v !== "object" || Array.isArray(v)) return false;
  return Object.values(v).every(
    (d) =>
      !!d &&
      typeof d === "object" &&
      typeof (d as { text?: unknown }).text === "string" &&
      typeof (d as { at?: unknown }).at === "number",
  );
}

function read(): Stored {
  return loadJson(storageKey(), isStored) ?? {};
}

/** The unsent text for one box, or "" if there is none. */
export function loadDraft(key: string): string {
  return read()[key]?.text ?? "";
}

/** Keep the box's text. An empty box removes its draft. */
export function saveDraft(key: string, text: string, now = Date.now()): void {
  const all = read();
  for (const [k, d] of Object.entries(all)) if (now - d.at > KEEP_MS) delete all[k];
  if (text.trim()) all[key] = { text, at: now };
  else delete all[key];
  saveJson(storageKey(), all);
}

/** The answer was sent: its draft is no longer needed. */
export function clearDraft(key: string): void {
  const all = read();
  if (!(key in all)) return;
  delete all[key];
  saveJson(storageKey(), all);
}
