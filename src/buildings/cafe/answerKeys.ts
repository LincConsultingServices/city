// Which key sends a typed answer, and what to call it (AnswerBox.tsx).

/** "⌘" on a Mac, "Ctrl" everywhere else — the key a player will actually reach for. */
export function sendKeyLabel(): string {
  const p =
    typeof navigator === "undefined"
      ? ""
      : ((navigator as { userAgentData?: { platform?: string } }).userAgentData?.platform ??
        navigator.platform ??
        "");
  return /mac|iphone|ipad/i.test(p) ? "⌘" : "Ctrl";
}

/** True for the key press that sends: Enter with Ctrl or ⌘ held. */
export function isSendKey(e: { key: string; ctrlKey: boolean; metaKey: boolean }): boolean {
  return e.key === "Enter" && (e.ctrlKey || e.metaKey);
}
