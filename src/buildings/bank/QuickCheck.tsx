// The quick check at the end of a chapter, and the card that offers it
// (chapters.ts, quickChecks.ts). The roadmap (Roadmap.tsx) gives it again.
//
// Asked by the person the chapter was spent with. One question at a time; the
// explanation shows after every answer, right or wrong, because the
// explanation is the point. No money ever depends on it, and the first try is
// the one that's kept: taking it again is for the player, not the record.
import { useState } from "react";
import { Modal } from "@/ui/Modal";
import { Portrait } from "@/ui/Portrait";
import { BANK_CAST } from "@/ui/characters";
import { audio } from "@/framework/audio/audioManager";
import { chapterById, recordCheck, type ChapterId } from "./chapters";
import { QUICK_CHECKS } from "./quickChecks";

type Checked = Exclude<ChapterId, 10>;

const firstName = (id: keyof typeof BANK_CAST) =>
  id === "gregory" ? "Mr Hale" : BANK_CAST[id].name.split(" ")[0];

const count = (n: number) => ["", "one", "two", "three"][n] ?? String(n);

export function QuickCheck({ chapter, onClose }: { chapter: Checked; onClose: () => void }) {
  const ch = chapterById(chapter);
  const who = BANK_CAST[ch.staff];
  const questions = QUICK_CHECKS[chapter];
  const [i, setI] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [right, setRight] = useState(0);
  const done = i >= questions.length;
  const q = questions[Math.min(i, questions.length - 1)];

  const pick = (n: number) => {
    if (picked !== null) return;
    setPicked(n);
    const ok = n === q.answer;
    audio.play(ok ? "ui_confirm" : "ui_error");
    if (ok) setRight((r) => r + 1);
  };

  const next = () => {
    audio.play("ui_click");
    if (i === questions.length - 1) recordCheck(chapter, { score: right, of: questions.length });
    setI(i + 1);
    setPicked(null);
  };

  return (
    <Modal onClose={onClose} width="md">
      <div className="flex gap-4">
        <Portrait look={who.look} artId={`bank_${ch.staff}`} className="h-28 w-auto shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted">
            Chapter {chapter} · {ch.title} · quick check
          </p>
          <p className="mt-1 font-display text-lg font-semibold text-gold">{who.name}</p>
          {!done ? (
            <p key={i} className="mt-2 animate-fade-in text-sm leading-relaxed text-text">
              {q.q}
            </p>
          ) : (
            <p className="mt-2 animate-fade-in text-sm leading-relaxed text-text">
              {right === questions.length
                ? `"All ${count(questions.length)}. You've got this part of banking down."`
                : `"${right} of ${questions.length}. The explanations are the bit worth keeping. You can go over these again any time from your chapters list."`}
            </p>
          )}
        </div>
      </div>

      {!done && (
        <div className="mt-4 grid gap-2">
          {q.options.map((o, n) => {
            const shown = picked !== null;
            const isAnswer = n === q.answer;
            const tone = !shown
              ? "border-line/70 bg-surface-2/60 hover:border-gold/70"
              : isAnswer
                ? "border-[#2f9e44] bg-[#2f9e44]/10"
                : n === picked
                  ? "border-[#e8590c] bg-[#e8590c]/10"
                  : "border-line/40 opacity-60";
            return (
              <button
                key={o}
                type="button"
                disabled={shown}
                onClick={() => pick(n)}
                className={`flex items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm text-text transition ${tone}`}
              >
                <span className="w-4 shrink-0 text-center font-semibold">
                  {shown && isAnswer ? "✓" : shown && n === picked ? "✗" : ""}
                </span>
                {o}
              </button>
            );
          })}
          {picked !== null && (
            <p className="animate-fade-in rounded-xl bg-surface-2/60 px-3 py-2 text-sm leading-relaxed text-text">
              <span className="font-semibold">
                {picked === q.answer ? "That's right. " : "Not quite. "}
              </span>
              {q.why}
            </p>
          )}
        </div>
      )}

      <div className="mt-5 flex items-center justify-between">
        <span className="text-xs tabular-nums text-muted">
          {!done ? `${i + 1} / ${questions.length}` : ""}
        </span>
        {done ? (
          <button
            autoFocus
            onClick={() => {
              audio.play("ui_close");
              onClose();
            }}
            className="rounded-full bg-gold px-5 py-2 text-sm font-semibold text-ink hover:brightness-110"
          >
            Thanks, {firstName(ch.staff)}
          </button>
        ) : (
          <button
            disabled={picked === null}
            onClick={next}
            className="rounded-full bg-gold px-5 py-2 text-sm font-semibold text-ink hover:brightness-110 disabled:opacity-40"
          >
            {i === questions.length - 1 ? "Finish" : "Next question"}
          </button>
        )}
      </div>
    </Modal>
  );
}

/** The card that offers a chapter's quick check, under the "Next" card. */
export function QuickCheckOffer({
  chapter,
  onTake,
  onLater,
}: {
  chapter: Checked;
  onTake: () => void;
  onLater: () => void;
}) {
  const ch = chapterById(chapter);
  const n = QUICK_CHECKS[chapter].length;
  return (
    <div
      key={chapter}
      className="pointer-events-auto mt-2 max-w-[19rem] animate-slide-up rounded-xl border-l-4 border-gold bg-surface/90 px-3 py-2 shadow-md backdrop-blur"
    >
      <p className="text-[10px] font-semibold uppercase tracking-widest text-gold">
        Chapter {chapter} done · {ch.title}
      </p>
      <p className="mt-0.5 text-xs leading-relaxed text-text">
        {firstName(ch.staff)} has {count(n)} quick questions about it.
      </p>
      <div className="mt-1.5 flex gap-2">
        <button
          onClick={() => {
            audio.play("ui_open");
            onTake();
          }}
          className="rounded-full bg-gold px-3 py-1 text-xs font-semibold text-ink hover:brightness-110"
        >
          Take the quick check
        </button>
        <button
          onClick={() => {
            audio.play("ui_click");
            onLater();
          }}
          className="rounded-full px-2 py-1 text-xs text-muted hover:text-text"
        >
          Later
        </button>
      </div>
    </div>
  );
}
