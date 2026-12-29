import { describe, it, expect } from "vitest";
import { render } from "@testing-library/react";
import { Portrait } from "./Portrait";
import { BEARDS, CLOTHES, FACES_FOR, HAIRSTYLES } from "@/framework/player/identity";
import { CAST, speakerFor } from "@/buildings/cafe/cast";
import { CAFE_CAST, CAFE_CREW, CROWD, MAISON_CAST, PLAYER, paletteOf } from "./characters";

describe("the conversation portrait", () => {
  it("draws everyone in the café's cast", () => {
    for (const m of CAST) {
      const s = speakerFor(m.id)!;
      const { container, unmount } = render(<Portrait look={s.look} />);
      expect(container.querySelector("svg"), `${m.id} drew nothing`).toBeTruthy();
      unmount();
    }
  });

  it("draws every design on the character sheet, the player and the crowd too", () => {
    const looks = [
      PLAYER.look,
      ...[CAFE_CAST, CAFE_CREW, MAISON_CAST].flatMap((set) =>
        Object.values(set).map((d) => d.look),
      ),
      ...CROWD,
    ];
    for (const look of looks) {
      const { container, unmount } = render(<Portrait look={look} />);
      expect(container.querySelector("svg")).toBeTruthy();
      unmount();
    }
  });

  it("gives the walking figure the same hair, beard and glasses", () => {
    expect(paletteOf(CAFE_CAST.marcus.look)).toMatchObject({
      hairStyle: "receding",
      beard: true,
      glasses: true,
    });
    // Stubble is too fine for a twelve-pixel face; glasses on the head are not worn.
    expect(paletteOf(CAFE_CAST.tomas.look).beard).toBe(false);
    expect(paletteOf(MAISON_CAST.elise.look).glasses).toBe(false);
    expect(paletteOf(CAFE_CAST.owen.look).outfit).toBe("suit");
  });

  it("draws every hairstyle, bare-headed and under each hat, with no two alike", () => {
    for (const hat of [undefined, "cap", "toque"] as const) {
      const drawn = HAIRSTYLES.map(({ value }) => {
        const { container, unmount } = render(
          <Portrait look={{ ...PLAYER.look, hairStyle: value, hat }} />,
        );
        const paths = [...container.querySelectorAll("path")].map((p) => p.getAttribute("d"));
        unmount();
        expect(paths.join(), `${value} has a broken path`).not.toMatch(/NaN|undefined/);
        return paths.join();
      });
      if (!hat) expect(new Set(drawn).size).toBe(HAIRSTYLES.length);
    }
  });

  it("draws every beard on every face shape, with no two alike", () => {
    for (const { value: face } of FACES_FOR.male) {
      const drawn = BEARDS.map(({ value }) => {
        const beard = value === "none" ? undefined : value;
        const { container, unmount } = render(<Portrait look={{ ...PLAYER.look, face, beard }} />);
        const paths = [...container.querySelectorAll("path")].map((p) => p.getAttribute("d"));
        unmount();
        expect(paths.join(), `${value} has a broken path`).not.toMatch(/NaN|undefined/);
        return paths.join();
      });
      expect(new Set(drawn).size).toBe(BEARDS.length);
    }
  });

  it("shows the second colour on everything the player can wear", () => {
    for (const { value: clothes, label } of CLOTHES) {
      const [a, b] = [0x2f8f86, 0xf0954f].map((accent) => {
        const { container, unmount } = render(
          <Portrait look={{ ...PLAYER.look, clothes, accent }} />,
        );
        const fills = [...container.querySelectorAll("path")].map((p) => p.getAttribute("fill"));
        unmount();
        return fills.join();
      });
      expect(a, label).not.toBe(b);
    }
  });

  it("dresses the staff in the uniform and Owen in a suit and tie", () => {
    const fills = (id: "priya" | "owen") => {
      const { container } = render(<Portrait look={speakerFor(id)!.look} />);
      return [...container.querySelectorAll("[fill]")].map((e) => e.getAttribute("fill"));
    };
    // Priya's apron is the uniform's black; Owen's tie is his accent colour.
    expect(fills("priya")).toContain("#1d1d22");
    expect(fills("owen")).toContain("#7a2a33");
  });

  it("is named for assistive tech only when asked to be", () => {
    const look = speakerFor("owen")!.look;
    const quiet = render(<Portrait look={look} />);
    expect(quiet.container.querySelector("svg")!.getAttribute("aria-hidden")).toBe("true");
    quiet.unmount();
    const named = render(<Portrait look={look} title="Owen" />);
    expect(named.getByRole("img", { name: "Owen" })).toBeTruthy();
  });
});
