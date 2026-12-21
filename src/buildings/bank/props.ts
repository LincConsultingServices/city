// Meridian Bank's look — procedural, the same technique the Café and MAISON use:
// every prop is drawn once with vector Graphics and baked to a texture, so the
// room ships without waiting on painted art.
//
// The house: "modern corporate blue" — white walls over a light-oak dado, a
// light-oak floor, one bright brand blue and brushed-steel trim. Open, clean and
// friendly; the kind of branch that looks like it wants you to walk in.
//
// Every colour is a role (floor, wall, wood, brand, trim…), not a material, so a
// new theme is a new palette — the drawings below never name a colour.
//
// Faces: on this camera the two visible faces of a box are the one facing +y
// (the "left" face here) and the one facing +x (the "right" face). So anything
// on the back wall (y = 0) puts its detail on the left face, and anything
// against the left wall (x = 0) — the ATMs, the printer, the board — puts its
// detail on the right face, where you can see it.
import { Graphics, Texture, type Renderer } from "pixi.js";
import { TILE_W, TILE_H } from "@/lib/iso";
import type { PropKind } from "./room";

const HW = TILE_W / 2;
const HH = TILE_H / 2;

export const BANK_PALETTE = {
  /** Outside the room. */
  void: 0x0b0e14,
  /** The banking hall: light-oak boards. */
  floorHall: 0xe6d2b4,
  floorHallAlt: 0xdcc5a2,
  floorSeam: 0xc8ad86,
  /** Behind the counter: pale grey vinyl. */
  floorBack: 0xd8dde4,
  floorBackAlt: 0xcfd5dd,
  /** The manager's office: brand-blue carpet. */
  floorOffice: 0x2f68b4,
  floorOfficeAlt: 0x2b61a9,
  /** Walls: white paint over a light-oak dado, a blue rail between. */
  wallPaint: 0xf7f9fc,
  dado: 0xc8a77e,
  rail: 0x1666c5,
  /** Furniture wood. */
  wood: 0xc8a77e,
  woodLight: 0xddc4a0,
  woodDark: 0xa98762,
  /** The counter: white body, oak top. */
  counterBody: 0xf1f4f8,
  counterTop: 0xd2b48c,
  /** The one strong colour — signs, machines, seats, the runner. */
  brand: 0x1666c5,
  brandLight: 0x3d86d8,
  brandDeep: 0x0f4c98,
  /** Brushed-steel trim, where the old house used gold. */
  trim: 0xb7c2d0,
  trimLight: 0xe4eaf1,
  /** The "go here next" marker: warm, so it never reads as part of the room. */
  next: 0xf08c00,
  /** Text on brand-coloured signs. */
  signInk: 0xffffff,
  /** Pools of light on the floor: a clean daylight white. */
  light: 0xf4f8ff,
  glass: 0xc7def2,
  steel: 0x4a5160,
  steelLight: 0x8d96a6,
  screen: 0x0e2f57,
  screenGlow: 0x7cc0ff,
  leaf: 0x3f7a4a,
  leafLight: 0x5b9a5e,
  pot: 0xf2f4f7,
  paper: 0xf6f7f9,
  red: 0xc7453b,
  green: 0x3f9a5a,
  ink: 0x22252c,
} as const;

const P = BANK_PALETTE;

/** Darken (k < 1) or lighten (k > 1), clamped per channel — see MAISON's props.ts for why. */
export function shade(color: number, k: number): number {
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return (ch((color >> 16) & 0xff) << 16) | (ch((color >> 8) & 0xff) << 8) | ch(color & 0xff);
}

const LEFT_FACE = 0.8;
const RIGHT_FACE = 0.62;

/** Every prop bakes against the same full-tile box so anchor(0.5, 1) lands on the tile. */
function pin(g: Graphics): Graphics {
  return g.rect(-HW, -HH, TILE_W, TILE_H).fill({ color: 0x000000, alpha: 0 });
}

/**
 * A box standing on the tile. `f` is its footprint as a fraction of the tile,
 * `lift` raises its base (a monitor on a desk, a sign on a wall).
 */
