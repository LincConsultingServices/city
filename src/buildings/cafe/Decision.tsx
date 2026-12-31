// The decision on screen.
//
// Named for the beat rather than the content, because `scene.ts` is the Pixi
// builder and two files differing only in case fold into one another on a
// case-insensitive filesystem — which is exactly the collision `Dialogue.tsx`
// and `dialogue.ts` have been failing typecheck on all along.
//
// Three options that look exactly alike: same weight, same colour, same shape,
// with no letter, no icon and no affordance that could be read as a ranking. The
// player is choosing between three things people believe, not picking the right
// one.
//
// The order is shuffled deterministically per unit. Authored trios are written
// weakest-first because that is the readable order to write and review in, and
// shipping them that way would put the weak option first at almost every scene —
// a tier leak with no tier vocabulary in it at all, learnable in two beats. The
// shuffle is seeded off the unit id, so replaying a decision is not a shell game
// (ADR-005 §9.2.1).
//
// Once it is taken, whoever you were dealing with stays, with how they feel about
// it on their face (reactions.ts), and what came of it is told underneath. The
// face is a feeling and never a mark.
//
// What is deliberately absent: a result view, a proficiency, a pass/fail line, a
// spinner while the consequence is being written, and any mark distinguishing a
// generated consequence from an authored one.
import { useMemo, useState } from "react";
import { presentationOrder } from "@/lib/decisionTree";
import { speakerFor, type CastId } from "./cast";
import { ChoiceButton, Sheet, type Speaker } from "./Sheet";
import { AnswerBox } from "./AnswerBox";
import {
  advance,
  answerScene,
  answerSceneBeat,
  answerSceneBeatText,
  choose,
  chooseTransferBeat,
  chooseTreeBeat,
  currentItem,
  currentScene,
  currentUnit,
  dismissConsequence,
  pickSuccessor,
  useJourneyStore,
} from "./journeyStore";
import { currentStage } from "./journeyStore";
import { treeFor } from "./trees";
import { followupFor } from "./followups";
import { speakerOf, walkInNow } from "./counterShift";
import { CandidateInterview } from "./CandidateInterview";
import { candidateSpeaker, isInterview, whoSaid } from "./candidates";
import { HANDOVER, MOOD_WORD, withMood, type Reaction } from "./reactions";
import { Portrait } from "@/ui/Portrait";
import { ThinkingDots } from "@/ui/Working";

