// Where you are in the bank, and what is open. Per-visit: it dies with the
// interior. Same split as the Café and MAISON — the Pixi ticker writes through
// `getState()`, React reads through selectors, and setters are identity-guarded
// because the ticker calls them every frame.
import type { RoadmapView } from "./road";
import { create } from "zustand";
import type { Cell } from "@/lib/pathfinding";
import type { TimePassed } from "@/framework/api";
import { audio } from "@/framework/audio/audioManager";
import { SPAWN, stationById, zoneAt, type ZoneId } from "./room";
import { staffAtStation, type StaffId } from "./cast";
import { placeSeenKey, recordSeen, useBankProgress, type ChapterId } from "./chapters";
import { placeDue } from "./places";
import { closedLine, stationOpen } from "./stages";

/** What is open over the room. */
export type Panel =
  | { kind: "talk"; staff: StaffId }
  | { kind: "rates" }
  | { kind: "leaflets" }
  | { kind: "map" }
  | { kind: "open_account" }
  | { kind: "passbook" }
  | { kind: "close_account" }
  | { kind: "ticket" }
  | { kind: "slip"; slip: "deposit" | "withdrawal" }
  | { kind: "printer" }
  | { kind: "window2" }
  | { kind: "payin"; dropBox: boolean }
  | { kind: "cash_cheque" }
  | { kind: "chequebook" }
  | { kind: "spot" }
  | { kind: "calculator" }
  | { kind: "open_deposit"; deposit: "fd" | "rd" }
  | { kind: "my_deposits" }
  | { kind: "transfer" }
  | { kind: "salary" }
  | { kind: "credit" }
  | { kind: "borrow" }
  | { kind: "my_loan" }
  | { kind: "atm" }
  | { kind: "account_type" }
  | { kind: "lost_card" }
  | { kind: "report_scam" }
  | { kind: "tour" }
  /** A place's picture card, the first time it is used (places.ts). */
  | { kind: "place"; station: string }
  | { kind: "skip_tour" }
  | { kind: "hale_review" }
  | { kind: "hale_summary" }
  | { kind: "hale_year" }
  | { kind: "hale_query" }
  | { kind: "quick_check"; chapter: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 }
  | { kind: "time_passed"; passed: TimePassed }
  | { kind: "stage_intro"; chapter: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 }
  | { kind: "stage_done"; chapter: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 };

export interface Announcement {
  text: string;
  /** Bumped on every push so repeating the same text still re-announces. */
  seq: number;
}

/**
 * What a ticket is for. A real branch splits its queue the same way: cash at
 * window 1, cheques and passbooks at window 2.
 */
export type TicketService = "cash" | "desk";

export const SERVICE_WINDOW: Record<TicketService, 1 | 2> = { cash: 1, desk: 2 };
const SERVICE_LETTER: Record<TicketService, string> = { cash: "A", desk: "B" };

/** The queue. Your ticket, and the number the screen over the counter shows. */
export interface Queue {
  serving: number;
  ticket: number | null;
  service: TicketService | null;
  /** The window your ticket was called to, once it has been. */
  calledTo: number | null;
}

/** The ticket the hall is on when you walk in. */
export const FIRST_SERVING = 41;

/** Rosa's walking tour, in progress. */
export interface TourRun {
  /** Which stop (tour.ts) you are walking to, or looking at. */
  stop: number;
  /** You've reached the stop's marker and its picture card is open. */
  card: boolean;
}

interface RoomState {
  charCell: Cell;
  zoneId: ZoneId;
  nearExit: boolean;
  nearStationId: string | null;
  inputLocked: boolean;
  /** Sitting on a bench in the waiting area. Any step, or E, gets you up. */
  seated: boolean;
  panel: Panel | null;
  /** A request from the DOM for the room to walk somewhere. */
  walkTo: Cell | null;
  queue: Queue;
  /** The last thing a station said, shown on screen for a few seconds. */
  note: Announcement;
  /** The station the "Next" card points at, lit up in the room and on the map. */
  guideStation: string | null;
  /** Which task that is for: a new one lights the spotlight again (spotlight.ts). */
  guideTask: string | null;
  /** Rosa's walking tour, while it runs: which stop, and whether its card is open. */
  tour: TourRun | null;
  /** Where Rosa is walking to, as a station; null sends her back to her desk. */
  rosaGoal: string | null;
  /**
   * A chapter just finished whose "Stage complete" card is waiting for the
   * screen to be free. Kept here, not in React state, so it lands in the same
   * render as the chapter being recorded and nothing can slip in between.
   */
  doneCard: ChapterId | null;
  /**
   * Quick checks up to this chapter are put off until the next visit. The next
   * chapter finished still offers its own.
   */
  checksLater: number;
  /** The roadmap (Roadmap.tsx), while it is up. It never stops the room. */
  roadmap: RoadmapView | null;
  announcement: Announcement;