function isoBox(
  g: Graphics,
  f: number,
  h: number,
  color: number,
  topColor = color,
  lift = 0,
  alpha = 1,
): Graphics {
  const w = HW * f;
  const d = HH * f;
  const b = -lift;
  g.poly([-w, b - h, 0, b + d - h, 0, b + d, -w, b]).fill({
    color: shade(color, LEFT_FACE),
    alpha,
  });
  g.poly([0, b + d - h, w, b - h, w, b, 0, b + d]).fill({ color: shade(color, RIGHT_FACE), alpha });
  g.poly([0, b - d - h, w, b - h, 0, b + d - h, -w, b - h]).fill({ color: topColor, alpha });
  return g;
}

/** A flat diamond on the floor. */
function isoFlat(g: Graphics, f: number, color: number, alpha = 1): Graphics {
  const w = HW * f;
  const d = HH * f;
  return g.poly([0, -d, w, 0, 0, d, -w, 0]).fill({ color, alpha });
}

/**
 * A panel painted on the +y ("left") face of a full-width box: `u0..u1` across
 * the face (0 = left corner, 1 = bottom corner), `v0..v1` up it in pixels.
 */
function leftPanel(
  g: Graphics,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  color: number,
  alpha = 1,
  f = 1,
) {
  const w = HW * f;
  const d = HH * f;
  const pt = (u: number, v: number) => [-w + u * w, u * d - v];
  g.poly([...pt(u0, v1), ...pt(u1, v1), ...pt(u1, v0), ...pt(u0, v0)]).fill({ color, alpha });
}

/** The same on the +x ("right") face: u = 0 is the bottom corner, 1 the right corner. */
function rightPanel(
  g: Graphics,
  u0: number,
  u1: number,
  v0: number,
  v1: number,
  color: number,
  alpha = 1,
  f = 1,
) {
  const w = HW * f;
  const d = HH * f;
  const pt = (u: number, v: number) => [u * w, d - u * d - v];
  g.poly([...pt(u0, v1), ...pt(u1, v1), ...pt(u1, v0), ...pt(u0, v0)]).fill({ color, alpha });
}

const WALL_H = 110;

/** White paint above an oak dado, a brand-blue rail between — the bank's wall. */
function wall(g: Graphics): Graphics {
  isoBox(g, 1, WALL_H, P.wallPaint, shade(P.wallPaint, 1.02));
  leftPanel(g, 0, 1, 0, 34, P.dado);
  rightPanel(g, 0, 1, 0, 34, P.dado);
  leftPanel(g, 0, 1, 34, 37, P.rail);
  rightPanel(g, 0, 1, 34, 37, P.rail);
  return g;
}

function plant(g: Graphics): Graphics {
  isoBox(g, 0.36, 18, P.pot, shade(P.pot, 1.1));
  g.circle(0, -34, 14).fill(P.leaf);
  g.circle(-8, -44, 10).fill(P.leafLight);
  g.circle(8, -46, 11).fill(P.leaf);
  g.circle(0, -56, 9).fill(P.leafLight);
  return g;
}

