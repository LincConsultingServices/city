// A moment, on screen: someone comes over and says their piece (moments.ts).
import { useState } from "react";
import { Modal } from "@/ui/Modal";
import { Portrait } from "@/ui/Portrait";
import { BANK_CAST, CAFE_CAST } from "@/ui/characters";
import { audio } from "@/framework/audio/audioManager";
import type { Moment } from "./moments";

const WHO = {
  marcus: { name: "Marcus", role: "the café regular", look: CAFE_CAST.marcus.look, art: "marcus" },
  daniel: {
    name: BANK_CAST.daniel.name,
    role: BANK_CAST.daniel.role,
    look: BANK_CAST.daniel.look,
    art: "bank_daniel",
  },
} as const;

export function MomentCard({ moment, onDone }: { moment: Moment; onDone: () => void }) {
  const [i, setI] = useState(0);
  const who = WHO[moment.speaker];
  const last = i >= moment.lines.length - 1;

  return (
    <Modal onClose={onDone} width="md">
      <div className="flex gap-4">
        <Portrait look={who.look} artId={who.art} className="h-36 w-auto shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-semibold text-gold">{who.name}</p>
          <p className="text-xs uppercase tracking-widest text-muted">
            {who.role} · {moment.action}
          </p>
          <p key={i} className="mt-3 animate-fade-in text-sm leading-relaxed text-text">
            “{moment.lines[i]}”
          </p>
        </div>
      </div>
      <div className="mt-5 flex items-center justify-between">
        <span className="text-xs tabular-nums text-muted">
          {moment.lines.length > 1 ? `${i + 1} / ${moment.lines.length}` : ""}
        </span>
        <button
          autoFocus
          onClick={() => {
            audio.play("ui_click");
            if (last) onDone();
            else setI(i + 1);
          }}
          className="rounded-full bg-gold px-5 py-2 text-sm font-semibold text-ink hover:brightness-110"
        >
          {last ? moment.reply : "Go on"}
        </button>
      </div>
    </Modal>
  );
}
