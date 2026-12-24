import { describe, it, expect, beforeEach } from "vitest";
import { SEAT, STATIONS, stationById } from "./room";
import { queueLine, timeLeft } from "./waiting";
import {
  actHere,
  calledTo,
  finishTicket,
  resetRoomState,
  takeTicket,
  tickQueue,
  ticketLabel,
  useRoomStore,
} from "./roomStore";

describe("the ticket queue", () => {
  beforeEach(() => resetRoomState());

  const tickUntilCalled = () => {
    for (let i = 0; i < 10 && useRoomStore.getState().queue.calledTo === null; i++) tickQueue();
  };

  it("calls a cash ticket to window 1, and labels it A", () => {
    takeTicket("cash");
    const { ticket } = useRoomStore.getState().queue;
    expect(ticketLabel(ticket!, "cash")).toMatch(/^A-0\d\d$/);
    expect(calledTo(1)).toBe(false);
    tickUntilCalled();
    expect(calledTo(1)).toBe(true);
    expect(calledTo(2)).toBe(false);
    expect(useRoomStore.getState().note.text).toMatch(/window 1/);
  });

  it("calls a cheques-and-passbooks ticket to window 2, and labels it B", () => {
    takeTicket("desk");
    tickUntilCalled();
    expect(calledTo(2)).toBe(true);
    expect(ticketLabel(useRoomStore.getState().queue.ticket!, "desk")).toMatch(/^B-/);
  });

  it("moves quickly: you are two behind", () => {
    takeTicket("cash");
    tickQueue();
    expect(calledTo(1)).toBe(false);
    tickQueue();
    expect(calledTo(1)).toBe(true);
  });

  it("is done with once you are served", () => {
    takeTicket("cash");
    tickUntilCalled();
    finishTicket();
    const q = useRoomStore.getState().queue;
    expect(q.ticket).toBeNull();
    expect(q.calledTo).toBeNull();
    // The screen keeps its number: the hall carries on.
    expect(q.serving).toBeGreaterThan(0);
  });
});

describe("the waiting area", () => {
  beforeEach(() => {
    resetRoomState();
    useRoomStore.getState().setNearStation("st_waiting");
  });

  it("sits you down, and gets you up again", () => {
    expect(actHere()).toBe(true);
    expect(useRoomStore.getState().seated).toBe(true);
    expect(actHere()).toBe(true);
    expect(useRoomStore.getState().seated).toBe(false);
  });

  it("gets you up when your number is called, and not before", () => {
    takeTicket("cash");
    actHere();
    tickQueue();
    expect(useRoomStore.getState().seated).toBe(true);
    tickQueue();
    expect(calledTo(1)).toBe(true);
    expect(useRoomStore.getState().seated).toBe(false);
  });

  it("starts every visit on your feet", () => {
    actHere();
    resetRoomState();
    expect(useRoomStore.getState().seated).toBe(false);
  });

  it("puts you on a bench next to where you stand", () => {
    const stand = stationById("st_waiting")!.cell;
    expect(Math.abs(SEAT.x - stand.x) + Math.abs(SEAT.y - stand.y)).toBe(1);
    expect(STATIONS.some((s) => s.cell.x === SEAT.x && s.cell.y === SEAT.y)).toBe(false);
  });

  it("says how long is left, in words and on the clock", () => {
    takeTicket("cash");
    expect(queueLine(useRoomStore.getState().queue)).toBe("1 person ahead of you.");
    tickQueue();
    expect(queueLine(useRoomStore.getState().queue)).toBe("You're next.");
    tickQueue();
    expect(queueLine(useRoomStore.getState().queue)).toMatch(/window 1/);
    expect(timeLeft(new Date(84_000), 0)).toBe("1:24");
    expect(timeLeft(new Date(1_000), 5_000)).toBe("0:00");
  });
});
