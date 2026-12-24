// The one thing the city asks of you.
//
// Deliberately not a quest system. There are no chains, no branches, no board
// to open and no progress bar — there is one line, it names one place, and it
// goes away when you have been there. The later stages of the career will each
// replace it with their own line; none of them needs anything more than that.
//
// It reads its answer from state that already exists rather than inventing
// somewhere new to keep it: the Café's session blob carries `questionIndex`, and
// that blob is on the server, so the objective survives a reload and follows the
// player to another device without a second source of truth to drift.
import { create } from "zustand";
import { hydrateSession, readSession, setSessionTrack } from "@/framework/session/sync";
import { bankFinished, forgetBank, hasDeposited, useBankStore } from "@/framework/bank/bankStore";
import { trackOrDefault } from "./track";
import { forgetTruck, refreshTruck, truckObjective, type TruckSave } from "./foodTruck";
import { firstVisitStep } from "@/framework/bank/firstVisit";

export interface CityObjective {
  /** The small heading over the line: "First thing", "Next". */
  label: string;
  /** One line, in the city's own voice. */
  line: string;
  /** The venue it points at, or Ray's truck — the marker sits on this. */
  venueId: string;
}

const FIRST: CityObjective = {
  label: "First thing",
  line: "Go to the Café on Market Street. Owen is expecting you.",
  venueId: "cafe",
};

/** The Café, for a player who went to the bank before it. */
const CAFE_NEXT: CityObjective = { ...FIRST, label: "Next" };

/**
 * Whether the Café's save has been fetched this time round. Until it has, this
 * browser's copy may be missing or old: a career played on another computer, or
 * on the live site, would read as one that never began.
 */
export const useStory = create<{ read: boolean }>(() => ({ read: false }));

/**
 * Bring the Café's save down to the street, so the guide box knows about a
 * career played somewhere else. Never throws: offline, this browser's copy is
 * what there is.
 */
export async function readStory(): Promise<void> {
  useStory.setState({ read: false });
  // The Café does the same at its own door: a save pushed up needs its track.
  setSessionTrack("cafe", trackOrDefault());
  await hydrateSession("cafe");
  refreshTruck();
  useStory.setState({ read: true });
}

/**
 * On the way out of the city. Somebody else may sign in next in this tab, and
 * they are not to see where the last player had got to while their own save loads.
 */
export function forgetStory(): void {
  useStory.setState({ read: false });
  forgetTruck();
  forgetBank();
}

/** The Café's saved career, as far as this file needs it. */
function cafeBlob(): {
  questionIndex?: unknown;
  stageId?: unknown;
  index?: unknown;
  role?: unknown;
} | null {
  return readSession("cafe") as {
    questionIndex?: unknown;
    stageId?: unknown;
    index?: unknown;
    role?: unknown;
  } | null;
}

function interviewBegun(): boolean {
  const blob = cafeBlob();
  if (typeof blob?.questionIndex === "number" && blob.questionIndex > 0) return true;
  // The career journey's blob: anywhere past the first question of the interview.
  if (typeof blob?.stageId !== "string") return false;
  return blob.stageId !== "cafe.interview" || (typeof blob.index === "number" && blob.index > 0);
}

/**
 * Whether the Café career is finished — handed on to a successor, salary paid.
 *
 * Walking out at a gate also ends at `cafe.exit`, but nobody reaches it as CEO
 * except by running the place and choosing who gets it, so the role tells the
 * two apart.
 */
export function cafeFinished(): boolean {
  const blob = cafeBlob();
  return blob?.stageId === "cafe.exit" && blob.role === "ceo";
}

/**
 * The bank's part of the story, once the café is behind them: open an account,
 * then pay the money in. Quiet until the bank has answered, so nobody who has
 * an account is told to open one.
 */
function bankObjective(): CityObjective | null {
  const bank = useBankStore.getState();
  if (!bank.loaded || bankFinished(bank.account)) return null;
  const step = firstVisitStep(bank.account !== null, hasDeposited(bank.statement));
  return step ? { label: "Next", line: step.cityLine, venueId: "bank" } : null;
}

/** The objective, or null when there is nothing to ask of them right now. */
export function currentObjective(): CityObjective | null {
  if (!useStory.getState().read) return null;
  if (cafeFinished()) return bankObjective();
  // The one stretch of the career that is played out here on the street.
  const truck = truckObjective(cafeBlob() as TruckSave | null);
  if (truck) return truck;
  if (interviewBegun()) return null;
  return useBankStore.getState().account ? CAFE_NEXT : FIRST;
}

/** Whether this venue is the one the objective is pointing at. */
export function isObjectiveVenue(venueId: string): boolean {
  return currentObjective()?.venueId === venueId;
}
