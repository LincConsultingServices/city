// The roadmap: every chapter at Meridian on one road, and where you are on it.
//
// Out of the way until it's wanted: a button at the right of the screen, and a
// drawer that slides up from the bottom. It never stops the room. Set off
// walking, press Esc, or click anywhere else, and it slides away. After each
// chapter it comes up by itself for a moment, and you move on to the next stop.
//
// The guide box says what to do now; this is the whole journey.
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/ui/Icon";
import { Portrait } from "@/ui/Portrait";
import { audio } from "@/framework/audio/audioManager";
import { currentIdentity, lookOf, useIdentity } from "@/framework/player/identity";
import { prefersReducedMotion } from "@/lib/motion";
import { CHAPTERS, type BankProgress, type Chapter, type ChapterId } from "./chapters";
import {
  CHAPTER_ABOUT,
  PEEK_MS,
  PEEK_WALK_MS,
  PER_ROW,
  ROAD_ROWS,
  stopAt,
  stopState,
  whereOnRoad,
  type StopState,
} from "./road";
import { useRoomStore } from "./roomStore";

type Checked = Exclude<ChapterId, 10>;

const DRAWER_ID = "bank-roadmap";
const WALK_KEYS = new Set(["w", "a", "s", "d", "arrowup", "arrowleft", "arrowdown", "arrowright"]);
/** The strip over each card that the road and your marker run along, in pixels. */
const STRIP = 76;
/** The road's height in that strip: the middle of the numbered stops. */
const ROAD_Y = 62;
/** Between the rows of stops. */
const ROW_GAP = 10;

const setRoadmap = useRoomStore.getState().setRoadmap;

