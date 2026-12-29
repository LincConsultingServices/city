// The bank's chapters (docs/Bank_Journey_Script.md), and which ones are done.
//
// A chapter is done when the player has done its main "Do it": the thing the
// chapter is about, never a money choice the script marks "not graded". So
// chapter 7 is done once the calculator has been tried, whether or not an FD
// was opened, and chapter 8 once the credit score has been read, whether or not
// anything was borrowed.
//
// Done chapters, and the quick-check scores, live in the bank's own saved
// document on the server (framework/session/sync), so they follow the player
// to another device. Once a chapter is done it stays done for as long as the
// account is open (withoutAccount): the tour stops the
// rule is worked out from are partly kept on this device only, and a player
// must never see a finished chapter un-finish itself on a new laptop.
import { create } from "zustand";
import type { BankAccount, Cheque, StatementLine } from "@/framework/api";
import { readSession, writeSession, writeSessionNow } from "@/framework/session/sync";
import type { Explored } from "./nextStep";
import type { StaffId } from "./cast";

export const BANK_BUILDING_ID = "bank";

export type ChapterId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10;

export interface Chapter {
  id: ChapterId;
  title: string;
  /** Who asks the quick check: the person the chapter is spent with. */
  staff: StaffId;
}

export const CHAPTERS: readonly Chapter[] = [
  { id: 1, title: "Welcome to Meridian", staff: "rosa" },
  { id: 2, title: "Your first account", staff: "daniel" },
  { id: 3, title: "Cash in, cash out", staff: "mei" },
  { id: 4, title: "The ATM and your card", staff: "ben" },
  { id: 5, title: "Cheques", staff: "omar" },
  { id: 6, title: "Moving money", staff: "daniel" },
  { id: 7, title: "Making money grow", staff: "farah" },
  { id: 8, title: "Borrowing", staff: "sofia" },
  { id: 9, title: "Staying safe", staff: "daniel" },
  { id: 10, title: "The manager's review", staff: "gregory" },
];

export const chapterById = (id: ChapterId): Chapter => CHAPTERS[id - 1];

/**
 * What finishes each chapter, as a place that is still closed puts it. These say
 * what the chapter is about and where to find it, never what to do with your
 * money: nobody has to save or borrow to finish one.
 */
export const CHAPTER_HOW: Readonly<Record<ChapterId, string>> = {
  1: "Talk to Rosa at the welcome desk. Walk round the bank with her, or skip the tour.",
  2: "Open your account with Daniel at New Accounts, and collect your debit card.",
  3: "Pay some cash in, then print your passbook to see it on paper.",
  4: "Take some cash out at one of the ATMs by the wall, with your card and PIN.",
  5: "Pay in a cheque, and let Omar at window 2 show you how to spot a bad one.",
  6: "Send money to someone, or have your café pay go into your account. Daniel can do both.",
  7: "Try Farah's calculator with an amount or a length of your own, or open a deposit.",
  8: "See your credit score with Sofia, and what a loan would cost you in total.",
  9: "Keep an eye on your phone when you're out in the city.",
  10: "Once chapters 2 to 8 are done, sit Mr Hale's review in his office.",
};

/** The first chapter not done yet, or null when they all are. */
export function nextChapter(done: ReadonlySet<ChapterId>): Chapter | null {
  return CHAPTERS.find((c) => !done.has(c.id)) ?? null;
}

/** What the rules look at: the bank as the server sends it, plus the tour. */
export interface ChapterInput {
  account: BankAccount | null;
  statement: readonly StatementLine[];
  cheques: readonly Cheque[];
  explored: ReadonlySet<Explored>;
  /** How many fixed or recurring deposits you have, or have had. */
  deposits?: number;
  /** How many loans you have, or have had. */
  loans?: number;
}