  setCharCell: (cell: Cell) => void;
  setNearExit: (near: boolean) => void;
  setNearStation: (id: string | null) => void;
  setInputLocked: (locked: boolean) => void;
  setSeated: (seated: boolean) => void;
  setPanel: (panel: Panel | null) => void;
  setWalkTo: (cell: Cell | null) => void;
  setQueue: (queue: Queue) => void;
  setGuideStation: (id: string | null, task?: string) => void;
  setTour: (tour: TourRun | null) => void;
  setRosaGoal: (station: string | null) => void;
  setRoadmap: (view: RoadmapView | null) => void;
  putOffChecks: (upTo: number) => void;
  announce: (text: string) => void;
  /** Say something on screen AND to a screen reader. */
  say: (text: string) => void;
}

const fresh = () => ({
  charCell: { ...SPAWN },
  zoneId: zoneAt(SPAWN).id,
  nearExit: false,
  nearStationId: null,
  inputLocked: false,
  seated: false,
  panel: null,
  walkTo: null,
  queue: { serving: FIRST_SERVING, ticket: null, service: null, calledTo: null },
  note: { text: "", seq: 0 },
  guideStation: null,
  guideTask: null,
  tour: null,
  rosaGoal: null,
  doneCard: null,
  checksLater: 0,
  roadmap: null,
  announcement: { text: "", seq: 0 },
});

export const useRoomStore = create<RoomState>((set) => ({
  ...fresh(),

  setCharCell: (charCell) =>
    set((s) => {
      if (s.charCell.x === charCell.x && s.charCell.y === charCell.y) return s;
      const zoneId = zoneAt(charCell).id;
      return zoneId === s.zoneId ? { charCell } : { charCell, zoneId };
    }),
  setNearExit: (nearExit) => set((s) => (s.nearExit === nearExit ? s : { nearExit })),
  setNearStation: (nearStationId) =>
    set((s) => (s.nearStationId === nearStationId ? s : { nearStationId })),
  setInputLocked: (inputLocked) =>
    set((s) => (s.inputLocked === inputLocked ? s : { inputLocked })),
  setSeated: (seated) => set((s) => (s.seated === seated ? s : { seated })),
  setPanel: (panel) => set({ panel }),
  setWalkTo: (walkTo) => set({ walkTo }),
  setQueue: (queue) => set({ queue }),
  setGuideStation: (guideStation, task) =>
    set((s) => {
      const guideTask = guideStation === null ? null : `${task ?? ""}:${guideStation}`;
      return s.guideTask === guideTask ? s : { guideStation, guideTask };
    }),
  setTour: (tour) => set({ tour }),
  setRosaGoal: (rosaGoal) => set((s) => (s.rosaGoal === rosaGoal ? s : { rosaGoal })),
  setRoadmap: (roadmap) => set({ roadmap }),
  putOffChecks: (upTo) => set((s) => ({ checksLater: Math.max(s.checksLater, upTo) })),
  announce: (text) => set((s) => ({ announcement: { text, seq: s.announcement.seq + 1 } })),
  say: (text) =>
    set((s) => ({
      note: { text, seq: s.note.seq + 1 },
      announcement: { text, seq: s.announcement.seq + 1 },
    })),
}));

/** Fresh state for a new visit: just inside the door, nothing open. */
export function resetRoomState(): void {
  useRoomStore.setState(fresh());
}

/** The ticket label as the screen shows it: A-043 for cash, B-043 for window 2. */
export const ticketLabel = (n: number, service: TicketService | null = "cash") =>
  `${SERVICE_LETTER[service ?? "cash"]}-${String(n).padStart(3, "0")}`;

/** Take a ticket for a service. Two people are ahead of you; it moves quickly. */
export function takeTicket(service: TicketService): void {
  const s = useRoomStore.getState();
  const q = s.queue;
  const ticket = q.serving + 2;
  s.setQueue({ serving: q.serving, ticket, service, calledTo: null });
  s.say(
    `Your ticket: ${ticketLabel(ticket, service)}. Now serving ${ticketLabel(q.serving, service)}. Watch the screen over the counter.`,
  );
}

/** Whether your ticket has been called to this window. */
export function calledTo(window: 1 | 2): boolean {
  return useRoomStore.getState().queue.calledTo === window;
}

/** You have been served: the ticket is done with. */
export function finishTicket(): void {
  const s = useRoomStore.getState();
  s.setQueue({ ...s.queue, ticket: null, service: null, calledTo: null });
}

/** Walk to a station from the "go to" list. */
export function travelTo(stationId: string): boolean {
  const s = useRoomStore.getState();
  const station = stationById(stationId);
  if (s.inputLocked || !station) return false;
  s.setWalkTo(station.cell);
  s.announce(`Walking to ${station.label}.`);
  return true;
}