function drawProp(kind: PropKind): Graphics {
  const g = pin(new Graphics());

  switch (kind) {
    case "wall":
      return wall(g);

    case "wall_clock": {
      wall(g);
      // A round brass clock on the +y face.
      const cx = -HW / 2;
      const cy = HH / 2 - 72;
      g.ellipse(cx, cy, 15, 17).fill(P.trim);
      g.ellipse(cx, cy, 12, 14).fill(P.paper);
      g.moveTo(cx, cy)
        .lineTo(cx, cy - 10)
        .stroke({ color: P.ink, width: 2 });
      g.moveTo(cx, cy)
        .lineTo(cx + 6, cy + 3)
        .stroke({ color: P.ink, width: 2 });
      return g;
    }

    case "wall_logo": {
      wall(g);
      // The house mark: a white disc with a blue "M", over a blue plaque.
      leftPanel(g, 0.12, 0.88, 52, 96, P.brand);
      const cx = -HW / 2;
      const cy = HH / 2 - 74;
      g.circle(cx, cy, 13).fill(P.signInk);
      g.poly([cx - 7, cy + 6, cx - 7, cy - 6, cx, cy + 1, cx + 7, cy - 6, cx + 7, cy + 6]).stroke({
        color: P.brand,
        width: 2.5,
        join: "round",
      });
      return g;
    }

    case "wall_vault": {
      wall(g);
      // The vault door: a great steel disc with a wheel. Always closed.
      const cx = -HW / 2;
      const cy = HH / 2 - 52;
      g.ellipse(cx, cy, 30, 38).fill(shade(P.steel, 0.8));
      g.ellipse(cx, cy, 26, 33).fill(P.steelLight);
      g.ellipse(cx, cy, 20, 26).stroke({ color: P.steel, width: 2 });
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        g.moveTo(cx, cy)
          .lineTo(cx + Math.cos(a) * 13, cy + Math.sin(a) * 16)
          .stroke({ color: P.steel, width: 3, cap: "round" });
      }
      g.circle(cx, cy, 4).fill(P.trim);
      return g;
    }

    case "shopfront": {
      // Low oak base, tall glass above, a steel mullion.
      isoBox(g, 1, 16, P.wood, P.woodLight);
      isoBox(g, 1, 58, P.glass, shade(P.glass, 1.08), 16, 0.38);
      g.rect(-1, -74, 2, 58).fill({ color: P.trim, alpha: 0.7 });
      return g;
    }

    case "door": {
      // Two glass leaves held open, steel handles — a threshold, not a wall.
      isoFlat(g, 0.95, P.brand, 0.9);
      isoFlat(g, 0.7, P.trim, 0.35);
      return g;
    }

    case "wall_sill":
      return isoBox(g, 1, 14, P.dado, shade(P.dado, 1.15));

    case "glass": {
      // The manager's office: glass on an oak sill, a steel frame on top.
      // A thin pane, not a slab: low oak sill, see-through glass with no lid,
      // and a rail along the top edges only — a full top face read as a solid
      // ceiling over the whole office.
      isoBox(g, 1, 10, P.wood, P.woodLight);
      const w = HW;
      const d = HH;
      g.poly([-w, -10 - 64, 0, d - 10 - 64, 0, d - 10, -w, -10]).fill({
        color: P.glass,
        alpha: 0.22,
      });
      g.poly([0, d - 10 - 64, w, -10 - 64, w, -10, 0, d - 10]).fill({
        color: shade(P.glass, 0.85),
        alpha: 0.22,
      });
      g.moveTo(-w, -74)
        .lineTo(0, d - 74)
        .lineTo(w, -74)
        .stroke({ color: P.trim, width: 2, alpha: 0.9 });
      return g;
    }

    case "glass_door": {
      isoFlat(g, 0.9, P.wood, 0.8);
      g.rect(-HW * 0.9, -86, 3, 72).fill({ color: P.trim, alpha: 0.8 });
      g.rect(HW * 0.9 - 3, -86, 3, 72).fill({ color: P.trim, alpha: 0.8 });
      return g;
    }

    case "counter": {
      // White counter with an oak top and a blue kick strip.
      isoBox(g, 1, 40, P.counterBody, P.counterTop);
      leftPanel(g, 0, 1, 2, 6, P.brand);
      rightPanel(g, 0, 1, 2, 6, P.brand);
      return g;
    }

    case "counter_window": {
      isoBox(g, 1, 40, P.counterBody, P.counterTop);
      leftPanel(g, 0, 1, 2, 6, P.brand);
      rightPanel(g, 0, 1, 2, 6, P.brand);
      // The glass screen, with a speaking slot and a cash tray.
      isoBox(g, 0.86, 46, P.glass, shade(P.glass, 1.12), 40, 0.34);
      leftPanel(g, 0.35, 0.65, 40, 46, P.ink, 0.5, 0.86);
      // A little lamp, so the open window reads as open.
      g.circle(0, -96, 3).fill(P.screenGlow);
      return g;
    }

    case "filing_cabinet": {
      isoBox(g, 0.62, 62, P.steelLight, shade(P.steelLight, 1.08));
      for (let i = 0; i < 3; i++)
        leftPanel(g, 0.15, 0.85, 8 + i * 18, 22 + i * 18, shade(P.steelLight, 0.92), 1, 0.62);
      return g;
    }

    case "back_desk": {
      isoBox(g, 0.86, 30, P.wood, P.woodLight);
      // A cash-counting machine and a stack of paper.
      isoBox(g, 0.3, 12, P.steel, P.steelLight, 30);
      g.rect(10, -40, 12, 4).fill(P.paper);
      return g;
    }

    case "safe": {
      isoBox(g, 0.72, 58, P.steel, P.steelLight);
      leftPanel(g, 0.12, 0.88, 6, 52, shade(P.steel, 1.15), 1, 0.72);
      g.circle(-HW * 0.36, -22, 5).fill(P.trim);
      return g;
    }

    case "bookshelf": {
      isoBox(g, 0.86, 92, P.wood, P.woodLight);
      const books = [P.red, P.brandLight, P.trim, P.green, P.paper, P.brand];
      for (let s = 0; s < 3; s++) {
        for (let b = 0; b < 6; b++) {
          rightPanel(
            g,
            0.08 + b * 0.14,
            0.18 + b * 0.14,
            10 + s * 28,
            30 + s * 28,
            books[(b + s) % books.length],
            1,
            0.86,
          );
        }
      }
      return g;
    }

    case "manager_desk": {
      // Bigger, darker oak, with a green banker's lamp.
      isoBox(g, 0.92, 34, P.woodDark, P.woodLight);
      g.rect(-4, -52, 2, 14).fill(P.trim);
      g.ellipse(-3, -54, 9, 4).fill(P.green);
      g.rect(8, -40, 16, 5).fill(P.paper);
      return g;
    }

    case "rates_board": {
      // A blue board on the wall: the day's rates in white. The readable version is
      // the panel you open; this is how it looks across the hall.
      isoBox(g, 0.2, 24, P.wood, P.woodLight);
      rightPanel(g, 0.05, 0.95, 30, 96, P.brand);
      rightPanel(g, 0.12, 0.88, 84, 90, P.trim);
      for (let i = 0; i < 4; i++)
        rightPanel(g, 0.12, 0.7, 40 + i * 10, 44 + i * 10, P.signInk, 0.85);
      for (let i = 0; i < 4; i++) rightPanel(g, 0.76, 0.88, 40 + i * 10, 44 + i * 10, P.paper, 0.9);
      return g;
    }

    case "passbook_printer": {
      isoBox(g, 0.62, 44, P.steelLight, shade(P.steelLight, 1.1));
      rightPanel(g, 0.2, 0.8, 30, 36, P.ink, 1, 0.62); // the slot
      rightPanel(g, 0.25, 0.75, 14, 24, P.screen, 1, 0.62);
      g.circle(HW * 0.2, -10, 2).fill(P.green);
      return g;
    }

    case "atm": {
      // Blue cabinet, glowing screen, keypad, card slot — a steel cap on top.
      isoBox(g, 0.7, 76, P.brand, P.brandLight);
      rightPanel(g, 0.18, 0.82, 44, 66, P.screen, 1, 0.7);
      rightPanel(g, 0.24, 0.76, 48, 62, P.screenGlow, 0.55, 0.7);
      rightPanel(g, 0.3, 0.7, 24, 38, P.steelLight, 1, 0.7);
      rightPanel(g, 0.36, 0.64, 18, 20, P.ink, 1, 0.7);
      g.circle(0, -84, 5).fill(P.trim);
      return g;
    }

    case "drop_box": {
      isoBox(g, 0.5, 44, P.brand, P.brandLight);
      rightPanel(g, 0.25, 0.75, 32, 35, P.ink, 1, 0.5);
      rightPanel(g, 0.2, 0.8, 12, 22, P.trim, 0.9, 0.5);
      return g;
    }

    case "form_table": {
      // A standing table with slips in trays and a pen on a chain.
      isoBox(g, 0.7, 42, P.counterBody, P.counterTop);
      g.rect(-18, -50, 12, 6).fill(P.paper);
      g.rect(-2, -52, 12, 6).fill(shade(P.paper, 0.92));
      g.rect(14, -48, 12, 6).fill(P.trimLight);
      g.moveTo(-4, -46).lineTo(4, -40).stroke({ color: P.ink, width: 2 });
      return g;
    }

    case "leaflet_rack": {
      isoBox(g, 0.4, 70, P.wood, P.woodLight);
      const colours = [P.trim, P.brandLight, P.green, P.red];
      for (let i = 0; i < 4; i++) {
        leftPanel(g, 0.2, 0.8, 14 + i * 14, 24 + i * 14, colours[i], 1, 0.4);
        rightPanel(g, 0.2, 0.8, 14 + i * 14, 24 + i * 14, colours[(i + 2) % 4], 1, 0.4);
      }
      return g;
    }

    case "bench": {
      // Blue upholstered bench on dark steel legs, with a shadow so it sits on
      // the oak instead of floating over it.
      isoFlat(g, 0.7, P.ink, 0.18);
      g.rect(-HW * 0.4, -12, 3, 12).fill(P.steel);
      g.rect(HW * 0.4 - 3, -12, 3, 12).fill(P.steel);
      g.rect(-1.5, -6, 3, 9).fill(P.steel);
      isoBox(g, 0.62, 7, P.brandLight, shade(P.brandLight, 1.15), 12);
      return g;
    }

    case "desk": {
      // A customer desk with a monitor turned to the officer and a nameplate.
      isoBox(g, 0.82, 32, P.wood, P.woodLight);
      isoBox(g, 0.26, 4, P.ink, P.ink, 32);
      isoBox(g, 0.34, 22, P.ink, P.ink, 36);
      rightPanel(g, 0.1, 0.9, 2, 20, P.screen, 1, 0.34);
      g.rect(-24, -38, 14, 4).fill(P.trim);
      return g;
    }

    case "welcome_desk": {
      // The reception counter: white, oak top, a blue band and a bell.
      isoBox(g, 0.9, 36, P.counterBody, P.counterTop);
      leftPanel(g, 0, 1, 18, 22, P.brand, 1, 0.9);
      rightPanel(g, 0, 1, 18, 22, P.brand, 1, 0.9);
      g.ellipse(-10, -42, 5, 3).fill(P.trim);
      g.circle(-10, -44, 3).fill(P.trimLight);
      return g;
    }

    case "token_machine": {
      isoBox(g, 0.5, 64, P.brand, P.brandLight);
      leftPanel(g, 0.2, 0.8, 40, 56, P.screen, 1, 0.5);
      leftPanel(g, 0.28, 0.72, 44, 52, P.screenGlow, 0.6, 0.5);
      leftPanel(g, 0.3, 0.7, 24, 30, P.trim, 1, 0.5);
      leftPanel(g, 0.35, 0.65, 14, 16, P.paper, 1, 0.5);
      return g;
    }

    case "plant":
      return plant(g);
  }
}