/** The chapters whose main task is done right now (chapter 10 is the review). */
export function chaptersDoneNow(s: ChapterInput): ChapterId[] {
  const a = s.account;
  // Chapter 1 is Rosa's tour, taken or skipped (tour.ts). Anyone with an account had their first visit
  // before the tour was a stage, so it counts as done for them.
  if (!a) return s.explored.has("tour") ? [1] : [];
  const done: ChapterId[] = [1];
  if (a.cardIssuedAt) done.push(2);
  const deposited = s.statement.some((l) => l.kind === "deposit");
  if (deposited && s.explored.has("printer")) done.push(3);
  // The ATM chapter is a withdrawal at the machine (or the guided run through
  // it), not walking up to one and walking away.
  const atm = s.statement.some((l) => l.kind === "withdrawal" && l.channel === "atm");
  if (atm || s.explored.has("atmcash")) done.push(4);
  const cleared = s.cheques.some((c) => c.direction === "in" && c.status === "cleared");
  if (cleared && s.explored.has("spot")) done.push(5);
  if (a.salaryToAccount || s.statement.some((l) => l.kind === "transfer")) done.push(6);
  // Opening a desk is not the chapter. Chapter 7 is a deposit of your own, or
  // the calculator worked with your own numbers; chapter 8 is your score and
  // what a loan would cost you, or a loan of your own. Nobody has to save or
  // borrow: the bank explains, it never advises.
  if ((s.deposits ?? 0) > 0 || s.explored.has("grow")) done.push(7);
  if ((s.loans ?? 0) > 0 || (s.explored.has("credit") && s.explored.has("loancost"))) done.push(8);
  // "flagged" means you chose to report it but have not shown Daniel yet.
  if (a.scam && a.scam !== "flagged") done.push(9);
  return done;
}

// ── Saved progress ───────────────────────────────────────────────────────────

/** A quick check's result: right answers out of how many, the first time. */
export interface CheckResult {
  score: number;
  of: number;
}

export interface BankProgress {
  chapters: ReadonlySet<ChapterId>;
  checks: Readonly<Partial<Record<ChapterId, CheckResult>>>;
  /** Chapters whose "Next stage" card has been shown. Optional for old saves. */
  intros?: ReadonlySet<ChapterId>;
  /**
   * What the player has tried (nextStep.ts): the tour, the printer, cash out of
   * an ATM… Kept with the player's own save, never in the browser, so a second
   * player on the same computer starts from nothing.
   */
  tried?: ReadonlySet<Explored>;
  /** The scenes (moments.ts) this player has seen. */
  seen?: ReadonlySet<string>;
}

const TRIED: readonly Explored[] = [
  "tour",
  "printer",
  "atmcash",
  "spot",
  "savings",
  "credit",
  "grow",
  "loancost",
];

/**
 * An older save kept what was tried in the browser, not here. Work it out from
 * the chapters instead: each one done means its steps were.
 */
function triedFromChapters(done: ReadonlySet<ChapterId>): Set<Explored> {
  const out = new Set<Explored>();
  if (done.has(1)) out.add("tour");
  if (done.has(3)) out.add("printer");
  if (done.has(4)) out.add("atmcash");
  if (done.has(5)) out.add("spot");
  if (done.has(7)) out.add("grow").add("savings");
  if (done.has(8)) out.add("credit").add("loancost");
  return out;
}

/**
 * The blob on the wire. Versioned, so a future shape can refuse this one.
 * v1 numbered the chapters with cheques at 4 and the ATM at 5; v2 swapped
 * them so the ATM comes straight after your first deposit. v3 is the same
 * shape, but the ATM chapter now means cash out of an ATM, not opening one: so
 * an older save forgets its ATM chapter (and its stage card), and the chapter
 * comes straight back if the passbook shows an ATM withdrawal. Players who only
 * ever looked at the machine get the guided ATM level.
 */
interface Blob {
  v: 1 | 2 | 3;
  chapters: number[];
  checks: Record<string, CheckResult>;
  intros?: number[];
  tried?: string[];
  seen?: string[];
  /**
   * What was tried is known to be this player's own. Saves without it date from
   * when the browser remembered it instead, so a second player on the same
   * computer had chapters 7 and 8 marked done without ever sitting down with
   * Farah or Sofia. Those saves forget both chapters, once; a deposit or loan of
   * the player's own brings its chapter straight back (chaptersDoneNow). A flag
   * and not a new version, because a version an older build doesn't know reads
   * there as no progress at all.
   */
  own?: boolean;
  /** Written since each place got a picture card on its first use (places.ts). */
  places?: boolean;
}

