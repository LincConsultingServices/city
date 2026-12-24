// The interview you give the three people who want the café (candidates.ts).
//
// You ask, they answer one after another, and then you say whose answer you
// back. The three answers look exactly alike on that last sheet, as every
// decision in this room does.
import { ChoiceButton, Sheet } from "./Sheet";
import { answersTo, candidateSpeaker, interviewStep, nextAnswer, useInterview } from "./candidates";
import type { Scene, Stage } from "./journey";
import { choose } from "./journeyStore";

export function CandidateInterview({ stage, scene }: { stage: Stage; scene: Scene }) {
  const step = useInterview((s) => interviewStep(s, scene.unitId));
  const answers = answersTo(stage, scene);
  const first = stage.scenes?.[0]?.unitId === scene.unitId;

  if (step === 0) {
    return (
      <Sheet
        label="Your question to the candidates"
        head={<p className="text-sm italic leading-relaxed text-muted">{scene.stage}</p>}
      >
        {/* Who they are, once, before anybody says anything. */}
        {first && (
          <ul className="mb-4 space-y-2">
            {(stage.successors ?? []).map((c) => (
              <li key={c.key} className="text-sm leading-relaxed text-text">
                <span className="font-medium text-gold">{c.name}.</span> {c.profile}
              </li>
            ))}
          </ul>
        )}
        <ChoiceButton primary onClick={() => nextAnswer(scene.unitId)}>
          <span className="block text-xs text-muted">Ask all three</span>
          <span className="mt-0.5 block">“{scene.prompt}”</span>
        </ChoiceButton>
      </Sheet>
    );
  }

  const now = answers[step - 1];
  if (now) {
    const next = answers[step];
    return (
      <Sheet
        // Its own sheet each, so the next answer starts typing from nothing.
        key={now.candidate.key}
        label={`${now.candidate.name} is answering`}
        speaker={candidateSpeaker(now.candidate)}
        line={now.text}
        head={<p className="text-xs leading-relaxed text-muted">You asked: “{scene.prompt}”</p>}
      >
        <button
          autoFocus
          onClick={() => nextAnswer(scene.unitId)}
          className="rounded-lg bg-gold px-5 py-2 text-sm font-medium text-ink transition hover:brightness-110"
        >
          {next ? `Next: ${next.candidate.name}` : "That's all three"}
        </button>
      </Sheet>
    );
  }

  return (
    <Sheet
      label="A decision"
      // Typed out, so a second click on the last "that's all" cannot land on an
      // answer: nothing can be chosen until the line is done.
      line="Whose answer do you back?"
      head={<p className="text-xs leading-relaxed text-muted">You asked: “{scene.prompt}”</p>}
    >
      <ul className="space-y-2">
        {answers.map((a) => (
          <li key={a.letter}>
            <ChoiceButton onClick={() => void choose(a.letter)}>
              <span className="block text-sm font-medium text-gold">{a.candidate.name}</span>
              <span className="mt-0.5 block">“{a.text}”</span>
            </ChoiceButton>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
