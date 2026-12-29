import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CHAPTERS, type BankProgress, type ChapterId } from "./chapters";
import { CHAPTER_ABOUT, PEEK_MS, stopAt, stopState, whereOnRoad } from "./road";
import { Roadmap } from "./Roadmap";
import { resetRoomState, useRoomStore } from "./roomStore";

const set = (...ids: ChapterId[]) => new Set<ChapterId>(ids);
const progress = (
  done: ReadonlySet<ChapterId>,
  over: Partial<BankProgress> = {},
): BankProgress => ({
  chapters: done,
  checks: {},
  intros: new Set(),
  tried: new Set(),
  seen: new Set(),
  ...over,
});

describe("where you are on the road", () => {
  it("is the chapter the guide box is on", () => {
    expect(whereOnRoad(set(1, 2, 3, 4, 5, 6, 7, 8), 10)).toBe(10);
  });
  it("is the first not done when the guide box has nothing, or an old chapter", () => {
    expect(whereOnRoad(set(1, 2), null)).toBe(3);
    expect(whereOnRoad(set(1, 2, 3), 2)).toBe(4);
  });
  it("is nowhere once they are all done", () => {
    expect(whereOnRoad(new Set(CHAPTERS.map((c) => c.id)), null)).toBeNull();
  });
  it("tells done, here and ahead apart", () => {
    expect([1, 2, 3].map((c) => stopState(c as ChapterId, set(1), 2))).toEqual([
      "done",
      "here",
      "ahead",
    ]);
  });
});

describe("the road", () => {
  it("runs along the top row and back along the bottom, one step at a time", () => {
    expect(stopAt(1)).toEqual({ col: 0, row: 0 });
    expect(stopAt(6)).toEqual({ col: 4, row: 1 });
    expect(stopAt(10)).toEqual({ col: 0, row: 1 });
    for (let id = 2; id <= 10; id++) {
      const a = stopAt((id - 1) as ChapterId);
      const b = stopAt(id as ChapterId);
      expect(Math.abs(a.col - b.col) + Math.abs(a.row - b.row)).toBe(1);
    }
  });
});

describe("the roadmap", () => {
  beforeEach(resetRoomState);
  afterEach(() => vi.useRealTimers());
  const show = (p = progress(set(1, 2)), hidden = false, onCheck = vi.fn()) => ({
    onCheck,
    ...render(<Roadmap progress={p} leadingTo={null} hidden={hidden} onCheck={onCheck} />),
  });
  const button = () => screen.getByRole("button", { name: /^Roadmap/ });
  const open = () => useRoomStore.getState().roadmap;

  it("starts closed, and opens and closes from its button", () => {
    show();
    expect(button()).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(button());
    expect(button()).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(button());
    expect(open()).toBeNull();
  });

  it("has every chapter with its line, and marks the one you are on", () => {
    show();
    for (const c of CHAPTERS) {
      expect(screen.getByText(c.title)).toBeInTheDocument();
      expect(screen.getByText(CHAPTER_ABOUT[c.id])).toBeInTheDocument();
    }
    const now = document.querySelectorAll('[aria-current="step"]');
    expect(now).toHaveLength(1);
    expect(now[0]).toHaveTextContent("Cash in, cash out");
  });

  it("goes away when you set off walking, or click somewhere else", () => {
    show();
    fireEvent.click(button());
    fireEvent.keyDown(window, { key: "w" });
    expect(open()).toBeNull();
    fireEvent.click(button());
    fireEvent.pointerDown(screen.getByText("Cheques"));
    expect(open()).not.toBeNull();
    fireEvent.pointerDown(document.body);
    expect(open()).toBeNull();
  });

  it("gives the quick check of a done chapter again, and only those", () => {
    const { onCheck } = show(progress(set(1, 2), { checks: { 2: { score: 1, of: 2 } } }));
    expect(screen.getAllByText(/^Quick check/)).toHaveLength(2);
    fireEvent.click(screen.getByText("Quick check: 1 of 2 · try again"));
    expect(onCheck).toHaveBeenCalledWith(2);
  });

  it("comes up by itself after a chapter, and leaves by itself", () => {
    vi.useFakeTimers();
    show();
    act(() => useRoomStore.getState().setRoadmap({ kind: "peek", from: 2 }));
    expect(button()).toHaveAttribute("aria-expanded", "true");
    act(() => vi.advanceTimersByTime(PEEK_MS + 50));
    expect(open()).toBeNull();
  });

  it("is put away by a card", () => {
    const { rerender } = show();
    fireEvent.click(button());
    rerender(<Roadmap progress={progress(set(1))} leadingTo={null} hidden onCheck={vi.fn()} />);
    expect(open()).toBeNull();
  });
});