/**
 * Advance the queue by one. Called on a timer by the shell while you hold a
 * ticket; when your number comes up it names a window, and the window is
 * whichever of the two open ones is free — the two take turns.
 */
export function tickQueue(): void {
  const s = useRoomStore.getState();
  const q = s.queue;
  if (q.ticket === null || q.calledTo !== null || q.service === null) return;
  const serving = q.serving + 1;
  if (serving >= q.ticket) {
    const window = SERVICE_WINDOW[q.service];
    s.setQueue({ ...q, serving: q.ticket, calledTo: window });
    s.setSeated(false); // your number: up you get
    // Your number: the full two-note chime.
    audio.play("bank_call", { volume: 0.9 });
    s.say(`Ticket ${ticketLabel(q.ticket, q.service)}, please go to window ${window}.`);
    return;
  }
  s.setQueue({ ...q, serving });
  // Somebody else's number: the screen's soft one-note ding.
  audio.play("bank_ding", { volume: 0.45 });
}

/**
 * The hall moving on without you: the screen calls the next customer, with its
 * ding. Only while you are not in the queue yourself — then `tickQueue` drives
 * the screen, and your number has to come round in order.
 */
export function advanceHall(): void {
  const s = useRoomStore.getState();
  const q = s.queue;
  if (q.ticket !== null) return;
  s.setQueue({ ...q, serving: q.serving + 1 });
  audio.play("bank_ding", { volume: 0.45 });
}

/**
 * What the thing in front of you does. One guarded path, reached from the E key
 * and from a click on the prop or the person, so the two cannot drift.
 */
export function actHere(): boolean {
  const s = useRoomStore.getState();
  if (s.inputLocked) return false;

  const id = s.nearStationId;
  // On Rosa's tour, the bank waits until the tour is over, or ended.
  if (s.tour) {
    audio.play("ui_error");
    s.say("Follow Rosa to the orange marker first, or end the tour to use the bank.");
    return false;
  }
  // A place for a later stage stays closed until you get there.
  const done = useBankProgress.getState().chapters;
  if (id && !stationOpen(id, done)) {
    audio.play("ui_error");
    s.say(closedLine(id, done));
    return false;
  }
  // The first time here, its picture card comes first, and leads on to the
  // place itself. It counts as seen once it is up, however it is closed.
  const card = placeDue(id, useBankProgress.getState());
  if (card) {
    recordSeen(placeSeenKey(card.station));
    audio.play("ui_open");
    s.setPanel({ kind: "place", station: card.station });
    s.announce(card.title);
    return true;
  }
  return openPlace(id);
}

/** Use a place that is open to you: straight from `actHere`, or from its card. */
export function openPlace(id: string | null): boolean {
  const s = useRoomStore.getState();
  s.setPanel(null);
  const person = id ? staffAtStation(id) : undefined;
  if (person) {
    audio.play("ui_open");
    s.setPanel({ kind: "talk", staff: person.id });
    s.announce(`${person.name}, ${person.role}.`);
    return true;
  }

  const read = (text: string) => {
    audio.play("ui_click");
    s.say(text);
    return true;
  };

  switch (id) {
    case "st_token": {
      const q = s.queue;
      if (q.ticket !== null && q.calledTo === null) {
        return read(
          `You already have ticket ${ticketLabel(q.ticket, q.service)}. Now serving ${ticketLabel(q.serving, q.service)}.`,
        );
      }
      audio.play("ui_open");
      s.setPanel({ kind: "ticket" });
      return true;
    }
    case "st_window3":
      return read('Window 3 is closed. A brass sign says: "Please use windows 1 and 2."');
    case "st_rates":
      audio.play("ui_open");
      s.setPanel({ kind: "rates" });
      return true;
    case "st_leaflets":
      audio.play("ui_open");
      s.setPanel({ kind: "leaflets" });
      return true;
    case "st_printer":
      audio.play("ui_open");
      s.setPanel({ kind: "printer" });
      return true;
    case "st_atm":
      audio.play("ui_open");
      s.setPanel({ kind: "atm" });
      return true;
    case "st_dropbox":
      audio.play("ui_open");
      s.setPanel({ kind: "payin", dropBox: true });
      return true;
    case "st_forms":
      return read(
        "Trays of slips: deposit slips, withdrawal slips, account opening forms. The pens are on little chains, as always.",
      );
    case "st_waiting":
      audio.play("ui_click");
      s.setSeated(!s.seated);
      s.announce(s.seated ? "You stand up." : "You sit down in the waiting area.");
      return true;
  }

  audio.play("ui_error");
  s.announce("Nothing to use from here.");
  return false;
}