export function Roadmap({
  progress,
  leadingTo,
  hidden,
  onCheck,
}: {
  progress: BankProgress;
  /** The chapter the guide box is on, if it is showing. */
  leadingTo: ChapterId | null;
  /** Something else has the screen. */
  hidden: boolean;
  onCheck: (id: Checked) => void;
}) {
  const view = useRoomStore((s) => s.roadmap);
  const shown = view !== null && !hidden;
  const done = progress.chapters;
  const here = whereOnRoad(done, leadingTo);
  const drawer = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  const toggle = () => {
    audio.play(shown ? "ui_close" : "ui_open");
    setRoadmap(shown ? null : { kind: "open" });
  };

  // Anything that isn't the roadmap puts it away: a card, a step, a click.
  useEffect(() => {
    if (hidden && view !== null) setRoadmap(null);
  }, [hidden, view]);
  useEffect(() => {
    if (!shown) return;
    const onKey = (e: KeyboardEvent) => {
      if (WALK_KEYS.has(e.key.toLowerCase())) setRoadmap(null);
    };
    const onDown = (e: PointerEvent) => {
      const at = e.target as Node;
      if (drawer.current?.contains(at) || button.current?.contains(at)) return;
      setRoadmap(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, [shown]);

  // Up by itself after a chapter: you start on the stop you finished, walk on
  // to the next, and it goes away again.
  const [from, setFrom] = useState<ChapterId | null>(null);
  useEffect(() => {
    if (view?.kind !== "peek") {
      setFrom(null);
      return;
    }
    setFrom(prefersReducedMotion() ? null : view.from);
    const walk = window.setTimeout(() => setFrom(null), PEEK_WALK_MS);
    const away = window.setTimeout(() => setRoadmap(null), PEEK_MS);
    return () => {
      window.clearTimeout(walk);
      window.clearTimeout(away);
    };
  }, [view]);

  return (
    <>
      {!hidden && (
        <button
          ref={button}
          onClick={toggle}
          aria-expanded={shown}
          aria-controls={DRAWER_ID}
          // On a narrow screen the open drawer reaches this far; it has its own ✕.
          className={`pointer-events-auto absolute right-0 top-1/2 z-30 flex -translate-y-1/2 flex-col items-center gap-1 rounded-l-2xl border border-r-0 border-line/70 bg-surface/95 px-3 py-3 text-text shadow-lg backdrop-blur transition hover:border-gold/60 hover:pr-4 ${
            shown ? "max-xl:hidden" : ""
          }`}
        >
          <RoadIcon />
          <span className="text-xs font-semibold">Roadmap</span>
          <span className="text-[11px] tabular-nums text-muted">
            {done.size} / {CHAPTERS.length}
          </span>
          <Icon name={shown ? "arrow-down" : "arrow-up"} className="h-3 w-3 text-gold" />
        </button>
      )}

      <div
        ref={drawer}
        id={DRAWER_ID}
        role="region"
        aria-label="Roadmap"
        className={`absolute inset-x-0 bottom-0 z-20 flex justify-center px-3 transition-[transform,visibility] duration-500 ease-out ${
          shown ? "visible translate-y-0" : "invisible translate-y-full"
        }`}
      >
        <div className="pointer-events-auto max-h-[78vh] w-full max-w-[66rem] overflow-y-auto rounded-t-3xl border border-b-0 border-line/70 bg-surface px-5 pb-4 pt-3 shadow-[0_-18px_50px_-18px_rgb(12_38_78/0.55)]">
          <div className="flex items-center gap-3">
            <p className="font-display text-lg font-semibold text-gold">Your road at Meridian</p>
            <p className="text-xs text-muted">
              {done.size} of {CHAPTERS.length} done
            </p>
            <button
              onClick={toggle}
              aria-label="Close the roadmap"
              className="ml-auto rounded-full border border-line/70 p-2 text-muted hover:text-text"
            >
              <Icon name="cross" className="h-3 w-3" />
            </button>
          </div>
          <Road
            progress={progress}
            here={here}
            marker={from ?? here ?? (CHAPTERS.length as ChapterId)}
            onCheck={onCheck}
          />
        </div>
      </div>
    </>
  );
}

function Road({
  progress,
  here,
  marker,
  onCheck,
}: {
  progress: BankProgress;
  here: ChapterId | null;
  /** The stop you are standing on: `here`, but for the walk between two stops. */
  marker: ChapterId;
  onCheck: (id: Checked) => void;
}) {
  const done = progress.chapters;
  const at = stopAt(marker);
  /** The road out of a stop is behind you once that stop is done. */
  const line = (passed: boolean) => (passed ? "border-[#143a6b]" : "border-dashed border-line");
  return (
    <div className="relative md:pr-5">
      {/* The bend: out of the last stop of the top row, round and down. */}
      <span
        aria-hidden
        className={`absolute right-0 hidden rounded-r-3xl border-[5px] border-l-0 md:block ${line(done.has(PER_ROW as ChapterId))}`}
        style={{
          left: `calc((100% - 1.25rem) * ${(PER_ROW - 0.5) / PER_ROW})`,
          top: ROAD_Y - 2,
          height: `calc(${100 / ROAD_ROWS}% + ${ROW_GAP / 2 + 5}px)`,
        }}
      />
      <ol
        className="relative grid grid-cols-1 gap-2 md:auto-rows-fr md:grid-cols-5 md:gap-x-0"
        style={{ rowGap: ROW_GAP }}
      >
        {CHAPTERS.map((c) => {
          const { col, row } = stopAt(c.id);
          const state = stopState(c.id, done, here);
          const back = row % 2 === 1;
          // In from the stop before, out to the one after; the bend joins the rows.
          const inLine = c.id % PER_ROW !== 1 && line(done.has((c.id - 1) as ChapterId));
          const outLine = c.id % PER_ROW !== 0 && line(state === "done");
          return (
            <li
              key={c.id}
              aria-current={state === "here" ? "step" : undefined}
              className="flex flex-col md:[grid-column:var(--col)] md:[grid-row:var(--row)]"
              style={{ "--col": col + 1, "--row": row + 1 } as React.CSSProperties}
            >
              <div className="relative hidden md:block" style={{ height: STRIP }} aria-hidden>
                {[back ? outLine : inLine, back ? inLine : outLine].map(
                  (l, half) =>
                    l && (
                      <span
                        key={half}
                        className={`absolute w-1/2 border-t-[5px] ${half === 0 ? "left-0" : "left-1/2"} ${l}`}
                        style={{ top: ROAD_Y - 2 }}
                      />
                    ),
                )}
                <Dot id={c.id} state={state} />
              </div>
              <Stop chapter={c} state={state} progress={progress} onCheck={onCheck} />
            </li>
          );
        })}
      </ol>
      {/* You, on the road. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-0 right-0 hidden md:block md:right-5"
      >
        <You
          sign={here !== null}
          style={{
            left: `${((at.col + 0.5) / PER_ROW) * 100}%`,
            top: `calc(${(at.row * 100) / ROAD_ROWS}% + ${at.row * (ROW_GAP / 2)}px)`,
          }}
        />
      </div>
    </div>
  );
}

const DOT: Record<StopState, string> = {
  done: "bg-[#143a6b] text-white",
  here: "bg-[#f08c00] text-white",
  ahead: "border-2 border-dashed border-line bg-surface text-muted",
};

function Dot({ id, state }: { id: ChapterId; state: StopState }) {
  return (
    <span
      className={`absolute left-1/2 grid h-7 w-7 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full text-xs font-semibold ${DOT[state]}`}
      style={{ top: ROAD_Y }}
    >
      {state === "done" ? (
        <Icon name="check" className="h-3.5 w-3.5" />
      ) : id === CHAPTERS.length ? (
        <Icon name="star" className="h-3.5 w-3.5" />
      ) : (
        id
      )}
    </span>
  );
}

const CARD: Record<StopState, string> = {
  done: "border-[#143a6b] bg-[#143a6b] text-white",
  here: "border-[#f08c00] bg-surface text-text shadow-[0_0_0_4px_rgb(240_140_0/0.18)]",
  ahead: "border-dashed border-line bg-surface-2/40 text-muted",
};

function Stop({
  chapter,
  state,
  progress,
  onCheck,
}: {
  chapter: Chapter;
  state: StopState;
  progress: BankProgress;
  onCheck: (id: Checked) => void;
}) {
  const { id } = chapter;
  const result = progress.checks[id];
  return (
    <div className={`mx-1.5 flex flex-1 flex-col rounded-xl border-2 px-3 py-2 ${CARD[state]}`}>
      <p className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider">
        <span className={state === "here" ? "text-[#b86200]" : "opacity-80"}>Chapter {id}</span>
        <span className="ml-auto flex items-center gap-1 normal-case tracking-normal">
          {state === "done" && (
            <>
              <Icon name="check" className="h-2.5 w-2.5" /> Done
            </>
          )}
          {state === "here" && <span className="text-[#b86200]">Now</span>}
          {state === "ahead" && <Icon name="locked" title="Not open yet" className="h-3 w-3" />}
        </span>
      </p>
      <p className="mt-0.5 font-display text-sm font-semibold leading-tight">{chapter.title}</p>
      <p className={`mt-0.5 text-xs leading-snug ${state === "done" ? "text-white/80" : ""}`}>
        {CHAPTER_ABOUT[id]}
      </p>
      {state === "done" && id !== 10 && (
        <button
          onClick={() => {
            audio.play("ui_open");
            onCheck(id);
          }}
          className="mt-auto self-start pt-1 text-[11px] font-semibold text-white underline underline-offset-2 hover:brightness-90"
        >
          {result ? `Quick check: ${result.score} of ${result.of} · try again` : "Quick check"}
        </button>
      )}
    </div>
  );
}

/** Your own face on a pin, standing at your stop. */
function You({ sign, style }: { sign: boolean; style: React.CSSProperties }) {
  const identity = useIdentity((s) => s.identity) ?? currentIdentity();
  return (
    <div className="absolute w-0 transition-[left,top] duration-1000 ease-in-out" style={style}>
      <div className="absolute left-0 top-0 h-11 w-11 -translate-x-1/2">
        <span className="absolute -bottom-0.5 left-1/2 h-3 w-3 -translate-x-1/2 rotate-45 bg-[#f08c00]" />
        <span className="absolute inset-0 overflow-hidden rounded-full border-[3px] border-[#f08c00] bg-[#dce8f8] shadow-md">
          <Portrait
            look={lookOf(identity)}
            className="absolute -top-2 left-1/2 h-[4.4rem] w-auto max-w-none -translate-x-1/2"
          />
        </span>
      </div>
      {sign && (
        <span className="absolute left-7 top-2 whitespace-nowrap rounded-full bg-[#f08c00] px-2 py-0.5 text-[10px] font-semibold text-white shadow">
          You are here
        </span>
      )}
    </div>
  );
}

/** A winding road, for the button. */
function RoadIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6 text-gold" fill="none" aria-hidden>
      <path
        d="M4 20h11a4 4 0 0 0 0-8H9a4 4 0 0 1 0-8h11"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="4" cy="20" r="2.4" fill="currentColor" />
      <circle cx="20" cy="4" r="2.4" fill="#f08c00" />
    </svg>
  );
}