/** The chapters, and their steps, that the shared browser memory could fake. */
const FAKED_CHAPTERS: readonly ChapterId[] = [7, 8];
const FAKED_TRIED: readonly Explored[] = ["savings", "grow", "credit", "loancost"];

const isChapter = (n: unknown): n is ChapterId =>
  typeof n === "number" && Number.isInteger(n) && n >= 1 && n <= 10;
const isResult = (r: unknown): r is CheckResult =>
  typeof r === "object" &&
  r !== null &&
  typeof (r as CheckResult).score === "number" &&
  typeof (r as CheckResult).of === "number";

/** Read a saved blob, keeping only what is understood. */
export function fromBlob(raw: unknown): BankProgress {
  const empty: BankProgress = { chapters: new Set(), checks: {}, intros: new Set() };
  if (typeof raw !== "object" || raw === null) return empty;
  const v = (raw as Blob).v;
  if (v !== 1 && v !== 2 && v !== 3) return empty;
  const b = raw as Partial<Blob>;
  // v1 → v2: chapters 4 and 5 swapped places.
  const fix = (n: number): number => (v === 1 && (n === 4 || n === 5) ? 9 - n : n);
  // v1/v2 → v3: the ATM chapter is worked out again (see Blob).
  const keep = (n: ChapterId) => v === 3 || n !== 4;
  const chapters = new Set(
    (
      (Array.isArray(b.chapters) ? b.chapters : []).filter(isChapter).map(fix) as ChapterId[]
    ).filter(keep),
  );
  const checks: Partial<Record<ChapterId, CheckResult>> = {};
  for (const [k, r] of Object.entries(b.checks ?? {})) {
    const id = Number(k);
    if (isChapter(id) && isResult(r)) checks[fix(id) as ChapterId] = { score: r.score, of: r.of };
  }
  const intros = new Set(
    ((Array.isArray(b.intros) ? b.intros : []).filter(isChapter).map(fix) as ChapterId[]).filter(
      keep,
    ),
  );
  const tried = Array.isArray(b.tried)
    ? new Set(b.tried.filter((x): x is Explored => (TRIED as readonly string[]).includes(x)))
    : triedFromChapters(chapters);
  const seen = new Set(
    (Array.isArray(b.seen) ? b.seen : []).filter((x): x is string => typeof x === "string"),
  );
  if (b.places !== true && chapters.size > 0) seen.add(PLACES_BEFORE);
  // Once Mr Hale's review is passed the journey is over: leave it alone.
  if (b.own !== true && !chapters.has(10)) {
    for (const c of FAKED_CHAPTERS) {
      chapters.delete(c);
      intros.delete(c);
    }
    for (const e of FAKED_TRIED) tried.delete(e);
  }
  return { chapters, checks, intros, tried, seen };
}

export function toBlob(p: BankProgress): Blob {
  const checks: Record<string, CheckResult> = {};
  for (const [k, r] of Object.entries(p.checks)) if (r) checks[k] = r;
  const intros = [...(p.intros ?? [])].sort((x, y) => x - y);
  return {
    v: 3,
    chapters: [...p.chapters].sort((x, y) => x - y),
    checks,
    ...(intros.length ? { intros } : {}),
    tried: [...(p.tried ?? [])].sort(),
    seen: [...(p.seen ?? [])].sort(),
    own: true,
    places: true,
  };
}

export const useBankProgress = create<BankProgress>(() => ({
  chapters: new Set(),
  checks: {},
  tried: new Set(),
  seen: new Set(),
}));

/** How a place's picture card (places.ts) is remembered, among the things seen. */
export const placeSeenKey = (station: string): string => `place:${station}`;
/** Marks a save that was already under way when the picture cards came in. */
export const PLACES_BEFORE = "place:before";
const isPlaceKey = (id: string): boolean => id.startsWith("place:");

/** Count one thing as tried, in this player's save. */
export function recordTried(e: Explored): void {
  const s = useBankProgress.getState();
  if (s.tried?.has(e)) return;
  const next = { ...s, tried: new Set([...(s.tried ?? []), e]) };
  useBankProgress.setState(next);
  writeSessionNow(BANK_BUILDING_ID, toBlob(next));
}

