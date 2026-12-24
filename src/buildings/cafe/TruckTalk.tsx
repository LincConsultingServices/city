// The talking parts of the food truck level that are not the decision itself:
// Ray's pitch, the errands of the first Saturday, and the things there are to
// read. The decision is still Decision.tsx, wherever you are standing.
import { useState } from "react";
import { audio } from "@/framework/audio/audioManager";
import type { TruckTask } from "@/framework/city/foodTruck";
import { Sheet } from "./Sheet";
import { speakerOf } from "./counterShift";
import { finishTruckTask, hearPitch, useJourneyStore } from "./journeyStore";
import { NOTICES, PITCH, talksFor } from "./truckLevel";

const button =
  "rounded-lg bg-gold px-5 py-2 text-sm font-medium text-ink transition hover:brightness-110";

export function Pitch() {
  return (
    <Sheet label="Ray is speaking" speaker={speakerOf("ray")} line={PITCH.line}>
      <button
        autoFocus
        onClick={() => {
          audio.play("ui_click");
          hearPitch();
        }}
        className={button}
      >
        {PITCH.ok}
      </button>
    </Sheet>
  );
}

/** An errand: one or two people with a line each, and then it is done. */
export function Errand({ task, onDone }: { task: TruckTask; onDone: () => void }) {
  const seed = useJourneyStore((s) => s.taken.seed);
  const [n, setN] = useState(0);
  const talks = talksFor(task, seed);
  const talk = talks[Math.min(n, talks.length - 1)];
  const speaker = typeof talk.speaker === "string" ? speakerOf(talk.speaker) : talk.speaker;
  return (
    <Sheet
      key={n}
      label={`${speaker?.name ?? "Somebody"} is speaking`}
      speaker={speaker}
      line={talk.line}
    >
      <button
        autoFocus
        onClick={() => {
          audio.play(task === "deliver" ? "cafe_cup" : "ui_click");
          if (n + 1 < talks.length) setN(n + 1);
          else {
            finishTruckTask(task);
            onDone();
          }
        }}
        className={button}
      >
        {talk.ok}
      </button>
    </Sheet>
  );
}

export function NoticeSheet({ id, onClose }: { id: "menu" | "cab"; onClose: () => void }) {
  const n = NOTICES[id];
  return (
    <Sheet
      label={n.title}
      head={<h2 className="font-display text-lg font-semibold text-gold">{n.title}</h2>}
    >
      <ul className="space-y-1.5">
        {n.lines.map((l) => (
          <li
            key={l.text}
            className="flex items-baseline gap-3 border-b border-dashed border-line/50 pb-1.5 text-sm"
          >
            <span className="flex-1 text-text">{l.text}</span>
            {l.detail && <span className="tabular-nums text-gold/90">{l.detail}</span>}
          </li>
        ))}
      </ul>
      {n.note && <p className="mt-3 text-sm text-muted">{n.note}</p>}
      <button
        autoFocus
        onClick={() => {
          audio.play("ui_close");
          onClose();
        }}
        className={`mt-4 ${button}`}
      >
        Okay
        <span className="ml-2 rounded bg-ink/15 px-1.5 py-0.5 text-[10px]">Esc</span>
      </button>
    </Sheet>
  );
}
