import { act, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { User } from "firebase/auth";

const heard = vi.hoisted(() => ({ tell: (_: unknown) => {} }));
vi.mock("./firebase", () => ({
  onAuthChange: (cb: (u: unknown) => void) => {
    heard.tell = cb;
    return () => {};
  },
}));
vi.mock("@/framework/config/appConfig", async (real) => ({
  ...(await real<object>()),
  isConfigured: () => true,
}));
vi.mock("@/lib/reload", () => ({ reloadPage: vi.fn() }));

import { AuthProvider } from "./AuthProvider";
import { reloadPage } from "@/lib/reload";

const who = (uid: string) => ({ uid }) as User;
const tell = (u: User | null) => {
  act(() => heard.tell(u));
  act(() => void vi.runAllTimers());
};

describe("two people on one browser", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.mocked(reloadPage).mockClear();
    render(<AuthProvider>x</AuthProvider>);
  });
  afterEach(() => void vi.useRealTimers());

  it("starts clean when somebody logs out, so nothing of theirs is left for the next player", () => {
    tell(who("a"));
    expect(reloadPage).not.toHaveBeenCalled();
    tell(null);
    expect(reloadPage).toHaveBeenCalledTimes(1);
  });

  it("leaves the page alone on arrival and when the same player's sign-in is renewed", () => {
    tell(null);
    tell(who("a"));
    tell(who("a"));
    expect(reloadPage).not.toHaveBeenCalled();
  });

  it("starts clean when one player's sign-in turns straight into another's", () => {
    tell(who("a"));
    tell(who("b"));
    expect(reloadPage).toHaveBeenCalledTimes(1);
  });
});
