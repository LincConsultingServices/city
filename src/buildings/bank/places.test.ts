// A place explains itself the first time you use it, and never again.
import { beforeEach, describe, expect, it } from "vitest";
import {
  fromBlob,
  toBlob,
  useBankProgress,
  withoutAccount,
  type BankProgress,
  type ChapterId,
} from "./chapters";
import { PLACES, placeDue } from "./places";
import { actHere, openPlace, resetRoomState, useRoomStore } from "./roomStore";
import { startTour } from "./tour";

const room = () => useRoomStore.getState();
const progress = () => useBankProgress.getState();
const at = (station: string) => {
  room().setPanel(null);
  room().setNearStation(station);
};
const upTo = (n: number): BankProgress => ({
  chapters: new Set(Array.from({ length: n }, (_, i) => (i + 1) as ChapterId)),
  checks: {},
  intros: new Set(),
  tried: new Set(),
  seen: new Set(),
});

beforeEach(() => {
  window.localStorage.clear();
  resetRoomState();
  useBankProgress.setState(upTo(10));
});

describe("the first time you use a place", () => {
  it("shows its card, and the card leads on to the place", () => {
    at("st_atm");
    expect(actHere()).toBe(true);
    expect(room().panel).toEqual({ kind: "place", station: "st_atm" });
    openPlace("st_atm");
    expect(room().panel).toEqual({ kind: "atm" });
  });

  it("shows it once, however it was closed", () => {
    at("st_window1");
    actHere();
    at("st_window1");
    actHere();
    expect(room().panel).toEqual({ kind: "talk", staff: "mei" });
  });

  it("happens at every place with a card, and nowhere else", () => {
    for (const p of PLACES) {
      at(p.station);
      actHere();
      expect(room().panel, p.station).toEqual({ kind: "place", station: p.station });
    }
    at("st_leaflets");
    actHere();
    expect(room().panel).toEqual({ kind: "leaflets" });
  });

  it("closes behind it at a place that only says something", () => {
    at("st_forms");
    actHere();
    openPlace("st_forms");
    expect(room().panel).toBeNull();
    expect(room().note.text).toMatch(/slips/);
  });

  it("is not a way into a closed place, or out of the tour", () => {
    useBankProgress.setState(upTo(1));
    at("st_atm");
    expect(actHere()).toBe(false);
    expect(room().panel).toBeNull();
    startTour();
    at("st_accounts");
    expect(actHere()).toBe(false);
    expect(room().panel).toBeNull();
  });

  it("does not stand between a new customer and Rosa", () => {
    useBankProgress.setState(upTo(0));
    at("st_welcome");
    actHere();
    expect(room().panel).toEqual({ kind: "talk", staff: "rosa" });
    expect(placeDue("st_welcome", upTo(1))).not.toBeNull();
  });
});

describe("remembering it", () => {
  it("is kept in the player's own save", () => {
    at("st_token");
    actHere();
    const back = fromBlob(JSON.parse(JSON.stringify(toBlob(progress()))));
    expect(placeDue("st_token", back)).toBeNull();
    expect(placeDue("st_atm", back)?.title).toBe("ATMs");
  });

  it("spares an older save the places it has already used, and shows the rest", () => {
    const old = JSON.parse(JSON.stringify(toBlob(upTo(4)))) as Record<string, unknown>;
    delete old.places;
    const p = fromBlob(old);
    for (const id of ["st_accounts", "st_token", "st_window1", "st_printer", "st_atm", "st_rates"])
      expect(placeDue(id, p), id).toBeNull();
    for (const id of ["st_window2", "st_dropbox", "st_savings", "st_loans", "st_manager"])
      expect(placeDue(id, p), id).not.toBeNull();
    // Still so once it has been saved again by this version.
    expect(placeDue("st_atm", fromBlob(toBlob(p)))).toBeNull();
  });

  it("gives a new player all of them", () => {
    expect(fromBlob(null).seen?.size ?? 0).toBe(0);
    expect(placeDue("st_accounts", fromBlob(toBlob(upTo(1))))).not.toBeNull();
  });

  it("outlasts a closed account, and never makes a new customer look stale", () => {
    at("st_guard");
    actHere();
    expect(placeDue("st_guard", withoutAccount(progress()))).toBeNull();
    const fresh = { ...upTo(1), seen: new Set(["place:st_guard"]) };
    expect(withoutAccount(fresh)).toBe(fresh);
  });
});
