import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, fireEvent, within } from "@testing-library/react";

vi.mock("@/framework/api", () => ({
  api: { putCityState: vi.fn().mockResolvedValue({ ok: true, rev: 1, updatedAt: "" }) },
}));

import { CharacterCreator } from "./CharacterCreator";
import {
  BEARDS,
  HAIRSTYLES_FOR,
  defaultIdentity,
  resetIdentity,
  useIdentity,
  withGender,
} from "@/framework/player/identity";

beforeEach(() => {
  localStorage.clear();
  resetIdentity();
});

describe("the character creator", () => {
  const radios = (group: string) =>
    within(screen.getByRole("radiogroup", { name: group })).getAllByRole("radio");
  const choose = (group: string, name: string) =>
    fireEvent.click(
      within(screen.getByRole("radiogroup", { name: group })).getByRole("radio", { name }),
    );
  const open = (tab: string) => fireEvent.click(screen.getByRole("tab", { name: tab }));
  const labels = (group: string) => radios(group).map((r) => r.getAttribute("aria-label"));
  const chosen = (group: string) =>
    radios(group)
      .find((r) => r.getAttribute("aria-checked") === "true")
      ?.getAttribute("aria-label");

  it("offers each gender its own hairstyles, and a beard only to men", () => {
    render(<CharacterCreator onDone={() => {}} />);
    expect(labels("Hairstyle")).toEqual(HAIRSTYLES_FOR.male.map((h) => h.label));
    open("Beard");
    expect(labels("Beard")).toEqual(BEARDS.map((b) => b.label));
    choose("Beard", "Long beard");
    // A woman has no Beard tab, so the page moves on to one she has.
    choose("Gender", "Female");
    expect(screen.queryByRole("tab", { name: "Beard" })).toBeNull();
    expect(labels("Hairstyle")).toEqual(HAIRSTYLES_FOR.female.map((h) => h.label));
  });

  it("gives back the hair and beard they had when they change their mind about gender", () => {
    render(<CharacterCreator onDone={() => {}} />);
    choose("Hairstyle", "Spiky");
    open("Beard");
    choose("Beard", "Goatee");
    choose("Gender", "Female");
    choose("Hairstyle", "Braids");
    choose("Gender", "Male");
    expect(chosen("Hairstyle")).toBe("Spiky");
    open("Beard");
    expect(chosen("Beard")).toBe("Goatee");
    choose("Gender", "Female");
    expect(chosen("Hairstyle")).toBe("Braids");
  });

  it("puts a name under every choice except a body shape", () => {
    const { container } = render(<CharacterCreator onDone={() => {}} />);
    for (const gender of ["Male", "Female"]) {
      choose("Gender", gender);
      for (const tab of screen.getAllByRole("tab").map((t) => t.textContent!)) {
        open(tab);
        const panel = screen.getByRole("tabpanel");
        for (const r of within(panel).getAllByRole("radio")) {
          expect(r.textContent, `${tab}: ${r.getAttribute("aria-label")}`).toMatch(/[a-z]/);
        }
        expect(container.innerHTML).not.toMatch(/curvy|\bbroad\b|\bslim\b|receding|thinning/i);
      }
      for (const r of radios("Body shape")) expect(r.textContent).toBe("");
    }
  });

  it("says what the second colour is on the clothes they picked", () => {
    render(<CharacterCreator onDone={() => {}} />);
    open("Clothes");
    choose("What you wear", "Coat & scarf");
    expect(screen.getByRole("radiogroup", { name: "Scarf colour" })).toBeTruthy();
    choose("What you wear", "Hoodie");
    expect(screen.getByRole("radiogroup", { name: "Hood colour" })).toBeTruthy();
  });

  it("shows the suit while they choose it, and their own clothes after", () => {
    render(<CharacterCreator onDone={() => {}} />);
    const showing = (name: string) =>
      within(screen.getByRole("radiogroup", { name: "Preview outfit" }))
        .getByRole("radio", { name })
        .getAttribute("aria-checked");
    open("Suit");
    expect(showing("Suit")).toBe("true");
    open("Extras");
    expect(showing("Your clothes")).toBe("true");
  });

  it("still shows a saved hairstyle that is no longer offered to them", () => {
    useIdentity.getState().setIdentity({
      ...withGender(defaultIdentity("Asha"), "female"),
      hairStyle: "buzz",
    });
    render(<CharacterCreator onDone={() => {}} />);
    expect(chosen("Hairstyle")).toBe("Buzz cut");
  });

  it("moves between the tabs with the arrow keys", () => {
    render(<CharacterCreator onDone={() => {}} />);
    fireEvent.keyDown(screen.getByRole("tab", { name: "Hair" }), { key: "ArrowRight" });
    const beard = screen.getByRole("tab", { name: "Beard" });
    expect(beard.getAttribute("aria-selected")).toBe("true");
    expect(document.activeElement).toBe(beard);
  });

  it("needs a name before the character can be confirmed", () => {
    const done = vi.fn();
    render(<CharacterCreator onDone={done} />);
    const confirm = screen.getByRole("button", { name: /Enter the city/ }) as HTMLButtonElement;
    expect(confirm.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Enter your name"), { target: { value: "Asha" } });
    expect(confirm.disabled).toBe(false);
  });

  it("confirms the chosen look as the player's identity", () => {
    const done = vi.fn();
    render(<CharacterCreator onDone={done} />);
    fireEvent.change(screen.getByLabelText("Enter your name"), { target: { value: "  Asha  " } });
    choose("Gender", "Female");
    choose("Hairstyle", "Bun");
    open("Face");
    choose("Skin tone", "Dark brown");
    fireEvent.click(screen.getByRole("button", { name: /Enter the city/ }));
    const id = useIdentity.getState().identity!;
    expect(id).toMatchObject({
      name: "Asha",
      gender: "female",
      hairStyle: "bun",
      skin: 0x8d5a3b,
      confirmed: true,
    });
    expect(done).toHaveBeenCalled();
  });

  it("randomizes the look but keeps the name, and resets to where it started", () => {
    render(<CharacterCreator onDone={() => {}} />);
    const name = screen.getByLabelText("Enter your name") as HTMLInputElement;
    fireEvent.change(name, { target: { value: "Asha" } });
    fireEvent.click(screen.getByRole("button", { name: "Surprise me" }));
    expect(name.value).toBe("Asha");
    choose("Gender", "Female");
    choose("Hairstyle", "Bob");
    fireEvent.click(screen.getByRole("button", { name: "Start again" }));
    expect(
      within(screen.getByRole("radiogroup", { name: "Hairstyle" }))
        .getByRole("radio", { name: "Side part" })
        .getAttribute("aria-checked"),
    ).toBe("true");
  });

  it("opens on the character the player already has, after a restart", () => {
    useIdentity.getState().setIdentity({
      v: 1,
      name: "Asha",
      gender: "female",
      build: "average",
      face: "oval",
      skin: 0x6b4329,
      hairStyle: "ponytail",
      hair: 0x101010,
      eyes: 0x4a2c18,
      beard: "none",
      freckles: false,
      clothes: "hoodie",
      top: 0x5fae6f,
      accent: 0x1f3d70,
      legs: 0x2a3350,
      shoes: 0xf2f2ee,
      suit: 0x2f3a4f,
      glasses: null,
      earrings: "hoops",
      cap: null,
      sunglasses: false,
      confirmed: false,
    });
    render(<CharacterCreator onDone={() => {}} />);
    expect((screen.getByLabelText("Enter your name") as HTMLInputElement).value).toBe("Asha");
    expect(
      within(screen.getByRole("radiogroup", { name: "Hairstyle" }))
        .getByRole("radio", { name: "Ponytail" })
        .getAttribute("aria-checked"),
    ).toBe("true");
  });
});
