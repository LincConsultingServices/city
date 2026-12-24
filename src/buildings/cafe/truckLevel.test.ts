import { beforeEach, describe, expect, it } from "vitest";
import { findPath, type Cell } from "@/lib/pathfinding";
import { VENUES, cityGrid, isRoad, setParked, venueNear } from "@/world/cityMap";
import {
  RAY_AT_DOOR,
  QUEUE_FULL,
  QUEUE_START,
  TRUCK_SITES,
  queueLength,
  refreshTruck,
  truckObjective,
  truckPlaceNear,
  truckSpot,
  truckStep,
  useTruck,
  type TruckSave,
} from "@/framework/city/foodTruck";
import { currentObjective, useStory } from "@/framework/city/firstMission";
import {
  advance,
  chooseTransferBeat,
  chooseTreeBeat,
  currentUnit,
  finishTruckTask,
  hearPitch,
  pitchIsDue,
  resetJourney,
  resumeJourney,
  setOutside,
  takeRoad,
  truckNow,
  useJourneyStore,
} from "./journeyStore";
import { freshJourney, saveJourneyNow } from "./journeySession";
import { planFor, walkInNow } from "./counterShift";
import { resetRoomState, takeYourPlace, useRoomStore } from "./roomStore";
import { stageById } from "./journey";
import { NO_GATES_OPEN, SPAWN, STATIONS, gateNear, makeRoomGrid } from "./room";
import {
  PRIYA_FROM,
  QUEUE_REMARKS,
  REMARK_EVERY_MS,
  TRUCK_UNIT,
  indoorNote,
  nearPriya,
  remarksDue,
  talksFor,
} from "./truckLevel";
import { treeFor } from "./trees";

const l3 = stageById("cafe.l3")!;
const at = () => l3.trees!.findIndex((t) => t.unitId === TRUCK_UNIT);
const cafe = VENUES.find((v) => v.id === "cafe")!;
const step = () => truckNow();
const guide = () => currentObjective();

function toTheTruck() {
  resetJourney();
  useJourneyStore.setState({ stageId: "cafe.l3", role: "ceo", index: at() });
}
const take = (beat: "seed" | "follow", letter: string) => {
  chooseTreeBeat(beat, letter);
  advance();
};

beforeEach(() => {
  setOutside(false);
  useStory.setState({ read: true });
  toTheTruck();
});

describe("where the truck parks", () => {
  for (const [name, s] of Object.entries(TRUCK_SITES)) {
    it(`stands on open pavement ${name}, and leaves everything reachable`, () => {
      const spots: Cell[] = [s.hatch, s.menu, s.cab, ...s.queue];
      for (const c of [...s.body, ...spots]) {
        expect(cityGrid.isWalkable(c.x, c.y), `${c.x},${c.y}`).toBe(true);
        expect(isRoad(c.x, c.y), `${c.x},${c.y} is road`).toBe(false);
      }
      setParked(s.body);
      for (const c of s.body) expect(cityGrid.isWalkable(c.x, c.y)).toBe(false);
      for (const c of spots)
        expect(findPath(cityGrid, cafe.entranceTile, c).length).toBeGreaterThan(0);
      for (const v of VENUES)
        expect(findPath(cityGrid, cafe.entranceTile, v.entranceTile).length, v.id).toBeGreaterThan(
          0,
        );
      setParked([]);
    });

    it(`is never in reach at the same time as a door, ${name}`, () => {
      for (const c of [s.hatch, s.menu, s.cab, ...s.queue, RAY_AT_DOOR])
        expect(venueNear(c), `${c.x},${c.y}`).toBeNull();
    });
  }
});

