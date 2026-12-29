// Rosa's walking tour (chapter 1), as data.
//
// Five stops, one for each part of the hall. At each an orange marker lights up
// on the floor; Rosa walks over and waits beside it, and when you step onto it a
// card opens with a picture and one short line for each place there.
// WalkingTour.tsx runs it.
//
// It points the places out and no more. What each one is, part by part, comes
// the first time you use it (places.ts).
//
// The stops go round the hall in walking order and end at Daniel's desk, where
// chapter 2 begins. Every line explains; none advises.
//
// Nobody has to take it. It can be skipped before it starts (skipTour) or ended
// at any stop, and Rosa will give it again whenever she is asked.
import { recordChapters, useBankProgress } from "./chapters";
import { markTried } from "./nextStep";
import { useRoomStore } from "./roomStore";

export interface TourSight {
  /** The place, as a station; its name and picture come from places.ts. */
  station: string;
  /** What it is for, in one short line. */
  line: string;
}

export interface TourStop {
  /** The station you walk to (room.ts). Its marker is where you stand. */
  station: string;
  /** The card's title: this part of the hall. */
  title: string;
  /** What Rosa says while you walk over. */
  walk: string;
  /** The places you can see from here. */
  sights: readonly TourSight[];
}

export const TOUR: readonly TourStop[] = [
  {
    station: "st_welcome",
    title: "By the door",
    walk: "Step onto the orange marker by my desk, and we'll begin.",
    sights: [
      { station: "st_welcome", line: "That's me. Ask here if you're not sure where to go." },
      { station: "st_token", line: "Take a ticket, then wait for your number on the screen." },
      { station: "st_guard", line: "Ben keeps the bank safe. Tell him if anything looks wrong." },
    ],
  },
  {
    station: "st_atm",
    title: "The left wall",
    walk: "This way, to the machines along the left wall.",
    sights: [
      {
        station: "st_dropbox",
        line: "Pay in a cheque without queueing. Cheques only, never cash.",
      },
      { station: "st_atm", line: "Take cash out with your card and PIN, at any hour." },
      { station: "st_printer", line: "Prints what went in and out of your account." },
    ],
  },
  {
    station: "st_manager",
    title: "The back of the hall",
    walk: "Now up to the glass office at the back.",
    sights: [
      { station: "st_manager", line: "Mr Hale runs the branch. See him about a big problem." },
      { station: "st_rates", line: "Shows what savings earn, and what loans cost." },
    ],
  },
  {
    station: "st_window1",
    title: "The counters",
    walk: "Across to the counters.",
    sights: [
      { station: "st_forms", line: "Slips for paying money in, or taking it out." },
      { station: "st_window1", line: "Mei handles cash, for tickets that start with A." },
      { station: "st_window2", line: "Omar handles cheques and passbooks, for tickets with a B." },
    ],
  },
  {
    station: "st_accounts",
    title: "The desks",
    walk: "Last one: the desks on the right.",
    sights: [
      { station: "st_savings", line: "Farah shows how savings grow, and sets up deposits." },
      { station: "st_loans", line: "Sofia shows your credit score, and what a loan costs in all." },
      { station: "st_accounts", line: "Daniel opens accounts and gives you your debit card." },
    ],
  },
];

/** The cell Rosa makes for at the end, back at her desk. */
export const TOUR_HOME = "st_welcome";

// ── Running it ───────────────────────────────────────────────────────────────

/** Begin the tour: Rosa sets off for the first stop. */
export function startTour(): void {
  const s = useRoomStore.getState();
  s.setPanel(null);
  s.setTour({ stop: 0, card: false });
  s.setRosaGoal(TOUR[0].station);
  s.setGuideStation(TOUR[0].station);
}

/**
 * End it: Rosa goes back to her desk, and the room is yours again. Ending it
 * part-way the first time is skipping the rest.
 */
export function endTour(finished: boolean): void {
  const s = useRoomStore.getState();
  s.setTour(null);
  s.setRosaGoal(null);
  if (finished) markTried("tour");
  else if (!useBankProgress.getState().chapters.has(1)) skipTour();
}

/**
 * Skip the tour: chapter 1 is behind you, and Daniel's desk opens.
 *
 * The chapter is recorded here and not left for the room to notice, so nobody
 * gets a "Stage complete" card for something they skipped. Its quick check
 * waits for the next visit, as it does after "Later".
 */
export function skipTour(): void {
  const s = useRoomStore.getState();
  s.setPanel(null);
  s.putOffChecks(1);
  recordChapters([1]);
  markTried("tour");
  s.say(
    "Rosa: \u201cNo problem. Daniel at New Accounts will set up your account, and I've marked his desk. If you'd like the tour later, just ask me.\u201d",
  );
}
