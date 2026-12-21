// The box every typed answer in the Café is written in: the interview and the
// reviews, an open scene, and a reply to a generated question.
//
// One component because the player is doing one thing in one room, and three
// boxes that drifted apart would imply three different acts. They used to be
// three copies, which is how they drifted.
//
// Two things it does that the copies did not:
//
//   - **Enter is a new line.** It used to send, with Shift+Enter for a new line,
//     which is chat-app behaviour — and these are not chat messages. Someone
//     writing a real answer presses Enter for a paragraph and sent half an
//     answer they could not take back. Ctrl+Enter (⌘+Enter on a Mac) sends, and
//     so does the button.
//   - **What is typed is kept** (drafts.ts) until it is sent, so a refresh or a
//     dropped connection halfway through a long answer loses nothing.
//
// Every Enter stops at the box: the room listens for Enter on the window, and
// without stopPropagation typing a new line would also walk you into whoever
// is standing nearby. The room's input lock covers that too; this is the belt
// to those braces.
import { useEffect, useRef, useState } from "react";
import { Dictation } from "@/ui/Dictation";
import { clearDraft, loadDraft, saveDraft } from "./drafts";
import { isSendKey, sendKeyLabel } from "./answerKeys";

export function AnswerBox({
  id,
  draftKey,
  initial = "",
  placeholder,
  rows = 4,
  dictationLabel,
  sendLabel,
  large = false,
  onSend,
}: {
  /** The textarea's id. */
  id: string;
  /** Where the unsent text is kept between visits. */
  draftKey: string;
  /** Text already sent for this box, shown in preference to a draft. */
  initial?: string;
  placeholder: string;
  rows?: number;
  /** What the microphone button says it is for. */
  dictationLabel: string;
  sendLabel: string;
  /** The interview's bigger send button, rather than the scenes' small one. */
  large?: boolean;
  onSend: (text: string) => void;
}) {
  const [draft, setDraft] = useState(() => initial || loadDraft(draftKey));
  const ready = draft.trim().length > 0;
  const area = useRef<HTMLTextAreaElement>(null);

  // Saved a moment after typing stops, not on every key.
  useEffect(() => {
    if (draft === initial) return;
    const t = window.setTimeout(() => saveDraft(draftKey, draft), 400);
    return () => window.clearTimeout(t);
  }, [draft, draftKey, initial]);

  // A restored draft puts the caret at its end, ready to carry on.
  useEffect(() => {
    const el = area.current;
    if (el && el.value) el.setSelectionRange(el.value.length, el.value.length);
  }, []);

  const send = () => {
    if (!ready) return;
    clearDraft(draftKey);
    onSend(draft);
    setDraft("");
  };

  const key = sendKeyLabel();

  return (
    <div>
      <label className="sr-only" htmlFor={id}>
        Your answer
      </label>
      <textarea
        ref={area}
        id={id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.stopPropagation();
          if (isSendKey(e)) {
            e.preventDefault();
            send();
          }
        }}
        rows={rows}
        autoFocus
        aria-describedby={`${id}-keys`}
        className="w-full resize-y rounded-xl border border-line/70 bg-surface-2/50 px-4 py-3 text-sm leading-relaxed text-text outline-none transition-colors placeholder:text-muted/70 focus:border-gold/50"
        placeholder={placeholder}
      />

      <div className="mt-3">
        <Dictation value={draft} onChange={setDraft} label={dictationLabel} />
      </div>

      <div className="mt-4 flex items-center justify-between gap-4">
        <p id={`${id}-keys`} className="text-xs text-muted">
          Enter for a new line · {key}+Enter to send
          {ready && <span className="ml-2 text-muted/70">· Kept if you leave</span>}
        </p>
        <button
          onClick={send}
          disabled={!ready}
          className={
            large
              ? "rounded-lg bg-gold px-5 py-2 text-sm font-medium text-ink transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gold/40 focus-visible:ring-offset-2 focus-visible:ring-offset-surface active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100"
              : "rounded-lg bg-gold px-4 py-1.5 text-xs font-semibold text-ink transition active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100"
          }
        >
          {sendLabel}
        </button>
      </div>
    </div>
  );
}
