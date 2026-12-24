// The conversations of the argument between Tomas and Dev (dispute.ts), in the
// same box as every other decision in the room.
import { useState } from "react";
import { audio } from "@/framework/audio/audioManager";
import { presentationOrder } from "@/lib/decisionTree";
import { ChoiceButton, Sheet } from "./Sheet";
import { speakerOf } from "./counterShift";
import { choose } from "./journeyStore";
import {
  DISPUTE_UNIT,
  ROW_LINE,
  ROW_ROADS,
  SIDES,
  TOGETHER_LINE,
  TOGETHER_ROADS,
  heardOut,
  resetDispute,
  useDispute,
  waitForLull,
  type Party,
} from "./dispute";

export function ArgumentSheet() {
  const talk = useDispute((s) => s.talk);
  if (talk === null) return null;
  if (talk === "row") {
    return (
      <Roads
        line={ROW_LINE}
        beat="row"
        roads={ROW_ROADS}
        onTake={(id) => (id === "wait" ? waitForLull() : settle(id))}
      />
    );
  }
  if (talk === "together") {
    return <Roads line={TOGETHER_LINE} beat="together" roads={TOGETHER_ROADS} onTake={settle} />;
  }
  // Keyed, so the second person starts at the beginning of what they have to say.
  return <Side key={talk} who={talk} />;
}

/** The scene is decided: from here it is any other decision. */
function settle(letter: string): void {
  void choose(letter);
  resetDispute();
}

function Roads({
  line,
  beat,
  roads,
  onTake,
}: {
  line: string;
  beat: string;
  roads: readonly { id: string; text: string }[];
  onTake: (id: string) => void;
}) {
  const options = presentationOrder(`${DISPUTE_UNIT}:${beat}`, [], [...roads]);
  return (
    <Sheet label="A decision" line={line}>
      <ul className="space-y-2">
        {options.map((o) => (
          <li key={o.id}>
            <ChoiceButton onClick={() => onTake(o.id)}>{o.text}</ChoiceButton>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}

/** One of them on their own: what they are cross about, then the rest if you ask. */
function Side({ who }: { who: Party }) {
  const [asked, setAsked] = useState(false);
  const side = SIDES[who];
  const speaker = speakerOf(who);
  return (
    <Sheet
      key={asked ? "more" : "line"}
      label={`${speaker?.name ?? "They"} is speaking`}
      speaker={speaker}
      line={asked ? side.more : side.line}
    >
      <button
        autoFocus
        onClick={() => {
          audio.play("ui_click");
          if (asked) heardOut(who);
          else setAsked(true);
        }}
        className="rounded-lg bg-gold px-5 py-2 text-sm font-medium text-ink transition hover:brightness-110"
      >
        {asked ? "Thanks for telling me" : side.ask}
      </button>
    </Sheet>
  );
}