export function Decision({
  speaker: whoElse = null,
  onLabel = "Back to the room",
}: {
  /** Who is asking, when it is not somebody who walked up to your table. */
  speaker?: Speaker | null;
  /** What moving on is called. */
  onLabel?: string;
} = {}) {
  const consequence = useJourneyStore((s) => s.consequence);
  const reaction = useJourneyStore((s) => s.reaction);
  const handedTo = useJourneyStore((s) => s.handedTo);
  const sceneBeat = useJourneyStore((s) => s.sceneBeat);
  const thinking = useJourneyStore((s) => s.thinking);
  const taken = useJourneyStore((s) => s.taken);
  const scene = currentScene();

  // Whose answer the line on screen is about, after an interview you gave.
  const stage = currentStage();
  const decided = useJourneyStore((s) => s.decided);
  const letter = decided.filter((d) => d.unitId === scene?.unitId).at(-1)?.choice;
  const backed = scene && letter ? whoSaid(stage, scene.unitId, letter) : null;
  const lastQuestion = stage.scenes?.[stage.scenes.length - 1]?.unitId === scene?.unitId;

  const options = useMemo(() => {
    if (!scene) return [];
    const items = Object.entries(scene.choices ?? {}).map(([id, text]) => ({ id, text }));
    return presentationOrder(scene.unitId, [], items);
  }, [scene]);

  // After every answer alike, before what came of it: see `think`.
  if (thinking) {
    // The third beat's own person, not whoever reacted to the second: which of
    // the two it was must not depend on how fast the answer came back.
    const item = currentItem();
    const third =
      item?.kind === "tree" && taken.transfer ? followupFor(item.tree.activityId) : null;
    const hearing = third ? third.speakerId : reaction?.who;
    return (
      <Thinking
        speaker={
          (hearing && hearing !== "room" ? speakerOf(hearing) : null) ??
          whoElse ??
          walkInNow(stage, currentUnit())?.speaker ??
          (scene && scene.speaker !== "room" ? speakerOf(scene.speaker) : null)
        }
      />
    );
  }

  // Reading the consequence and moving on are the same act. Clearing the sheet
  // without advancing would re-open the scene you just decided — which is what
  // it did, until an end-to-end run walked into the same decision forever.
  // Blank counts as nothing to read, not as something to show. The store no
  // longer writes "", and this is the belt to that pair of braces: a sheet whose
  // paragraph is empty renders as a lone "Back to the room" button hanging over
  // the room, which is how this was first noticed.
  if (consequence !== null && consequence.trim() !== "") {
    if (handedTo) return <Handover to={handedTo} line={consequence} />;
    // Whoever you were dealing with is still in front of you, and it shows.
    const them = backed
      ? candidateSpeaker(backed)
      : ((reaction?.who ? speakerOf(reaction.who) : null) ??
        walkInNow(stage, currentUnit())?.speaker ??
        (scene && scene.speaker !== "room" ? speakerOf(scene.speaker) : null) ??
        whoElse);
    return (
      <Sheet
        label="A decision"
        speaker={reaction && them ? { ...them, look: withMood(them.look, reaction.mood) } : them}
        held
        line={consequence}
        head={
          <>
            {backed && (
              <p className="text-xs leading-relaxed text-muted">
                You backed <span className="text-gold">{backed.name}</span> on that one.
              </p>
            )}
            {reaction && them && <Taken name={them.name} reaction={reaction} />}
          </>
        }
      >
        <button
          onClick={advance}
          className="mt-5 rounded-lg border border-line/70 px-4 py-1.5 text-xs text-muted transition hover:border-gold/60 hover:text-text"
        >
          {backed ? (lastQuestion ? "Decide who gets it" : "Ask the next question") : onLabel}
        </button>
      </Sheet>
    );
  }

  // A generated question stands in the scene's place until it is answered. It
  // uses the same sheet, the same prompt shape and the same option buttons as an
  // authored decision, and carries no badge, no spinner and no "AI" anywhere: a
  // player who could tell which questions were written would answer them
  // differently, and the measurement would stop measuring.
  if (sceneBeat) return <SceneBeat />;

  if (!scene) return <NotAScene speaker={whoElse} />;
  // You are the one asking here, and the candidates answer (candidates.ts).
  if (isInterview(scene.unitId)) return <CandidateInterview stage={stage} scene={scene} />;
  // The person the scene is about stands behind the box; "room" is the box with
  // nobody behind it. The prompt itself is the workbook's narration ("A regular
  // customer asks if you carry oat milk"), so it is not put in their mouth.
  // On a shift at the till, "a customer" is whoever has just walked up to it.
  const walkIn = walkInNow(currentStage(), currentUnit());
  const speaker =
    walkIn?.speaker ?? (scene.speaker === "room" ? null : speakerFor(scene.speaker as CastId));

  return (
    <Sheet
      label="A decision"
      speaker={speaker}
      line={scene.prompt}
      head={
        scene.stage ? (
          <p className="mb-1 text-sm italic leading-relaxed text-muted">{scene.stage}</p>
        ) : undefined
      }
    >
      {scene.open ? (
        <OpenAnswer unitId={scene.unitId} />
      ) : (
        <ul className="space-y-2">
          {options.map((o) => (
            <li key={o.id}>
              <ChoiceButton onClick={() => void choose(o.id)}>{o.text}</ChoiceButton>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}

/** Whoever you just answered, taking it in. */
function Thinking({ speaker }: { speaker: Speaker | null }) {
  // Who it was when they started: the room may move on to the next scene
  // underneath, and this must not turn into somebody else halfway.
  const [who] = useState(speaker);
  const name = who?.name === "Customer" ? "The customer" : who?.name;
  return (
    <Sheet label="They are thinking" speaker={who} held>
      <div role="status" className="flex min-h-[3rem] items-center gap-3 text-sm text-muted">
        <ThinkingDots />
        {name ? `${name} is thinking about it…` : "Seeing what happens…"}
      </div>
    </Sheet>
  );
}

/**
 * How they took it: the face in a word, for anybody who cannot see it, and what
 * they say. Then the label for what came of it, which is a different thing — a
 * customer can be happy with an answer that fixed nothing.
 */
function Taken({ name, reaction }: { name: string; reaction: Reaction }) {
  return (
    <div className="mb-1">
      <p className="text-xs text-muted">
        <span className="uppercase tracking-widest text-gold">Right now</span>
        <span aria-hidden> · </span>
        <span className="sr-only">: </span>
        {name === "Customer" ? "The customer" : name} looks {MOOD_WORD[reaction.mood]}
      </p>
      {reaction.says && (
        <p className="mt-1 text-base leading-relaxed text-text">“{reaction.says}”</p>
      )}
      <p className="mt-3 border-t border-line/50 pt-3 text-xs uppercase tracking-widest text-gold">
        What happened next
      </p>
    </div>
  );
}

/** The café has a new owner, and all three of them know it. */
function Handover({ to, line }: { to: string; line: string }) {
  const candidates = currentStage().successors ?? [];
  const chosen = candidates.find((c) => c.key === to);
  if (!chosen) return null;
  const them = candidateSpeaker(chosen);
  const { chosen: reaction } = HANDOVER[to];
  return (
    <Sheet
      label="A decision"
      speaker={{ ...them, look: withMood(them.look, reaction.mood) }}
      held
      line={line}
      head={<Taken name={chosen.name} reaction={reaction} />}
    >
      <ul className="grid gap-3 sm:grid-cols-2">
        {candidates
          .filter((c) => c.key !== to)
          .map((c) => {
            const other = candidateSpeaker(c);
            const took = HANDOVER[c.key].passedOver;
            return (
              <li
                key={c.key}
                className="flex items-end gap-3 rounded-xl border border-line/70 bg-surface-2/50 px-3 pt-2"
              >
                <Portrait
                  look={withMood(other.look, took.mood)}
                  artId={other.id}
                  className="h-24 w-auto shrink-0"
                />
                <div className="self-center pb-2">
                  <p className="text-xs text-muted">
                    {c.name} looks {MOOD_WORD[took.mood]}
                  </p>
                  <p className="mt-0.5 text-sm leading-relaxed text-text">“{took.says}”</p>
                </div>
              </li>
            );
          })}
      </ul>
      <button
        onClick={dismissConsequence}
        className="mt-5 rounded-lg border border-line/70 px-4 py-1.5 text-xs text-muted transition hover:border-gold/60 hover:text-text"
      >
        Say goodbye
      </button>
    </Sheet>
  );
}

/**
 * An open scene answered in the player's own words.
 *
 * Deliberately the same box, the same hint and the same key handling as the
 * interview (`QA.tsx`) — a scenario and an interview question are the same act
 * for the player now, and two different-looking text boxes in one room would
 * imply a difference that is not there.
 *
 * The box is `AnswerBox`, which owns the keys (Enter is a new line, Ctrl+Enter
 * sends) and keeps an unsent draft.
 */
/**
 * "Priya: " goes in front of a line only when the line does not already name
 * her. Most follow-ups are narrated and quote their speaker themselves ("Ray's
 * truck is at your kerb…", "Priya: “Do we…”"), and a second label reads as a
 * stutter.
 */
function labelSpeaker(name: string | null | undefined, prompt: string): boolean {
  if (!name) return false;
  return !new RegExp(`\\b${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`).test(prompt);
}

function OpenAnswer({ unitId }: { unitId: string }) {
  const runId = useJourneyStore((s) => s.runId);
  return (
    <AnswerBox
      id={`scene-${unitId}`}
      draftKey={`${runId ?? "new"}:${unitId}`}
      placeholder="Describe what you would do, or use the microphone."
      dictationLabel="your answer to this scene"
      sendLabel="Answer"
      onSend={(text) => void answerScene(text)}
    />
  );
}

/**
 * The two things a stage can ask that are not a one-beat scene.
 *
 * A CEO scene is one of the authored decision trees played whole — seed, then
 * the branch-specific follow-up — so its prose comes from `trees.ts` rather than
 * from the journey's own content. The succession ends on choosing a person, once
 * you have interviewed all three.
 */
function NotAScene({ speaker }: { speaker: Speaker | null }) {
  const item = currentItem();
  if (item?.kind === "tree") return <TreeBeat speaker={speaker} />;
  if (item?.kind === "pick") return <Successors />;
  return null;
}

/**
 * One of the two or three questions a scenario scene generates from what this
 * player actually said.
 *
 * Two shapes, and which one arrives is the server's decision rather than this
 * component's: an OPEN scene generates open questions, so the beat comes back
 * with no options and is answered in prose (ADR-008 §1). A lettered scene — the
 * CEO trees — still generates a trio, and those are run through
 * presentationOrder like every other decision so the server's shuffle and the
 * client's ordering agree and position carries nothing.
 *
 * Rendering the trio when there is one and the box when there is not is the
 * whole of the difference. A player answering a written question after writing
 * their way through the scene should not notice a seam.
 */
function SceneBeat() {
  const beat = useJourneyStore((s) => s.sceneBeat);
  const options = useMemo(
    () =>
      beat
        ? presentationOrder(
            `${beat.unitId}:${beat.followupId}`,
            [],
            beat.options.map((o) => ({ id: o.id, text: o.text })),
          )
        : [],
    [beat],
  );
  if (!beat) return null;

  return (
    <Sheet
      label="A decision"
      head={
        <p className="text-sm leading-relaxed text-text">
          {labelSpeaker(beat.speakerName, beat.prompt) && (
            <span className="font-semibold text-gold">{beat.speakerName}: </span>
          )}
          {beat.prompt}
        </p>
      }
    >
      {options.length === 0 ? (
        // Keyed on the question so the box is empty for each one rather than
        // inheriting the last answer's text.
        <OpenReply key={beat.followupId} unitId={beat.followupId} />
      ) : (
        <ul className="space-y-2">
          {options.map((o) => (
            <li key={o.id}>
              <ChoiceButton onClick={() => void answerSceneBeat(o.id)}>{o.text}</ChoiceButton>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  );
}

/**
 * The box a generated question is answered in.
 *
 * Deliberately the same box as `OpenAnswer` above and as the interview's — the
 * player is doing one thing, in one room, and three text boxes that looked
 * different would imply three different acts.
 */
function OpenReply({ unitId }: { unitId: string }) {
  const runId = useJourneyStore((s) => s.runId);
  return (
    <AnswerBox
      id={`beat-${unitId}`}
      draftKey={`${runId ?? "new"}:${unitId}`}
      rows={3}
      placeholder="Type your reply, or use the microphone."
      dictationLabel="your reply"
      sendLabel="Answer"
      onSend={(text) => void answerSceneBeatText(text)}
    />
  );
}

function TreeBeat({ speaker: whoElse }: { speaker: Speaker | null }) {
  const taken = useJourneyStore((s) => s.taken);
  const transferBeat = useJourneyStore((s) => s.transferBeat);
  const item = currentItem();
  if (item?.kind !== "tree") return null;
  const tree = treeFor(item.tree.activityId);
  if (!tree) return null;

  // The third beat: written for the path this player actually took, once the
  // seed and follow-up have both landed (ADR-007 §16). Nothing here tells a
  // player it might be generated rather than authored — same sheet, same
  // shape, same absence of a spinner while it was still being written.
  const speaker = whoElse ?? walkInNow(currentStage(), currentUnit())?.speaker ?? null;
  if (taken.seed && taken.follow) {
    // Answered, and what came of it is on its way: nothing to ask meanwhile.
    if (!transferBeat || taken.transfer) return null;
    const options = presentationOrder(
      `${item.tree.unitId}:transfer`,
      [],
      transferBeat.options.map((o) => ({ id: o.id, text: o.text })),
    );
    return (
      <Sheet
        label="A decision"
        speaker={speaker}
        head={
          <p className="text-sm leading-relaxed text-text">
            {labelSpeaker(transferBeat.speakerName, transferBeat.prompt) && (
              <span className="font-semibold text-gold">{transferBeat.speakerName}: </span>
            )}
            {transferBeat.prompt}
          </p>
        }
      >
        <ul className="space-y-2">
          {options.map((o) => (
            <li key={o.id}>
              <ChoiceButton onClick={() => void chooseTransferBeat(o.id)}>{o.text}</ChoiceButton>
            </li>
          ))}
        </ul>
      </Sheet>
    );
  }

  // The seed first, then the branch the seed opened. The follow-up is
  // branch-specific: what you are asked second depends on what you did first.
  const onSeed = !taken.seed;
  const branch = onSeed ? null : tree.follow[taken.seed!];
  const prompt = onSeed ? tree.prompt : (branch?.prompt ?? "");
  const choices = onSeed ? tree.seed : (branch?.choices ?? []);
  const options = presentationOrder(
    `${item.tree.unitId}:${onSeed ? "seed" : taken.seed}`,
    [],
    choices.map((c) => ({ id: c.id, text: c.text })),
  );

  // Whoever brought this decision to your table stands behind it.
  return (
    <Sheet label="A decision" speaker={speaker}>
      {onSeed && tree.stage && (
        <p className="mb-4 text-sm leading-relaxed text-muted">{tree.stage}</p>
      )}
      <p className="text-sm leading-relaxed text-text">{prompt}</p>
      <ul className="mt-5 space-y-2">
        {options.map((o) => (
          <li key={o.id}>
            <ChoiceButton onClick={() => chooseTreeBeat(onSeed ? "seed" : "follow", o.id)}>
              {o.text}
            </ChoiceButton>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

/**
 * Three people who want the café.
 *
 * Each card carries the same three lines — what they are, what is good, what to
 * watch — because a candidate described in more detail than the others is a
 * candidate the layout is recommending.
 */
function Successors() {
  const stage = currentStage();
  const candidates = stage.successors ?? [];
  const options = presentationOrder(
    stage.pickUnitId ?? stage.id,
    [],
    candidates.map((c) => c),
  );

  return (
    <Sheet label="A decision">
      <p className="text-sm leading-relaxed text-text">
        You have heard all three. You can only hand it to one.
      </p>
      <ul className="mt-5 space-y-2">
        {options.map((c) => (
          <li key={c.key}>
            <ChoiceButton onClick={() => pickSuccessor(c.key)}>
              <span className="block text-sm font-medium text-gold">{c.name}</span>
              <span className="mt-1 block text-sm leading-relaxed text-text">{c.profile}</span>
              <span className="mt-1 block text-xs leading-relaxed text-muted">{c.positive}</span>
              <span className="mt-0.5 block text-xs leading-relaxed text-muted">{c.watchOut}</span>
            </ChoiceButton>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
