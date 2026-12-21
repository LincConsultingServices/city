// The bank's "Next stage" card: StageIntroCard, filled in from the chapter
// it introduces (chapters.ts) and its words (stageIntros.ts).
import { Portrait } from "@/ui/Portrait";
import { StageIntroCard } from "@/ui/StageIntroCard";
import { BANK_CAST } from "@/ui/characters";
import { chapterById, type ChapterId } from "./chapters";
import { STAGE_INTROS } from "./stageIntros";

export function BankStageIntro({ chapter, onGo }: { chapter: ChapterId; onGo: () => void }) {
  const c = chapterById(chapter);
  const words = STAGE_INTROS[chapter];
  const who = BANK_CAST[c.staff];
  return (
    <StageIntroCard
      eyebrow={`Chapter ${chapter}`}
      title={c.title}
      blurb={words.blurb}
      steps={words.steps}
      tip={words.tip}
      hero={words.hero}
      portrait={<Portrait look={who.look} artId={c.staff} className="h-full w-full" />}
      host={`${who.name} · ${who.role}`}
      onGo={onGo}
    />
  );
}