/** Note that a scene has played, in this player's save. */
export function recordSeen(id: string): void {
  const s = useBankProgress.getState();
  if (s.seen?.has(id)) return;
  const next = { ...s, seen: new Set([...(s.seen ?? []), id]) };
  useBankProgress.setState(next);
  writeSessionNow(BANK_BUILDING_ID, toBlob(next));
}

/** Load the saved progress. Call after the bank's session has been hydrated. */
export function loadBankProgress(): void {
  useBankProgress.setState(fromBlob(readSession(BANK_BUILDING_ID)));
}

/**
 * Progress as it stands for somebody with no account. Every chapter after the
 * tour is about an account, so once it is closed, or the game has been put back
 * to before it was opened, they start again from chapter 2. Without this the
 * bank offers a check on the ATM to a player it is asking to open an account.
 */
export function withoutAccount(p: BankProgress): BankProgress {
  const toured = p.chapters.has(1) || p.tried?.has("tour") === true;
  const stale =
    [...p.chapters].some((c) => c !== 1) ||
    Object.keys(p.checks).some((c) => c !== "1") ||
    [...(p.intros ?? [])].some((c) => c > 2) ||
    [...(p.tried ?? [])].some((e) => e !== "tour") ||
    [...(p.seen ?? [])].some((id) => !isPlaceKey(id));
  if (!stale) return p;
  return {
    chapters: new Set<ChapterId>(p.chapters.has(1) ? [1] : []),
    checks: p.checks[1] ? { 1: p.checks[1] } : {},
    intros: new Set<ChapterId>(p.intros?.has(1) ? [1] : []),
    tried: new Set<Explored>(toured ? ["tour"] : []),
    // The places are where they were: nobody needs them explained twice.
    seen: new Set([...(p.seen ?? [])].filter(isPlaceKey)),
  };
}

/** Put the saved progress back to a new customer's. Call only once the bank has said there is no account. */
export function forgetAccountProgress(): void {
  const s = useBankProgress.getState();
  const next = withoutAccount(s);
  if (next === s) return;
  useBankProgress.setState(next);
  writeSessionNow(BANK_BUILDING_ID, toBlob(next));
}

/** Add chapters that are done now. Never removes one. */
export function recordChapters(done: readonly ChapterId[]): void {
  const s = useBankProgress.getState();
  const fresh = done.filter((id) => !s.chapters.has(id));
  if (fresh.length === 0) return;
  const next = { ...s, chapters: new Set([...s.chapters, ...fresh]) };
  useBankProgress.setState(next);
  writeSession(BANK_BUILDING_ID, toBlob(next));
}

/** Keep a quick check's first result. Retaking it later changes nothing. */
export function recordCheck(id: ChapterId, result: CheckResult): void {
  const s = useBankProgress.getState();
  if (s.checks[id]) return;
  const next = { ...s, checks: { ...s.checks, [id]: result } };
  useBankProgress.setState(next);
  writeSessionNow(BANK_BUILDING_ID, toBlob(next));
}

/** Note that a chapter's "Next stage" card has been shown, so it never shows again. */
export function recordIntro(id: ChapterId): void {
  const s = useBankProgress.getState();
  if (s.intros?.has(id)) return;
  const next = { ...s, intros: new Set([...(s.intros ?? []), id]) };
  useBankProgress.setState(next);
  writeSessionNow(BANK_BUILDING_ID, toBlob(next));
}

/**
 * The chapter whose "Next stage" card is due: the one the Next card is leading
 * to, if its card has not been shown and the chapter is not already done.
 */
export function introDue(p: BankProgress, leadingTo: ChapterId | null): ChapterId | null {
  if (leadingTo === null) return null;
  if (p.chapters.has(leadingTo) || p.intros?.has(leadingTo)) return null;
  return leadingTo;
}

/**
 * The first done chapter whose quick check has not been taken, if any. `after`
 * is the last chapter that was done when the player said "Later": those stay
 * put off, and the next chapter they finish still gets its own offer.
 */
export function checkDue(p: BankProgress, after = 0): ChapterId | null {
  for (const c of CHAPTERS) {
    if (c.id === 10 || c.id <= after) continue;
    if (p.chapters.has(c.id) && !p.checks[c.id]) return c.id;
  }
  return null;
}