describe("the food truck level", () => {
  it("starts with Ray at your table, and nobody once he has made his pitch", () => {
    expect(pitchIsDue()).toBe(true);
    expect(walkInNow(l3, currentUnit())?.speaker.name).toBe("Ray");
    expect(truckSpot(useJourneyStore.getState() as TruckSave)).toBeNull();
    hearPitch();
    expect(pitchIsDue()).toBe(false);
    expect(walkInNow(l3, currentUnit())).toBeNull();
    expect(step()).toBe("look");
    expect(useTruck.getState().spot).toBe("kerb");
  });

  it("works the first Saturday between the truck and the café", () => {
    for (const seed of ["a", "c"]) {
      toTheTruck();
      hearPitch();
      take("seed", seed);
      const seen: string[] = [];
      const venues: (string | undefined)[] = [];
      for (const task of ["order", "tray", "deliver"] as const) {
        seen.push(step()!);
        venues.push(guide()?.venueId);
        finishTruckTask(task);
      }
      expect(seen).toEqual(["order", "tray", "deliver"]);
      expect(venues).toEqual(["food_truck", "cafe", "food_truck"]);
      expect(step()).toBe("follow");
      expect(guide()?.venueId).toBe("food_truck");
    }
  });

  it("moves across the road when you say no, and Priya brings it up", () => {
    hearPitch();
    take("seed", "b");
    expect(useTruck.getState()).toMatchObject({ spot: "across", step: "queue", busy: true });
    finishTruckTask("queue");
    expect(useTruck.getState()).toMatchObject({ step: "follow", with: "priya" });
    expect(guide()?.venueId).toBe("cafe");
  });

  it("ends wherever each of the nine roads left the truck, and points there", () => {
    const tree = treeFor("C3-SCA-01")!;
    for (const seed of ["a", "b", "c"]) {
      for (const follow of tree.follow[seed].choices.map((c) => c.id)) {
        toTheTruck();
        hearPitch();
        take("seed", seed);
        for (const t of ["order", "tray", "deliver", "queue"] as const) finishTruckTask(t);
        take("follow", follow);
        const road = `${seed}.${follow}`;
        const s = useTruck.getState();
        const parked = useJourneyStore.getState().world.truck === "parked";
        expect(s.step, road).toBe("later");
        expect(s.rayOut, road).toBe(!parked);
        expect(guide()?.venueId, road).toBe("food_truck");
        // Something is there to be walked up to, whichever way it went.
        const where = parked ? TRUCK_SITES.kerb.hatch : RAY_AT_DOOR;
        expect(truckPlaceNear(where), road).toBe(parked ? "hatch" : "ray");
        expect(indoorNote(useJourneyStore.getState() as TruckSave), road).toBeTruthy();
      }
    }
  });

  it("sends one decision, whatever was looked at on the way", async () => {
    hearPitch();
    take("seed", "c");
    for (const t of ["order", "tray", "deliver"] as const) finishTruckTask(t);
    take("follow", "c");
    const beat = useJourneyStore.getState().transferBeat!;
    await chooseTransferBeat(beat.options[0].id);
    expect(useJourneyStore.getState().decided).toEqual([{ unitId: TRUCK_UNIT, choice: "c.c" }]);
  });

  it("sends you back indoors when it finishes on the street, and stops asking once you are", async () => {
    setOutside(true);
    hearPitch();
    take("seed", "a");
    for (const t of ["order", "tray", "deliver"] as const) finishTruckTask(t);
    take("follow", "a");
    await chooseTransferBeat(useJourneyStore.getState().transferBeat!.options[0].id);
    useJourneyStore.setState({ sceneBeat: null });
    advance();
    expect(useJourneyStore.getState().index).toBe(at() + 1);
    expect(guide()).toMatchObject({ venueId: "cafe", label: "Next" });
    const save = useJourneyStore.getState() as TruckSave;
    expect(truckObjective({ ...save, truck: { done: [], over: "inside" } })).toBeNull();
    // The truck is still there.
    expect(useTruck.getState().spot).toBe("kerb");
  });

  it("forgets the truck level when the stage is played again", () => {
    hearPitch();
    useJourneyStore.setState({ stageId: "cafe.gate2" });
    takeRoad("retry");
    expect(useJourneyStore.getState().truck).toBeUndefined();
  });

  it("points nobody at a truck in a save from before there was one", () => {
    expect(truckStep({ taken: { seed: "a" }, world: { truck: "parked" } })).toBeNull();
    expect(truckSpot({ world: { truck: "parked" } })).toBe("kerb");
    expect(truckObjective(null)).toBeNull();
    // Mid-career, saved, and nowhere near the truck: the street asks for nothing.
    useJourneyStore.setState({ index: 0 });
    resumeJourney();
    saveJourneyNow({ ...freshJourney(), stageId: "cafe.l3", role: "ceo" });
    refreshTruck();
    expect(guide()).toBeNull();
  });
});

