// The typed question on screen.
//
// This is the one place in the building where the player writes rather than
// chooses, and it is the one place feedback is allowed. ADR-007 §12 draws the
// line: a branching scene shows three options a learner can pattern-match
// against, so feedback there teaches the answer — but a free-text question shows
// nothing to correlate against, and Owen telling you what went well is what a
// job interview *is*.
//
// What is still absent, and must stay absent: any proficiency, any n/3, any
// comparison to a previous attempt, and any band label using the words the
// end-of-journey report owns.
import { AnswerBox } from "./AnswerBox";
import { speakerFor, type CastId } from "./cast";
import { Sheet } from "./Sheet";
import { currentQuestion, currentStage, useJourneyStore, answer, advance } from "./journeyStore";

export function QA() {
  const index = useJourneyStore((s) => s.index);
  const saved = useJourneyStore((s) => s.answers);
  const runId = useJourneyStore((s) => s.runId);
  const stage = currentStage();
  const question = currentQuestion();

  if (!question) return null;

  // What was already sent for this question, if the player has stepped back
  // onto it; otherwise the box restores whatever they had typed and not sent.
  const existing = saved.find((a) => a.unitId === question.unitId)?.text ?? "";
  const host = stage.hostNpc ? speakerFor(stage.hostNpc as CastId) : null;
  const total = stage.questions?.length ?? 0;

  return (
    <Sheet
      label={stage.title}
      speaker={host}
      line={question.prompt}
      head={
        // The ordinal is the pacing information a player legitimately needs —
        // how much of this sitting is left — and it says nothing about how they
        // are doing.
        <p className="text-xs uppercase tracking-widest text-muted">
          {stage.title} · {Math.min(index + 1, total)} of {total}
        </p>
      }
    >
      {/* Keyed on the question so moving on starts a fresh box rather than
          inheriting the last answer's text. */}
      <AnswerBox
        key={question.unitId}
        id={`answer-${question.unitId}`}
        draftKey={`${runId ?? "new"}:${question.unitId}`}
        initial={existing}
        placeholder="Answer the way you would out loud — a few sentences is plenty. Type, or use the microphone."
        dictationLabel={`your answer to ${stage.title}`}
        sendLabel={index + 1 >= total ? "That's me done" : "Next"}
        large
        onSend={(text) => {
          answer(question.unitId, text);
          advance();
        }}
      />
    </Sheet>
  );
}
