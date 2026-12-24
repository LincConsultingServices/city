import { describe, it, expect, vi, beforeEach } from "vitest";

let blob: unknown = null;
/** The Café's save as the server has it, which this browser may not. */
let onServer: unknown = null;
vi.mock("@/framework/session/sync", () => ({
  readSession: (id: string) => (id === "cafe" ? blob : null),
  setSessionTrack: () => undefined,
  hydrateSession: async (id: string) => {
    if (id === "cafe" && onServer !== null) blob = onServer;
  },
}));

const { cafeFinished, currentObjective, forgetStory, isObjectiveVenue, readStory, useStory } =
  await import("./firstMission");
const { useBankStore } = await import("@/framework/bank/bankStore");
const { useTruck } = await import("./foodTruck");

const account = {
  accountNumber: "4012345678",
  type: "savings" as const,
  holder: "Asha Rao",
  signature: "A. Rao",
  balance: 0,
  openedAt: "2026-11-17T10:00:00Z",
  monthsSettled: 0,
  stageTime: true,
  timeStages: [],
  typeChanges: 0,
  reviews: [],
  chequeLeaves: 0,
  salaryToAccount: false,
};
const line = (kind: string) => ({
  id: kind,
  kind,
  channel: "counter",
  amount: 0,
  balanceAfter: 0,
  note: "",
  at: "",
});

describe("the city's one objective", () => {
  beforeEach(() => {
    blob = null;
    onServer = null;
    useStory.setState({ read: true });
    useBankStore.setState({ loaded: false, account: null, statement: [] });
  });

  it("sends a new player to the Café", () => {
    expect(currentObjective()?.venueId).toBe("cafe");
    expect(currentObjective()?.label).toBe("First thing");
  });

  it("goes quiet once the interview has started", () => {
    blob = { stageId: "cafe.interview", index: 1, role: "candidate" };
    expect(currentObjective()).toBeNull();
    blob = { stageId: "cafe.l2", index: 0, role: "branch_manager" };
    expect(currentObjective()).toBeNull();
  });

  it("points at the bank once the Café career is finished", () => {
    blob = { stageId: "cafe.exit", index: 0, role: "ceo" };
    useBankStore.setState({ loaded: true });
    expect(cafeFinished()).toBe(true);
    expect(currentObjective()?.venueId).toBe("bank");
    expect(currentObjective()?.line).toMatch(/open an account/i);
    expect(isObjectiveVenue("bank")).toBe(true);
  });

  it("does not count walking out at a gate as finishing", () => {
    blob = { stageId: "cafe.exit", index: 0, role: "employee" };
    expect(cafeFinished()).toBe(false);
    expect(currentObjective()).toBeNull();
  });

  it("moves on with the bank: open an account, then deposit, then nothing", () => {
    blob = { stageId: "cafe.exit", index: 0, role: "ceo" };

    useBankStore.setState({ loaded: true, account: null, statement: [] });
    expect(currentObjective()?.line).toMatch(/open an account/i);

    useBankStore.setState({ account, statement: [line("open")] });
    expect(currentObjective()?.line).toMatch(/deposit your cash at window 1/i);
    expect(currentObjective()?.venueId).toBe("bank");

    useBankStore.setState({ statement: [line("deposit"), line("open")] });
    expect(currentObjective()).toBeNull();
  });

  const finished = { stageId: "cafe.exit", index: 0, role: "ceo" };
  const review = (band: "Getting there" | "Solid" | "Sharp") => ({
    band,
    scores: {},
    notes: {},
    feedback: "",
    graded: "rules",
    at: "",
  });

  it("knows about a Café career played on another computer", async () => {
    onServer = finished;
    useBankStore.setState({
      loaded: true,
      account: { ...account, reviews: [review("Solid")] },
      statement: [line("deposit"), line("open")],
    });
    useStory.setState({ read: false });
    // Not "go and meet Owen" for a moment, and then nothing: nothing at all.
    expect(currentObjective()).toBeNull();
    await readStory();
    expect(cafeFinished()).toBe(true);
    expect(currentObjective()).toBeNull();
  });

  it("leaves nothing of one player's street for the next to sign in", async () => {
    blob = { stageId: "cafe.l3", index: 2, role: "ceo", world: { truck: "parked" } };
    await readStory();
    expect(useTruck.getState().spot).toBe("kerb");
    useBankStore.setState({ loaded: true, account });

    forgetStory();
    expect(useBankStore.getState()).toMatchObject({ loaded: false, account: null });
    blob = null;
    expect(useTruck.getState().spot).toBeNull();
    // Not a word until the new player's own save has been read.
    expect(currentObjective()).toBeNull();
    await readStory();
    expect(useTruck.getState().spot).toBeNull();
    expect(currentObjective()?.venueId).toBe("cafe");
  });

  it("says nothing about opening an account until the bank has answered", () => {
    blob = finished;
    expect(currentObjective()).toBeNull();
  });

  it("stays quiet once the bank is finished", () => {
    blob = finished;
    useBankStore.setState({ loaded: true, account: { ...account, reviews: [review("Sharp")] } });
    expect(currentObjective()).toBeNull();
    // A review that has to be sat again is not the end of it.
    useBankStore.setState({ account: { ...account, reviews: [review("Getting there")] } });
    expect(currentObjective()?.venueId).toBe("bank");
  });

  it("does not ask for the first deposit again once it is off the page", () => {
    blob = finished;
    useBankStore.setState({
      loaded: true,
      account,
      statement: Array.from({ length: 50 }, () => line("withdrawal")),
    });
    expect(currentObjective()).toBeNull();
  });

  it("offers the Café as next, not first, to someone who began at the bank", () => {
    useBankStore.setState({ loaded: true, account, statement: [line("open")] });
    expect(currentObjective()).toMatchObject({ label: "Next", venueId: "cafe" });
  });
});
