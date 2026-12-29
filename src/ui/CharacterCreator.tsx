// Who you are in CEO City — made once, before the city opens.
//
// Everything chosen here becomes the player's identity
// (framework/player/identity.ts): the figure on the street and in every room,
// the portrait opposite every person who talks to them, the name on the HUD
// and in a manager's greeting. The preview shows both — the portrait and the
// walking figure — and in the three things they will wear: their own clothes,
// the café's uniform, and the suit they will earn.
//
// Every choice has its name under it but one: a body shape is only ever a
// picture. Nobody should have to pick the adjective for their own body.
import { useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { audio } from "@/framework/audio/audioManager";
import { useAuth } from "@/framework/auth/AuthProvider";
import {
  BEARDS,
  BUILDS_FOR,
  CAP_COLOURS,
  CLOTHES,
  EARRINGS,
  EYE_COLOURS,
  FACES_FOR,
  GENDERS,
  GLASSES,
  HAIRSTYLES,
  HAIRSTYLES_FOR,
  HAIR_COLOURS,
  NAME_MAX,
  OUTFIT_COLOURS,
  SECOND_COLOUR,
  SHOE_COLOURS,
  SKIN_TONES,
  SUIT_COLOURS,
  TROUSER_COLOURS,
  cleanName,
  defaultIdentity,
  lookOf,
  paletteFor,
  randomIdentity,
  useIdentity,
  withGender,
  type Build,
  type Gender,
  type PlayerIdentity,
  type Swatch,
} from "@/framework/player/identity";
import type { CharacterLook, PlayerOutfit } from "./characters";
import type { Cardinal } from "@/world/assets";
import { MorningCity } from "./MorningCity";
import { Portrait } from "./Portrait";
import { WorldFigurePreview } from "./WorldFigurePreview";

const hex = (n: number) => `#${n.toString(16).padStart(6, "0")}`;

const OUTFITS: { value: PlayerOutfit; label: string }[] = [
  { value: "casual", label: "Your clothes" },
  { value: "uniform", label: "Work uniform" },
  { value: "professional", label: "Suit" },
];

type Tab = "Face" | "Hair" | "Beard" | "Clothes" | "Suit" | "Extras";
const TABS_FOR: Record<Gender, readonly Tab[]> = {
  male: ["Face", "Hair", "Beard", "Clothes", "Suit", "Extras"],
  female: ["Face", "Hair", "Clothes", "Suit", "Extras"],
};

const TURN: Cardinal[] = ["S", "E", "N", "W"];

export function CharacterCreator({ onDone }: { onDone: () => void }) {
  const { user } = useAuth();
  const existing = useIdentity((s) => s.identity);
  const setIdentity = useIdentity((s) => s.setIdentity);
  /** What "Start again" goes back to: the character they came in with, or the default. */
  const start = useMemo(
    () => existing ?? defaultIdentity(user?.displayName?.split(" ")[0] ?? ""),
    // Fixed for the life of the screen — it should not chase the store.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [draft, setDraft] = useState<PlayerIdentity>(start);
  const [outfit, setOutfit] = useState<PlayerOutfit>("casual");
  const [tab, setTab] = useState<Tab>("Hair");
  const [turn, setTurn] = useState(0);
  const nameId = useId();
  const tabsId = useId();

  const name = cleanName(draft.name);
  const set = (patch: Partial<PlayerIdentity>) => setDraft((d) => ({ ...d, ...patch }));
  /** A change to their own clothes is shown on their own clothes. */
  const wear = (patch: Partial<PlayerIdentity>) => {
    set(patch);
    setOutfit("casual");
  };
  // The small pictures are of them, with nothing on top hiding what is chosen.
  const own: CharacterLook = {
    ...lookOf(draft, "casual"),
    hat: undefined,
    sunglasses: undefined,
  };

  const tabs = TABS_FOR[draft.gender];
  /** The suit is shown on them while they are choosing it. */
  const openTab = (next: Tab) => {
    if (next === "Suit") setOutfit("professional");
    else if (tab === "Suit") setOutfit("casual");
    setTab(next);
  };

  /** Hair and beard as each gender last had them, so looking at the other loses nothing. */
  const left = useRef<Partial<Record<Gender, Partial<PlayerIdentity>>>>({});
  const chooseGender = (gender: Gender) => {
    if (gender === draft.gender) return;
    left.current[draft.gender] = { hairStyle: draft.hairStyle, beard: draft.beard };
    setDraft({ ...withGender(draft, gender), ...left.current[gender] });
    if (!TABS_FOR[gender].includes(tab)) openTab("Hair");
  };

  // A character from before the styles were split may have one of the others'.
  const offered = HAIRSTYLES_FOR[draft.gender];
  const kept = HAIRSTYLES.filter(
    (h) => draft.gender === start.gender && h.value === start.hairStyle && !offered.includes(h),
  );

  /** Face shapes are shown with the hair back, or long hair would hide the difference. */
  const offTheFace = draft.gender === "female" ? "bun" : "buzz";

  const confirm = () => {
    if (!name) return;
    audio.play("ui_confirm");
    setIdentity({ ...draft, name, confirmed: true });
    onDone();
  };

  const moveTab = (e: KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    const next = tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length];
    openTab(next);
    document.getElementById(`${tabsId}-${next}`)?.focus();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="creator-title"
      className="theme-morning absolute inset-0 z-50 overflow-hidden text-text"
    >
      <MorningCity className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-0 flex overflow-y-auto">
        <div className="m-auto flex w-full max-w-6xl flex-col gap-5 px-4 py-5 md:grid md:h-full md:max-h-[44rem] md:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] md:gap-8 md:px-6">
          {/* ── The character ───────────────────────────────────────── */}
          <section aria-label="Preview" className="flex min-h-0 flex-col">
            <header>
              <h1
                id="creator-title"
                className="font-display text-3xl font-semibold leading-tight text-text"
              >
                Create your character
              </h1>
              <p className="mt-1 text-sm text-text/85">
                Good morning! Choose how you&apos;d like to look in the city.
              </p>
            </header>

            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3 pt-4">
              <div className="relative aspect-square w-full max-w-[min(26rem,calc(100dvh-15.5rem))] min-w-[13rem]">
                <div className="absolute inset-0 flex items-end justify-center overflow-hidden rounded-3xl border-[6px] border-white bg-gradient-to-b from-[#fffaf0] to-[#fdebcb] shadow-xl shadow-[#2b3a5a]/30">
                  <Portrait
                    look={lookOf(draft, outfit)}
                    title={name || "Your character"}
                    className="block h-[97%] w-auto"
                  />
                </div>
                {/* The same person as they will be seen walking about. */}
                <div className="absolute -bottom-2 -right-2 flex flex-col items-center rounded-2xl border border-line bg-white px-1.5 pb-1.5 shadow-lg shadow-[#2b3a5a]/25">
                  <WorldFigurePreview
                    palette={paletteFor(draft, outfit)}
                    facing={TURN[turn]}
                    width={68}
                  />
                  <button
                    type="button"
                    onClick={() => setTurn((t) => (t + 1) % TURN.length)}
                    className="rounded-full border border-line px-2.5 py-0.5 text-xs text-muted transition hover:border-accent hover:text-text"
                  >
                    Turn ↻
                  </button>
                </div>
              </div>

              <p className="max-w-full truncate rounded-full bg-white px-6 py-1.5 font-display text-xl text-text shadow-md shadow-[#2b3a5a]/20">
                {name || "Your name"}
              </p>
              <div
                role="radiogroup"
                aria-label="Preview outfit"
                className="flex flex-wrap justify-center gap-1 rounded-full bg-white/90 p-1 shadow-md shadow-[#2b3a5a]/20"
              >
                {OUTFITS.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={outfit === o.value}
                    onClick={() => setOutfit(o.value)}
                    className={`rounded-full px-3 py-1 text-xs transition ${
                      outfit === o.value
                        ? "bg-text font-medium text-white"
                        : "text-muted hover:text-text"
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* ── The choices ─────────────────────────────────────────── */}
          <section
            aria-label="Your character"
            className="flex min-h-0 flex-col rounded-3xl bg-white/[0.97] p-5 shadow-2xl shadow-[#2b3a5a]/30 sm:px-6"
          >
            <div className="flex flex-wrap items-end gap-x-5 gap-y-3">
              <div className="min-w-[10rem] flex-1">
                <label htmlFor={nameId} className="mb-1 block text-xs text-muted">
                  Enter your name
                </label>
                <input
                  id={nameId}
                  autoFocus
                  value={draft.name}
                  maxLength={NAME_MAX}
                  onChange={(e) => set({ name: e.target.value })}
                  className="h-11 w-full rounded-xl border border-line bg-white px-3 text-base text-text focus:border-accent focus:outline-none focus:ring-2 focus:ring-gold/50"
                />
              </div>
              <Choice label="Gender">
                <div className="flex h-11 overflow-hidden rounded-xl border border-line bg-white">
                  {GENDERS.map((g) => (
                    <button
                      key={g.value}
                      type="button"
                      role="radio"
                      aria-checked={draft.gender === g.value}
                      onClick={() => chooseGender(g.value)}
                      className={`px-3.5 text-sm transition ${
                        draft.gender === g.value
                          ? "bg-gold/30 font-medium text-text"
                          : "text-muted hover:text-text"
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              </Choice>
              <Pictures
                label="Body shape"
                options={inOrder(BUILDS_FOR[draft.gender])}
                value={draft.build}
                onPick={(v) => set({ build: v })}
                className="flex gap-1.5"
                size="h-11 w-11 p-1"
                draw={(v) => <BodyPicture build={v} female={draft.gender === "female"} />}
              />
            </div>

            <div
              role="tablist"
              aria-label="What to change"
              onKeyDown={moveTab}
              className="mt-3 flex overflow-x-auto border-b border-line sm:gap-1"
            >
              {tabs.map((t) => (
                <button
                  key={t}
                  id={`${tabsId}-${t}`}
                  type="button"
                  role="tab"
                  aria-selected={tab === t}
                  aria-controls={`${tabsId}-panel`}
                  tabIndex={tab === t ? 0 : -1}
                  onClick={() => openTab(t)}
                  className={`border-b-[3px] px-2 py-2 sm:px-4 text-sm transition ${
                    tab === t
                      ? "border-gold font-semibold text-accent"
                      : "border-transparent text-muted hover:text-text"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            <div
              id={`${tabsId}-panel`}
              role="tabpanel"
              aria-labelledby={`${tabsId}-${tab}`}
              className="-mx-2 min-h-0 flex-1 space-y-3 overflow-y-auto px-2 pb-1.5 pt-2.5"
            >
              {tab === "Face" && (
                <>
                  <div className="flex flex-wrap gap-x-10 gap-y-3">
                    <Pictures
                      label="Face shape"
                      options={FACES_FOR[draft.gender]}
                      value={draft.face}
                      onPick={(v) => set({ face: v })}
                      className="flex gap-2"
                      size="h-[5.5rem] w-20"
                      draw={(v) => (
                        <Portrait
                          look={{ ...own, face: v, hairStyle: offTheFace, beard: undefined }}
                          crop="face"
                        />
                      )}
                      named
                    />
                    <Chips
                      label="Freckles"
                      options={[
                        { value: false, label: "None" },
                        { value: true, label: "Freckles" },
                      ]}
                      value={draft.freckles}
                      onPick={(v) => set({ freckles: v })}
                    />
                  </div>
                  <Swatches
                    label="Skin tone"
                    options={SKIN_TONES}
                    value={draft.skin}
                    onPick={(v) => set({ skin: v })}
                  />
                  <Swatches
                    label="Eye colour"
                    options={EYE_COLOURS}
                    value={draft.eyes}
                    onPick={(v) => set({ eyes: v })}
                  />
                </>
              )}

              {tab === "Hair" && (
                <>
                  <Pictures
                    label="Hairstyle"
                    options={[...offered, ...kept]}
                    value={draft.hairStyle}
                    onPick={(v) => set({ hairStyle: v })}
                    className={EIGHT}
                    size={EIGHT_SIZE}
                    draw={(v) => <Portrait look={{ ...own, hairStyle: v }} crop="head" />}
                    named
                  />
                  <Swatches
                    label="Hair colour"
                    options={HAIR_COLOURS}
                    value={draft.hair}
                    onPick={(v) => set({ hair: v })}
                  />
                </>
              )}

              {tab === "Beard" && (
                <>
                  <Pictures
                    label="Beard"
                    options={BEARDS}
                    value={draft.beard}
                    onPick={(v) => set({ beard: v })}
                    className={EIGHT}
                    size={EIGHT_SIZE}
                    draw={(v) => (
                      <Portrait
                        look={{ ...own, beard: v === "none" ? undefined : v }}
                        crop="beard"
                      />
                    )}
                    named
                  />
                  <p className="text-xs text-muted">Your beard is the same colour as your hair.</p>
                </>
              )}

              {tab === "Clothes" && (
                <div className="space-y-2">
                  <Pictures
                    label="What you wear"
                    options={CLOTHES}
                    value={draft.clothes}
                    onPick={(v) => wear({ clothes: v })}
                    className="grid grid-cols-4 gap-2 sm:grid-cols-7"
                    size="aspect-[3/2] w-full"
                    draw={(v) => <Portrait look={{ ...own, clothes: v }} crop="clothes" />}
                    named
                  />
                  <Swatches
                    label="Main colour"
                    options={OUTFIT_COLOURS}
                    value={draft.top}
                    onPick={(v) => wear({ top: v })}
                    close
                  />
                  <Swatches
                    label={SECOND_COLOUR[draft.clothes]}
                    options={OUTFIT_COLOURS}
                    value={draft.accent}
                    onPick={(v) => wear({ accent: v })}
                    close
                  />
                  <div className="grid gap-y-2 lg:grid-cols-[8fr_6fr]">
                    <Swatches
                      label="Trousers"
                      options={TROUSER_COLOURS}
                      value={draft.legs}
                      onPick={(v) => wear({ legs: v })}
                      close
                    />
                    <Swatches
                      label="Shoes"
                      options={SHOE_COLOURS}
                      value={draft.shoes}
                      onPick={(v) => set({ shoes: v })}
                      close
                    />
                  </div>
                </div>
              )}

              {tab === "Suit" && (
                <>
                  <Pictures
                    label="Your suit"
                    options={SUIT_COLOURS}
                    value={draft.suit}
                    onPick={(v) => {
                      set({ suit: v });
                      setOutfit("professional");
                    }}
                    className="grid grid-cols-3 gap-2"
                    size="h-[5.25rem] w-full [@media(min-height:720px)]:h-32"
                    draw={(v) => (
                      <Portrait
                        look={{ ...lookOf({ ...draft, suit: v }, "professional") }}
                        crop="clothes"
                      />
                    )}
                    named
                  />
                  <p className="text-xs text-muted">
                    You&apos;ll wear this later in the game, once you&apos;re promoted. The tie
                    matches the main colour of your clothes.
                  </p>
                </>
              )}

              {tab === "Extras" && (
                <>
                  <Chips
                    label="Glasses"
                    options={GLASSES}
                    value={draft.glasses}
                    onPick={(v) => set({ glasses: v })}
                    dot
                  />
                  <Chips
                    label="Earrings"
                    options={EARRINGS}
                    value={draft.earrings}
                    onPick={(v) => set({ earrings: v })}
                  />
                  <Chips
                    label="Cap"
                    options={CAP_COLOURS}
                    value={draft.cap}
                    onPick={(v) => wear({ cap: v })}
                    dot
                  />
                  <Chips
                    label="Sunglasses"
                    options={[
                      { value: false, label: "None" },
                      { value: true, label: "On top of your head" },
                    ]}
                    value={draft.sunglasses}
                    onPick={(v) => wear({ sunglasses: v })}
                  />
                </>
              )}
            </div>

            <footer className="flex flex-wrap items-center gap-2 border-t border-line/60 pt-3">
              <button
                type="button"
                onClick={() => {
                  audio.play("ui_click");
                  // Within the gender they chose.
                  setDraft((d) => randomIdentity(d.name, Math.random, d.gender));
                }}
                className="rounded-xl border border-line bg-white px-4 py-2 text-sm text-text transition hover:border-accent"
              >
                Surprise me
              </button>
              <button
                type="button"
                onClick={() => {
                  audio.play("ui_click");
                  setDraft(start);
                  setOutfit("casual");
                }}
                className="rounded-xl border border-line bg-white px-4 py-2 text-sm text-muted transition hover:border-accent hover:text-text"
              >
                Start again
              </button>
              <span role="status" className="ml-auto text-xs text-muted">
                {name ? "" : "Enter your name to continue."}
              </span>
              <button
                type="button"
                onClick={confirm}
                disabled={!name}
                className="rounded-xl bg-gold px-6 py-2.5 text-sm font-semibold text-ink transition hover:brightness-105 disabled:opacity-40"
              >
                Enter the city →
              </button>
            </footer>
          </section>
        </div>
      </div>
    </div>
  );
}

/** Two rows of four pictures, taller when the window has the room. */
const EIGHT = "grid grid-cols-4 gap-2";
const EIGHT_SIZE = "h-[5.25rem] w-full [@media(min-height:720px)]:h-32";

/** By number, so the pictures run in order whichever one is the default. */
const inOrder = <T,>(options: readonly { value: T; label: string }[]) =>
  [...options].sort((a, b) => a.label.localeCompare(b.label));

/** A small figure for a body shape: plain, one colour, and without a word on it. */
function BodyPicture({ build, female }: { build: Build; female: boolean }) {
  const w = build === "slim" ? 8 : build === "average" ? 10 : 12.5;
  const l = 20 - w;
  const r = 20 + w;
  const waist = female ? 3 : 0;
  return (
    <svg viewBox="0 0 40 46" aria-hidden="true" className="h-full w-full fill-current">
      <circle cx="20" cy="9" r="6.5" />
      <path
        d={`M${l} 44 C ${l} 38, ${l + waist} 35, ${l + waist} 31 C ${l + waist} 28, ${l} 28, ${l} 26 Q ${l} 18 20 18 Q ${r} 18 ${r} 26 C ${r} 28, ${r - waist} 28, ${r - waist} 31 C ${r - waist} 35, ${r} 38, ${r} 44 Z`}
      />
    </svg>
  );
}

/** A labelled group where one thing is chosen. */
function Choice({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="radiogroup" aria-label={label}>
      <p aria-hidden="true" className="mb-1 text-xs text-muted">
        {label}
      </p>
      {children}
    </div>
  );
}

/** Choices shown as pictures, each with its name under it when `named`. */
function Pictures<T extends string | number>({
  label,
  options,
  value,
  onPick,
  draw,
  className,
  size,
  named,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onPick: (v: T) => void;
  draw: (v: T) => ReactNode;
  className: string;
  size: string;
  named?: boolean;
}) {
  return (
    <Choice label={label}>
      <div className={className}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            aria-label={o.label}
            onClick={() => onPick(o.value)}
            className="group block min-w-0"
          >
            <span
              className={`flex items-center justify-center overflow-hidden rounded-xl border-2 bg-surface-2 text-muted transition [&>svg]:h-full [&>svg]:w-full ${size} ${
                value === o.value
                  ? "border-gold ring-2 ring-gold/40"
                  : "border-line/70 group-hover:border-muted"
              }`}
            >
              {draw(o.value)}
            </span>
            {named && <Name chosen={value === o.value}>{o.label}</Name>}
          </button>
        ))}
      </div>
    </Choice>
  );
}

/** The name under a picture or a colour. */
function Name({ chosen, children }: { chosen: boolean; children: ReactNode }) {
  return (
    <span
      className={`mt-0.5 block text-center text-[11px] leading-4 ${
        chosen ? "font-semibold text-text" : "text-muted"
      }`}
    >
      {children}
    </span>
  );
}

/** A row of named colours; one is chosen. `close` packs them in, for short names. */
function Swatches({
  label,
  options,
  value,
  onPick,
  close,
}: {
  label: string;
  options: readonly Swatch[];
  value: number;
  onPick: (v: number) => void;
  close?: boolean;
}) {
  return (
    <Choice label={label}>
      <div
        className={`grid gap-y-1.5 ${
          close
            ? "grid-cols-[repeat(auto-fill,minmax(2.6rem,1fr))]"
            : "grid-cols-[repeat(auto-fill,minmax(3.75rem,1fr))]"
        }`}
      >
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            aria-label={o.label}
            onClick={() => onPick(o.value)}
            className="group flex min-w-0 flex-col items-center pt-[3px]"
          >
            <span
              className={`rounded-full border-2 border-white transition ${close ? "h-6 w-6" : "h-7 w-7"} ${
                value === o.value
                  ? "ring-[3px] ring-gold"
                  : "ring-1 ring-line group-hover:ring-2 group-hover:ring-muted"
              }`}
              style={{ backgroundColor: hex(o.value) }}
            />
            <Name chosen={value === o.value}>{o.label}</Name>
          </button>
        ))}
      </div>
    </Choice>
  );
}

/** A row of worded choices; one is chosen. `dot` shows a colour beside each. */
function Chips<T>({
  label,
  options,
  value,
  onPick,
  dot,
}: {
  label: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onPick: (v: T) => void;
  dot?: boolean;
}) {
  return (
    <Choice label={label}>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            onClick={() => onPick(o.value)}
            className={`flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm transition ${
              value === o.value
                ? "border-gold bg-gold/25 font-medium text-text"
                : "border-line bg-white text-muted hover:text-text"
            }`}
          >
            {dot && typeof o.value === "number" && (
              <span
                aria-hidden
                className="h-3 w-3 rounded-full ring-1 ring-line"
                style={{ backgroundColor: hex(o.value) }}
              />
            )}
            {o.label}
          </button>
        ))}
      </div>
    </Choice>
  );
}