export interface BankTextures {
  /** [hall a, hall b, back office a, back office b, manager's carpet a, carpet b] */
  floor: Texture[];
  prop: Record<PropKind, Texture>;
  all: Texture[];
}

const PROP_KINDS: PropKind[] = [
  "wall",
  "wall_clock",
  "wall_logo",
  "wall_vault",
  "shopfront",
  "door",
  "wall_sill",
  "glass",
  "glass_door",
  "counter",
  "counter_window",
  "filing_cabinet",
  "back_desk",
  "safe",
  "bookshelf",
  "manager_desk",
  "rates_board",
  "passbook_printer",
  "atm",
  "drop_box",
  "form_table",
  "leaflet_rack",
  "bench",
  "desk",
  "welcome_desk",
  "token_machine",
  "plant",
];

/** A hall floor tile: light oak, with plank seams so it reads as boards, not paint. */
function hallTile(base: number, offset: boolean): Graphics {
  const g = isoFlat(pin(new Graphics()), 1, base);
  // Seams run along one tile axis; alternate tiles shift them, like laid boards.
  const seams = offset ? [0.25, 0.75] : [0.5];
  for (const t of seams) {
    const sx = -HW + t * HW;
    const sy = -t * HH;
    g.moveTo(sx, sy)
      .lineTo(sx + HW, sy + HH)
      .stroke({ color: P.floorSeam, width: 1, alpha: 0.7 });
  }
  return g;
}

export function bakeBankTextures(renderer: Renderer): BankTextures {
  const all: Texture[] = [];
  const bake = (g: Graphics) => {
    const t = renderer.generateTexture({ target: g, resolution: 2 });
    g.destroy();
    all.push(t);
    return t;
  };

  const floor = [
    bake(hallTile(P.floorHall, false)),
    bake(hallTile(P.floorHallAlt, true)),
    bake(isoFlat(pin(new Graphics()), 1, P.floorBack)),
    bake(isoFlat(pin(new Graphics()), 1, P.floorBackAlt)),
    bake(isoFlat(pin(new Graphics()), 1, P.floorOffice)),
    bake(isoFlat(pin(new Graphics()), 1, P.floorOfficeAlt)),
  ];

  const prop = {} as Record<PropKind, Texture>;
  for (const kind of PROP_KINDS) prop[kind] = bake(drawProp(kind));

  return { floor, prop, all };
}

/** Exported for the test that every kind has a drawing. */
export const BAKED_KINDS: readonly PropKind[] = PROP_KINDS;
