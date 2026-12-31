import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { WorkButton } from "./Working";

const saves = vi.hoisted(() => ({
  listSaves: vi.fn(),
  restartGame: vi.fn(),
  loadSlot: vi.fn(),
  deleteSlot: vi.fn(),
  renameSlot: vi.fn(),
  saveToSlot: vi.fn(),
  setAutosave: vi.fn(),
  storyLabel: () => "The start of the game",
}));
vi.mock("@/framework/saves/saveGame", () => saves);
vi.mock("@/framework/audio/audioManager", () => ({ audio: { play: vi.fn() } }));
const { SaveGames } = await import("./SaveGames");

/** A server that answers when it is told to. */
function slowly() {
  let ok!: (v?: unknown) => void;
  let fail!: (e: Error) => void;
  const promise = new Promise((res, rej) => {
    ok = res;
    fail = rej;
  });
  return { promise, ok, fail };
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("a button that takes a while", () => {
  it("says what it is doing, once, and comes back", async () => {
    const work = slowly();
    const pay = vi.fn(() => work.promise);
    render(
      <WorkButton working="Counting your cash…" onClick={pay}>
        Pay $120
      </WorkButton>,
    );
    fireEvent.click(screen.getByRole("button", { name: "Pay $120" }));
    const button = screen.getByRole("button", { name: "Counting your cash…" });
    expect(button.getAttribute("aria-busy")).toBe("true");
    fireEvent.click(button);
    fireEvent.click(button);
    expect(pay).toHaveBeenCalledTimes(1);

    await act(async () => work.ok());
    expect(screen.getByRole("button", { name: "Pay $120" }).getAttribute("aria-busy")).toBeNull();
  });

  it("comes back after a failure too", async () => {
    const work = slowly();
    render(
      <WorkButton working="Sending…" onClick={() => work.promise}>
        Send
      </WorkButton>,
    );
    fireEvent.click(screen.getByRole("button"));
    await act(async () => work.fail(new Error("no")));
    expect(screen.getByRole("button", { name: "Send" })).toBeTruthy();
  });

  it("owns up when it is slow", () => {
    vi.useFakeTimers();
    render(
      <WorkButton working="Sending…" onClick={() => new Promise(() => {})}>
        Send
      </WorkButton>,
    );
    fireEvent.click(screen.getByRole("button"));
    act(() => void vi.advanceTimersByTime(8100));
    expect(screen.getByRole("button", { name: "Still working…" })).toBeTruthy();
  });

  it("shows nothing for a click that is over at once", () => {
    render(
      <WorkButton working="Sending…" onClick={() => undefined}>
        Send
      </WorkButton>,
    );
    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("button", { name: "Send" })).toBeTruthy();
  });
});

describe("restarting the game", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    saves.listSaves.mockResolvedValue({
      state: { autosave: true, dirty: false, anchored: false },
      slots: [{ slot: "1", name: "", story: "", cash: 0, badges: 0 }],
    });
  });
  const askToRestart = async () => {
    render(<SaveGames />);
    fireEvent.click(await screen.findByRole("button", { name: "Restart…" }));
    fireEvent.click(screen.getByRole("button", { name: "Yes, restart" }));
  };

  it("answers the click, then holds the loading screen until the page reloads", async () => {
    const work = slowly();
    saves.restartGame.mockReturnValue(work.promise);
    await askToRestart();
    fireEvent.click(screen.getByRole("button", { name: "Restarting…" }));
    expect(saves.restartGame).toHaveBeenCalledTimes(1);
    await act(async () => work.ok());
    expect(screen.getByText("Starting a new game…")).toBeTruthy();
  });

  it("says so beside the button when it did not work", async () => {
    saves.restartGame.mockRejectedValue(new Error("The server is not answering."));
    await askToRestart();
    expect((await screen.findByRole("alert")).textContent).toBe("The server is not answering.");
    expect(screen.getByRole("button", { name: "Yes, restart" })).toBeTruthy();
  });
});
