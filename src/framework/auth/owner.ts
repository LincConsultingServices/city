// Whose browser copy is whose. Two people can share a computer, so anything the
// game keeps in the browser about a player is kept under that player's own key.
import { isConfigured } from "@/framework/config/appConfig";
import { auth } from "./firebase";

/** The signed-in player's id, or "anon" when there is no sign-in. Never throws. */
export function ownerId(): string {
  if (!isConfigured()) return "anon";
  try {
    return auth().currentUser?.uid ?? "anon";
  } catch {
    return "anon";
  }
}

/** `base` for the player signed in now. The bare key is nobody's. */
export function ownKey(base: string): string {
  const id = ownerId();
  return id === "anon" ? base : `${base}.${id}`;
}