describe("walking out in the middle of a decision", () => {
  it("keeps your place at every step, and never asks a decided one again", async () => {
    hearPitch();
    resumeJourney();
    expect(step()).toBe("look");
    take("seed", "a");
    finishTruckTask("order");
    resumeJourney();
    expect(step()).toBe("tray");
    finishTruckTask("tray");
    finishTruckTask("deliver");
    take("follow", "b");
    resumeJourney();
    expect(step()).toBe("later");
    expect(useJourneyStore.getState().transferBeat).not.toBeNull();
    expect(useJourneyStore.getState().decided).toHaveLength(1);
    await chooseTransferBeat(useJourneyStore.getState().transferBeat!.options[1].id);
    resumeJourney();
    expect(useJourneyStore.getState()).toMatchObject({ index: at() + 1, taken: {} });
    expect(useJourneyStore.getState().decided).toHaveLength(1);
  });

  it("holds for every other business decision too, after a reload", () => {
    useJourneyStore.setState({ index: 0, taken: {}, decided: [] });
    take("seed", "a");
    take("follow", "c");
    useJourneyStore.setState({ transferBeat: null }); // what a reload loses
    resumeJourney();
    const s = useJourneyStore.getState();
    expect(s.index).toBe(0);
    expect(s.transferBeat?.activityId).toBe("C2-SCA-01");
    expect(s.decided).toHaveLength(1);
  });
});

describe("Priya, when the truck sends you back in", () => {
  it("waits where you are sent, in reach with the flap down", () => {
    const shut = makeRoomGrid(NO_GATES_OPEN);
    expect(findPath(shut, SPAWN, PRIYA_FROM).length).toBeGreaterThan(0);
    expect(nearPriya(PRIYA_FROM)).toBe(true);
    // The flap would take the E key.
    expect(gateNear(PRIYA_FROM)).toBeNull();
  });
});

describe("back in the café with the truck settled", () => {
  it("puts you at the CEO's table, a step from whoever comes to see you", () => {
    resetRoomState(freshJourney().world);
    takeYourPlace("cafe.l3");
    const at = useRoomStore.getState().placeAt!;
    expect(at).toEqual(STATIONS.find((s) => s.id === "st_tables")!.cell);
    expect(makeRoomGrid(NO_GATES_OPEN).isWalkable(at.x, at.y)).toBe(true);
    const visitor = planFor(stageById("cafe.l3"))!.serveAt;
    expect(Math.abs(at.x - visitor.x) + Math.abs(at.y - visitor.y)).toBe(1);
    // The next visit starts at the door again until it is asked for.
    resetRoomState(freshJourney().world);
    expect(useRoomStore.getState().placeAt).toBeNull();
  });
});

describe("what people say on the way", () => {
  it("never tells you what to think of your answer", () => {
    const said = (["order", "tray", "deliver", "queue"] as const).flatMap((t) =>
      ["a", "b", "c"].flatMap((seed) => talksFor(t, seed).map((x) => x.line)),
    );
    for (const line of said)
      expect(line).not.toMatch(/\b(right|wrong|mistake|should have|good call|well done|best)\b/i);
  });
});

describe("a busy Saturday, without a clock", () => {
  it("lets the queue grow while they wait, up to a point", () => {
    const from = 1_000_000;
    const q = (s: number) => queueLength({ busy: true, waitingSince: from }, from + s * 1000);
    expect(q(0)).toBe(QUEUE_START);
    expect(q(16)).toBe(QUEUE_START + 1);
    expect(q(3600)).toBe(QUEUE_FULL);
    expect(queueLength({ busy: true, waitingSince: null }, from)).toBe(QUEUE_START);
    expect(queueLength({ busy: false, waitingSince: null }, from)).toBe(0);
  });

  it("starts them waiting when Ray sends you for the coffees, and stops when you are back", () => {
    toTheTruck();
    hearPitch();
    take("seed", "a");
    expect(useTruck.getState().waitingSince).toBeNull();
    finishTruckTask("order");
    const since = useTruck.getState().waitingSince;
    expect(since).not.toBeNull();
    finishTruckTask("tray");
    expect(useTruck.getState().waitingSince).toBe(since);
    finishTruckTask("deliver");
    expect(useTruck.getState().waitingSince).toBeNull();
  });

  it("says each remark once and then lets it be", () => {
    expect(remarksDue(null)).toBe(0);
    expect(remarksDue(0, REMARK_EVERY_MS - 1)).toBe(0);
    expect(remarksDue(0, REMARK_EVERY_MS)).toBe(1);
    expect(remarksDue(0, REMARK_EVERY_MS * 100)).toBe(QUEUE_REMARKS.length);
  });
});
