// The Café's look — procedural. Every prop is drawn once with vector Graphics and
// baked to a texture (renderer.generateTexture), the same technique the city uses
// for its people (world/characterArt.ts) and its sky. No binary assets, so the
// room ships without waiting on an art pipeline; PROP_SPRITE (assets.ts) is the
// seam where a real sprite takes over per-kind.
//
// Cream plaster, oak and marble with one accent, a deep green, all sitting in a
// dark surround. The walls and floor are kept light and quiet so the furniture
// and, above all, the people stand out against them.
import { Graphics, Texture, type Renderer } from "pixi.js";
import { TILE_W, TILE_H } from "@/lib/iso";
import type { PropKind, SeatStyle } from "./room";
import { PROP_SPRITE, cafeTex } from "./assets";
import {
  COUNTER_H,
  ON_COUNTER,
  ON_TABLE,
  SEAT_HALF,
  SEAT_TOP,
  SILL_H,
  TABLE_H,
} from "./proportions";
import { seatShift } from "./sitting";

const HW = TILE_W / 2; // 66 — half a tile diamond, on the x axis
const HH = TILE_H / 2; // 33 — half a tile diamond, on the y axis

export const CAFE_PALETTE = {
  /** Beyond the walls. The room is a lit island in this. */
  void: 0x140f10,
  /** The seating floor: oak boards, a shade darker than the tables on it. */
  oak: 0xc49b70,
  oakSeam: 0x9c7650,
  /** The lane in front of the counter, and behind it: cream and sage tile. */
  tileLight: 0xe6dcc6,
  tileSage: 0xb3bfa6,
  tileSeam: 0xa79d86,
  /** Cream plaster over a wood panel, so people stand out against both. */
  plaster: 0xf4e9d4,
  panel: 0x9a6f4a,
  panelDark: 0x7c5637,
  /** The tops of the walls: dark, so the room and not its shell is what you see. */
  wallCap: 0x5a3f2d,
  /** The one accent: the counter, the cushions, the leaves. */
  forest: 0x2f6650,
  oxblood: 0xa5503f,
  counterTop: 0xefe5d3,
  marble: 0xf5efe4,
  marbleEdge: 0xcdbfa8,
  woodDark: 0x5c3a28,
  woodMid: 0x7a4f36,
  cream: 0xe8dfd0,
  steel: 0xcfcbc2,
  espresso: 0x3a3134,
  green: 0x4e8a4c,
  brass: 0xc9a227,
  glass: 0x9fb7bd,
  sky: 0xcfe8ee,
  /** The kitchen back wall: white tile and grey grout. */
  tile: 0xf0ede6,
  grout: 0xb9b3a8,
  /** The warm pool of light the room sits in. */
  lamp: 0xffc98a,
  sun: 0xfff0c4,
} as const;

const P = CAFE_PALETTE;

/** Darken or lift a hex colour by `k` (1 = unchanged). */
export function shade(color: number, k: number): number {
  const r = Math.min(255, Math.round(((color >> 16) & 0xff) * k));
  const g = Math.min(255, Math.round(((color >> 8) & 0xff) * k));
  const b = Math.min(255, Math.round((color & 0xff) * k));
  return (r << 16) | (g << 8) | b;
}

const LEFT_FACE = 0.74;
const RIGHT_FACE = 0.56;

/**
 * Every prop bakes against the same invisible full-tile box, so `anchor(0.5, 1)`
 * always lands on the tile's bottom vertex no matter how tall or small the prop
 * is. Without this pin each texture would anchor to its own bounds and the room
 * would jitter between prop sizes.
 */
function pin(g: Graphics): Graphics {
  return g.rect(-HW, -HH, TILE_W, TILE_H).fill({ color: 0x000000, alpha: 0 });
}

/** A box standing on the tile: `f` is its footprint as a fraction of the tile. */
function isoBox(g: Graphics, f: number, h: number, color: number, topColor = color): Graphics {
  const w = HW * f;
  const d = HH * f;
  g.poly([-w, -h, 0, d - h, 0, d, -w, 0]).fill(shade(color, LEFT_FACE));
  g.poly([0, d - h, w, -h, w, 0, 0, d]).fill(shade(color, RIGHT_FACE));
  g.poly([0, -d - h, w, -h, 0, d - h, -w, -h]).fill(topColor);
  return g;
}

/** A point in the tile's own space: `mx`,`my` in cells from its centre, `z` px up. */
const pt = (mx: number, my: number, z: number): [number, number] => [
  (mx - my) * HW,
  (mx + my) * HH - z,
];

/**
 * A box anywhere on the tile, from its two corners in cells and its two heights.
 * What `isoBox` cannot do: a leg, a chair back, an arm.
 */
function block(
  g: Graphics,
  [x0, y0]: [number, number],
  [x1, y1]: [number, number],
  [z0, z1]: [number, number],
  color: number,
  topColor = shade(color, 1.12),
): Graphics {
  g.poly([pt(x0, y1, z1), pt(x1, y1, z1), pt(x1, y1, z0), pt(x0, y1, z0)].flat()).fill(
    shade(color, 0.86),
  );
  g.poly([pt(x1, y0, z1), pt(x1, y1, z1), pt(x1, y1, z0), pt(x1, y0, z0)].flat()).fill(
    shade(color, 0.66),
  );
  g.poly([pt(x0, y0, z1), pt(x1, y0, z1), pt(x1, y1, z1), pt(x0, y1, z1)].flat()).fill(topColor);
  return g;
}

/** A flat diamond lying on the floor: rugs, mats, the floor itself. */
function isoFlat(g: Graphics, f: number, color: number, alpha = 1): Graphics {
  const w = HW * f;
  const d = HH * f;
  g.poly([0, -d, w, 0, 0, d, -w, 0]).fill({ color, alpha });
  return g;
}

/** A flat diamond raised to `y` — table tops, counter tops. */
function isoFlatAt(g: Graphics, f: number, color: number, y: number): Graphics {
  const w = HW * f;
  const d = HH * f;
  g.poly([0, -d + y, w, y, 0, d + y, -w, y]).fill(color);
  return g;
}

// ── Wall faces ────────────────────────────────────────────────────────────────
//
// Anything hung on a wall has to be drawn ON the wall's projected face, not in
// flat screen space — that was the bug that turned every window and picture into
// a small triangle. A face is parametrised (u along the wall, v down it), so a
// frame is just a rectangle in face space.
//
// Which face is visible depends on where the room is: from the y=0 row the room
// lies down-left, so its inward face is the LEFT one; from the x=0 column the
// room lies down-right, so its inward face is the RIGHT one.

type Face = "left" | "right";

function facePoint(face: Face, h: number, u: number, v: number): [number, number] {
  return face === "left" ? [-HW + u * HW, -h + u * HH + v * h] : [u * HW, HH - h - u * HH + v * h];
}

/** A rectangle in face space (u,v ∈ 0..1), as a polygon on the wall. */
function faceRect(face: Face, h: number, u0: number, v0: number, u1: number, v1: number): number[] {
  const a = facePoint(face, h, u0, v0);
  const b = facePoint(face, h, u1, v0);
  const c = facePoint(face, h, u1, v1);
  const d = facePoint(face, h, u0, v1);
  return [...a, ...b, ...c, ...d];
}

/**
 * Draw what follows at `k` of its size, standing at height `z`. For things that
 * were drawn at `from` px up: a till on the counter, a vase on a table.
 */
function standing(g: Graphics, k: number, z: number, from = 0): Graphics {
  // Pixi applies these in the order they are written.
  return g.translateTransform(0, from).scaleTransform(k, k).translateTransform(0, -z);
}

const WALL_H = 84;

/** How the two inward faces take the light. */
const FACE_LIGHT: Record<Face, number> = { left: 0.97, right: 0.88 };

/** The wall: cream plaster above, a wood panel below, a rail between them. */
function wall(g: Graphics): Graphics {
  isoBox(g, 1, WALL_H, P.wallCap, P.wallCap);
  for (const face of ["left", "right"] as const) {
    const lit = FACE_LIGHT[face];
    const part = (u0: number, v0: number, u1: number, v1: number, color: number) =>
      g.poly(faceRect(face, WALL_H, u0, v0, u1, v1)).fill(shade(color, lit));
    part(0, 0, 1, 1, P.plaster);
    part(0, 0, 1, 0.035, P.panelDark);
    part(0, 0.62, 1, 1, P.panel);
    part(0, 0.6, 1, 0.64, shade(P.panel, 1.22));
    for (const u of [0, 0.5]) part(u + 0.09, 0.7, u + 0.41, 0.9, shade(P.panel, 0.9));
    part(0, 0.95, 1, 1, P.panelDark);
  }
  return g;
}

/** A tall window: wood frame, sky, two panes and a sill with something growing on it. */
function drawWindow(g: Graphics, face: Face): void {
  const part = (u0: number, v0: number, u1: number, v1: number, color: number, alpha = 1) =>
    g.poly(faceRect(face, WALL_H, u0, v0, u1, v1)).fill({ color, alpha });
  part(0.1, 0.08, 0.9, 0.62, P.woodMid);
  part(0.15, 0.12, 0.85, 0.58, P.sky);
  part(0.15, 0.4, 0.85, 0.58, 0xe9f3e2);
  // The light on the glass, and the bars across it.
  const [ax, ay] = facePoint(face, WALL_H, 0.2, 0.56);
  const [bx, by] = facePoint(face, WALL_H, 0.32, 0.56);
  const [cx, cy] = facePoint(face, WALL_H, 0.48, 0.13);
  const [dx, dy] = facePoint(face, WALL_H, 0.36, 0.13);
  g.poly([ax, ay, bx, by, cx, cy, dx, dy]).fill({ color: 0xffffff, alpha: 0.55 });
  part(0.485, 0.12, 0.515, 0.58, P.woodMid);
  part(0.15, 0.3, 0.85, 0.33, P.woodMid);
  part(0.06, 0.6, 0.94, 0.65, shade(P.panel, 1.3));
}

/** A framed thing on the wall: outer frame, mat, and the picture itself. */
function framed(
  g: Graphics,
  face: Face,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  inner: number,
  frame: number = P.brass,
): Graphics {
  g.poly(faceRect(face, WALL_H, u0, v0, u1, v1)).fill(frame);
  const iu = (u1 - u0) * 0.12;
  const iv = (v1 - v0) * 0.12;
  g.poly(faceRect(face, WALL_H, u0 + iu, v0 + iv, u1 - iu, v1 - iv)).fill(inner);
  return g;
}

// ── Individual props ──────────────────────────────────────────────────────────

function drawProp(kind: PropKind): Graphics {
  const g = pin(new Graphics());

  switch (kind) {
    case "wall_plank":
      return wall(g);

    case "wall_end":
    case "wall_end_far":
      // The last cell of each tall wall. One of its faces is outside the room, so
      // that one is as dark as the wall tops and only the inward one is finished.
      wall(g);
      g.poly(faceRect(kind === "wall_end" ? "left" : "right", WALL_H, 0, 0, 1, 1)).fill(
        shade(P.wallCap, 0.8),
      );
      return g;

    case "wall_sill":
      // Knee-high: it bounds the near edge of the room without ever standing
      // between the camera and someone walking along the front.
      isoBox(g, 1, SILL_H, P.panel, P.wallCap);
      return g;

    case "wall_planter":
    case "wall_planter_side": {
      // The same low wall with herbs growing along the top of it.
      isoBox(g, 1, SILL_H, P.panel, P.wallCap);
      const along = kind === "wall_planter";
      const [bx, by] = along ? [0.36, 0.17] : [0.17, 0.36];
      block(g, [-bx, -by], [bx, by], [SILL_H, SILL_H + 5], P.woodMid, shade(P.woodDark, 0.7));
      const tufts: Array<[number, number, number]> = [
        [-0.26, 0.04, 0.95],
        [-0.12, -0.06, 1.15],
        [0.02, 0.06, 1.0],
        [0.15, -0.05, 1.2],
        [0.28, 0.05, 1.05],
      ];
      for (const [mx, my, k] of tufts) {
        const [x, y] = along ? pt(mx, my, SILL_H + 8) : pt(my, mx, SILL_H + 8);
        g.ellipse(x, y, 7, 4.6).fill(shade(P.green, k * 0.85));
        g.ellipse(x - 1.5, y - 1.8, 4.2, 2.6).fill(shade(P.green, k * 1.1));
      }
      return g;
    }

    case "wall_window":
      wall(g);
      drawWindow(g, "left");
      return g;

    case "wall_window_side":
      wall(g);
      drawWindow(g, "right");
      return g;

    case "wall_books": {
      // A bookshelf built into the left wall: three shelves, spines and a plant.
      wall(g);
      const part = (u0: number, v0: number, u1: number, v1: number, color: number) =>
        g.poly(faceRect("right", WALL_H, u0, v0, u1, v1)).fill(color);
      part(0.06, 0.06, 0.94, 0.95, P.woodMid);
      part(0.11, 0.1, 0.89, 0.92, shade(P.woodDark, 0.75));
      const spines = [P.oxblood, P.cream, P.forest, P.brass, P.glass, P.woodMid, P.sun];
      for (let row = 0; row < 3; row++) {
        const foot = 0.35 + row * 0.27;
        for (let b = 0; b < 8; b++) {
          if ((b * 3 + row * 5) % 9 === 4) continue; // a gap where one is out
          const u = 0.13 + b * 0.093;
          const tall = 0.17 + ((b * 7 + row * 3) % 4) * 0.015;
          part(u, foot - tall, u + 0.075, foot, shade(spines[(b + row * 3) % spines.length], 0.95));
        }
        part(0.09, foot, 0.91, foot + 0.03, shade(P.woodMid, 1.15));
      }
      return g;
    }

    // One long chalkboard over two lengths of wall, big enough to read as the menu
    // from the door: headings, prices, and a cup drawn in the corner.
    case "wall_menu": {
      wall(g);
      const part = (u0: number, v0: number, u1: number, v1: number, color: number, alpha = 1) =>
        g.poly(faceRect("left", WALL_H, u0, v0, u1, v1)).fill({ color, alpha });
      part(0.06, 0.04, 1, 0.66, P.brass);
      part(0.09, 0.07, 1, 0.63, 0x26332d);
      part(0.18, 0.13, 0.56, 0.165, P.brass);
      for (let i = 0; i < 5; i++) {
        const v = 0.23 + i * 0.075;
        part(0.18, v, 0.18 + (i % 2 === 0 ? 0.42 : 0.32), v + 0.022, P.cream, 0.85);
        part(0.78, v, 0.88, v + 0.022, P.brass, 0.9);
      }
      return g;
    }

    case "wall_menu_end": {
      wall(g);
      const part = (u0: number, v0: number, u1: number, v1: number, color: number, alpha = 1) =>
        g.poly(faceRect("left", WALL_H, u0, v0, u1, v1)).fill({ color, alpha });
      part(0, 0.04, 0.94, 0.66, P.brass);
      part(0, 0.07, 0.91, 0.63, 0x26332d);
      part(0.1, 0.13, 0.4, 0.165, P.brass);
      for (let i = 0; i < 3; i++) {
        const v = 0.23 + i * 0.075;
        part(0.1, v, 0.1 + (i % 2 === 0 ? 0.3 : 0.38), v + 0.022, P.cream, 0.85);
      }
      // The cup, in chalk.
      const [x, y] = facePoint("left", WALL_H, 0.7, 0.42);
      g.poly([x - 10, y - 11, x + 8, y - 2, x + 5, y + 9, x - 6, y + 4]).fill({
        color: P.cream,
        alpha: 0.9,
      });
      g.ellipse(x + 10, y + 1, 3.5, 4).stroke({ color: P.cream, width: 1.6, alpha: 0.9 });
      for (const dx of [-4, 2]) {
        g.moveTo(x + dx, y - 13 + dx * 0.5)
          .lineTo(x + dx + 2, y - 18 + dx * 0.5)
          .lineTo(x + dx, y - 23 + dx * 0.5)
          .stroke({ color: P.cream, width: 1.4, alpha: 0.7 });
      }
      return g;
    }

    case "wall_art": {
      wall(g);
      framed(g, "left", 0.12, 0.12, 0.52, 0.5, P.marble, P.woodDark);
      // A coffee branch on the big one, a warm abstract on the small one.
      const [x, y] = facePoint("left", WALL_H, 0.32, 0.31);
      g.ellipse(x - 4, y - 3, 6, 3.5).fill(P.forest);
      g.ellipse(x + 4, y + 2, 6, 3.5).fill(shade(P.green, 1.05));
      g.circle(x, y + 5, 2.2).fill(P.oxblood);
      framed(g, "left", 0.62, 0.18, 0.9, 0.46, shade(P.oxblood, 1.25), P.brass);
      return g;
    }

    case "wall_art_side": {
      wall(g);
      framed(g, "right", 0.14, 0.14, 0.5, 0.52, shade(P.forest, 1.35), P.brass);
      framed(g, "right", 0.6, 0.2, 0.88, 0.46, P.marble, P.woodDark);
      const [x, y] = facePoint("right", WALL_H, 0.74, 0.33);
      g.circle(x, y, 4).fill(shade(P.oxblood, 1.2));
      return g;
    }

    case "wall_board": {
      wall(g);
      // The community noticeboard, on the x=0 wall — so it faces right.
      framed(g, "right", 0.1, 0.1, 0.92, 0.6, 0xc9a477, P.woodDark);
      // Overlapping paper scraps, pinned at angles.
      const scraps: Array<[number, number, number, number, number]> = [
        [0.18, 0.2, 0.38, 0.36, P.cream],
        [0.42, 0.24, 0.62, 0.42, shade(P.cream, 0.92)],
        [0.66, 0.19, 0.85, 0.35, shade(P.brass, 1.15)],
        [0.24, 0.42, 0.46, 0.57, shade(P.cream, 0.96)],
        [0.56, 0.46, 0.82, 0.58, shade(P.glass, 1.05)],
      ];
      for (const [u0, v0, u1, v1, c] of scraps) {
        g.poly(faceRect("right", WALL_H, u0, v0, u1, v1)).fill(c);
      }
      return g;
    }

    case "wall_kitchen": {
      // The back of the live kitchen: white tile to shoulder height, then a
      // steel extractor hood over where the griddle stands.
      isoBox(g, 1, WALL_H, P.tile, P.wallCap);
      for (let i = 1; i < 6; i++) {
        const v = 0.3 + i * 0.11;
        g.poly(faceRect("left", WALL_H, 0, v, 1, v + 0.01)).fill({
          color: P.grout,
          alpha: 0.6,
        });
      }
      for (let i = 1; i < 6; i++) {
        const u = i / 6;
        g.poly(faceRect("left", WALL_H, u, 0.3, u + 0.008, 1)).fill({
          color: P.grout,
          alpha: 0.6,
        });
      }
      // The hood: a steel trapezoid on the face, with its lit underside.
      g.poly(faceRect("left", WALL_H, 0.08, 0.04, 0.92, 0.3)).fill(shade(P.steel, 0.9));
      g.poly(faceRect("left", WALL_H, 0.04, 0.26, 0.96, 0.32)).fill(shade(P.steel, 0.7));
      g.poly(faceRect("left", WALL_H, 0.12, 0.31, 0.88, 0.34)).fill({
        color: P.lamp,
        alpha: 0.55,
      });
      return g;
    }

    case "counter": {
      // Deep green panelling under a pale stone top, with a brass foot rail.
      isoBox(g, 1, COUNTER_H, P.forest);
      const front = (u0: number, v0: number, u1: number, v1: number, color: number) =>
        g.poly(faceRect("left", COUNTER_H, u0, v0, u1, v1)).fill(color);
      front(0, 0, 1, 1, shade(P.forest, 0.95));
      for (const u of [0, 0.5]) {
        front(u + 0.06, 0.22, u + 0.44, 0.78, shade(P.forest, 1.22));
        front(u + 0.09, 0.27, u + 0.41, 0.73, shade(P.forest, 1.02));
      }
      front(0, 0.86, 1, 0.91, P.brass);
      isoFlatAt(g, 1, P.counterTop, -COUNTER_H);
      front(0, 0, 1, 0.1, P.marbleEdge);
      return g;
    }

    case "flap":
      // Drawn by the room itself, at any openness (scene.ts, buildFlap).
      return g;

    case "live_counter": {
      // Steel-fronted base with a cream top, a griddle with food on it, a pan
      // and a low glass guard along the customer side.
      isoBox(g, 1, COUNTER_H, shade(P.steel, 0.82), P.cream);
      for (const u of [0.25, 0.5, 0.75]) {
        // Panel seams on the front face, so it reads as kitchen steel, not wood.
        g.poly(faceRect("left", COUNTER_H, u, 0.1, u + 0.02, 1)).fill({
          color: 0x000000,
          alpha: 0.12,
        });
      }
      isoFlatAt(g, 0.56, P.espresso, -COUNTER_H - 1);
      // What is cooking, and the pan at the back.
      const z = -COUNTER_H - 2;
      g.ellipse(-12, z + 1, 4.5, 2.3).fill(shade(P.brass, 0.95));
      g.ellipse(-2, z + 5, 4.5, 2.3).fill(shade(P.brass, 0.85));
      g.ellipse(8, z + 1, 4, 2).fill(shade(P.oxblood, 1.2));
      g.ellipse(1, z - 6, 6, 3).fill(shade(P.steel, 0.55));
      g.ellipse(1, z - 6.8, 5, 2.3).fill(shade(P.green, 1.1));
      g.rect(6, z - 7.5, 8, 1.4).fill(shade(P.espresso, 1.3));
      // The guard: glass on three thin posts, up to a cook's elbow and no higher.
      const [ax, ay] = pt(-0.46, 0.44, COUNTER_H);
      const [bx, by] = pt(0.46, 0.44, COUNTER_H);
      g.poly([ax, ay - 9, bx, by - 9, bx, by - 1, ax, ay - 1]).fill({
        color: P.glass,
        alpha: 0.35,
      });
      g.moveTo(ax, ay - 9)
        .lineTo(bx, by - 9)
        .stroke({ color: P.steel, width: 1.2 });
      for (const t of [0, 0.5, 1]) {
        g.rect(ax + (bx - ax) * t - 0.6, ay + (by - ay) * t - 9, 1.2, 9).fill(P.steel);
      }
      return g;
    }

    case "table": {
      // A round marble top on one dark stem, as high as a seated person's chest.
      g.ellipse(0, 2, 26, 13).fill({ color: 0x000000, alpha: 0.13 });
      g.ellipse(0, 1, 10, 5).fill(shade(P.espresso, 0.8));
      g.ellipse(0, -0.5, 8.5, 4).fill(P.espresso);
      g.rect(-1.8, -TABLE_H, 3.6, TABLE_H).fill(shade(P.espresso, 1.15));
      g.ellipse(0, -TABLE_H + 2, 29, 14.5).fill(P.marbleEdge);
      g.ellipse(0, -TABLE_H, 29, 14.5).fill(P.marble);
      g.ellipse(0, -TABLE_H, 26.8, 13).stroke({ color: P.brass, width: 1, alpha: 0.55 });
      // Two veins, so it reads as stone and not as a plate.
      g.moveTo(-19, -TABLE_H - 2).lineTo(-7, -TABLE_H + 1);
      g.lineTo(2, -TABLE_H - 4).lineTo(13, -TABLE_H - 1);
      g.stroke({ color: P.marbleEdge, width: 0.9, alpha: 0.7 });
      return g;
    }

    case "table_small": {
      // The same marble and brass, for two.
      g.ellipse(0, 1.5, 17, 8.5).fill({ color: 0x000000, alpha: 0.13 });
      g.ellipse(0, 0.5, 7, 3.5).fill(shade(P.espresso, 0.8));
      g.ellipse(0, -0.5, 6, 2.8).fill(P.espresso);
      g.rect(-1.4, -TABLE_H, 2.8, TABLE_H).fill(shade(P.espresso, 1.15));
      g.ellipse(0, -TABLE_H + 1.7, 19, 9.5).fill(P.marbleEdge);
      g.ellipse(0, -TABLE_H, 19, 9.5).fill(P.marble);
      g.ellipse(0, -TABLE_H, 17.2, 8.3).stroke({ color: P.brass, width: 0.9, alpha: 0.55 });
      return g;
    }

    case "chair":
      // Never drawn as itself: a chair is drawn turned toward its table, in two
      // halves with whoever is sitting on it between them (drawSeat, below).
      return g;

    case "shelf": {
      // The back bar, on the wall: a cupboard, and over it two shelves of bottles
      // and stacked cups.
      const part = (u0: number, v0: number, u1: number, v1: number, color: number) =>
        g.poly(faceRect("left", WALL_H, u0, v0, u1, v1)).fill(color);
      part(0.04, 0.04, 0.96, 0.62, shade(P.panel, 0.72));
      const bottles = [P.brass, P.glass, P.oxblood, P.cream, P.forest, P.brass, P.glass];
      for (const [row, foot] of [0.3, 0.58].entries()) {
        for (let b = 0; b < 7; b++) {
          const u = 0.1 + b * 0.118;
          const tall = row === 1 && b % 3 === 2 ? 0.09 : 0.15 + ((b + row) % 3) * 0.02;
          part(u, foot - tall, u + 0.075, foot, bottles[(b + row * 2) % bottles.length]);
          part(u, foot - tall * 0.5, u + 0.075, foot - tall * 0.3, P.marble);
        }
        part(0.02, foot, 0.98, foot + 0.035, shade(P.panel, 1.25));
      }
      return g;
    }

    case "plant": {
      standing(g, 0.72, 0);
      // A big leafy one in a pale pot, wide leaves on arching stems.
      g.ellipse(0, 1, 18, 8).fill({ color: 0x000000, alpha: 0.16 });
      g.poly([-14, -20, 14, -20, 10, 0, -10, 0]).fill(P.marbleEdge);
      g.poly([-14, -20, -4, -20, -4, 0, -10, 0]).fill(P.marble);
      g.ellipse(0, -20, 14, 5).fill(shade(P.woodDark, 0.7));
      const leaves: Array<[number, number, number, number, number]> = [
        [-20, -38, 13, 6, 0.7],
        [20, -36, 13, 6, -0.7],
        [-15, -54, 14, 6.5, 0.95],
        [16, -53, 14, 6.5, -0.95],
        [-5, -66, 13, 6, 1.35],
        [7, -44, 12, 6, -0.4],
        [-8, -42, 12, 6, 0.35],
      ];
      leaves.forEach(([x, y, long, wide, turn], i) => {
        g.moveTo(0, -20).lineTo(x * 0.7, y + 4);
        g.stroke({ color: shade(P.green, 0.6), width: 1.8 });
        // An ellipse turned by hand: Graphics has no rotated one.
        const ring: number[] = [];
        for (let k = 0; k < 14; k++) {
          const t = (k / 14) * Math.PI * 2;
          const px = Math.cos(t) * long * (Math.cos(t) > 0 ? 1.15 : 1);
          const py = Math.sin(t) * wide;
          ring.push(
            x + px * Math.cos(turn) - py * Math.sin(turn),
            y + px * Math.sin(turn) + py * Math.cos(turn),
          );
        }
        g.poly(ring).fill(shade(P.green, 0.78 + (i % 4) * 0.13));
      });
      return g;
    }

    case "door_mat":
      isoFlat(g, 0.8, P.espresso);
      isoFlat(g, 0.58, shade(P.espresso, 1.5));
      return g;

    // ── Overlays: drawn on a host cell without claiming it ──
    case "cake_display": {
      standing(g, ON_COUNTER, COUNTER_H, 40);
      // Sits on the counter top (drawn 40px up): a cake stand under a glass dome,
      // and a second, smaller plate of slices beside it.
      const top = -40;
      g.ellipse(-6, top - 3, 18, 7).fill(shade(P.steel, 1.05));
      g.rect(-8, top - 12, 4, 9).fill(P.steel);
      g.ellipse(-6, top - 13, 15, 6).fill(shade(P.steel, 1.1));
      g.ellipse(-6, top - 18, 12, 5).fill(shade(P.woodMid, 1.25));
      g.rect(-18, top - 24, 24, 6).fill(shade(P.woodMid, 1.25));
      g.ellipse(-6, top - 24, 12, 5).fill(P.cream);
      g.circle(-9, top - 26, 1.6).fill(P.oxblood);
      g.circle(-3, top - 25, 1.6).fill(P.oxblood);
      g.ellipse(-6, top - 24, 17, 22).fill({ color: P.glass, alpha: 0.22 });
      g.ellipse(-6, top - 24, 17, 22).stroke({ color: P.steel, width: 1.2, alpha: 0.6 });
      g.circle(-6, top - 47, 2.5).fill(P.steel);
      // A plate of slices.
      g.ellipse(18, top - 2, 11, 4.5).fill(P.cream);
      g.poly([12, top - 4, 22, top - 6, 18, top - 10]).fill(shade(P.brass, 1.1));
      g.poly([18, top - 2, 26, top - 4, 24, top - 9]).fill(shade(P.woodMid, 1.3));
      return g;
    }

    case "fridge": {
      // Against the wall, a head taller than whoever opens it.
      standing(g, 0.6, 0).translateTransform(-14, 7);
      // A tall glass-door drinks fridge standing against the back wall.
      isoBox(g, 0.7, 92, shade(P.steel, 0.75), shade(P.steel, 0.9));
      // The door: glass on the front-left face, lit from inside, bottles on shelves.
      g.poly([-42, -88, -4, -69, -4, -4, -42, -23]).fill({ color: P.glass, alpha: 0.75 });
      for (let s = 0; s < 4; s++) {
        const y = -78 + s * 18;
        for (let b = 0; b < 4; b++) {
          const x = -38 + b * 9;
          const by = y + b * 4.5;
          g.rect(x, by, 4.5, 12).fill([P.oxblood, P.green, P.brass, P.cream][(b + s) % 4]);
        }
        g.poly([-42, y + 13, -4, y + 32, -4, y + 33.5, -42, y + 14.5]).fill(shade(P.steel, 1.1));
      }
      g.rect(-8, -56, 2, 20).fill(P.steel);
      return g;
    }

    case "espresso_machine": {
      standing(g, 0.66, 0).translateTransform(-14, 7);
      isoBox(g, 0.62, 34, P.espresso, shade(P.steel, 0.92));
      // Brushed body, two group heads, a steam wand, cups warming on top.
      g.poly([-26, -36, 0, -23, 26, -36, 26, -58, 0, -71, -26, -58]).fill(shade(P.steel, 0.95));
      for (const x of [-11, 11]) {
        g.rect(x - 4, -40, 8, 9).fill(shade(P.espresso, 1.2));
        g.circle(x, -30, 3).fill(P.brass);
      }
      g.rect(24, -56, 2, 22).fill(P.steel);
      g.circle(25, -33, 2.5).fill(shade(P.steel, 0.8));
      for (let i = 0; i < 3; i++) g.ellipse(-16 + i * 15, -70, 5, 3).fill(P.cream);
      return g;
    }

    case "till": {
      standing(g, ON_COUNTER, COUNTER_H, 40);
      // On the counter top: the register with its customer-facing screen, the
      // cash drawer, and a card reader on a stand beside it.
      const top = -40;
      g.poly([-22, top - 2, -2, top + 8, 14, top, -6, top - 10]).fill(shade(P.espresso, 1.2));
      g.poly([-22, top - 2, -2, top + 8, -2, top + 2, -22, top - 8]).fill(shade(P.espresso, 0.9));
      g.poly([-16, top - 10, -4, top - 4, -4, top - 22, -16, top - 28]).fill(P.espresso);
      g.poly([-14.5, top - 12, -5.5, top - 7.5, -5.5, top - 20, -14.5, top - 24.5]).fill(
        shade(P.glass, 1.15),
      );
      // The card reader.
      g.rect(14, top - 14, 2, 10).fill(shade(P.espresso, 1.3));
      g.poly([10, top - 22, 20, top - 18, 20, top - 10, 10, top - 14]).fill(P.espresso);
      g.rect(12, top - 19, 6, 3).fill(shade(P.green, 1.3));
      return g;
    }

    case "pickup": {
      standing(g, ON_COUNTER, COUNTER_H, 40);
      // On the counter top: a brass service bell, and a tray with two cups
      // waiting to be collected.
      const top = -40;
      g.poly([-26, top - 2, -6, top + 8, 10, top, -10, top - 10]).fill(shade(P.woodDark, 1.2));
      for (const [x, y] of [
        [-12, top - 4],
        [-2, top + 1],
      ]) {
        g.rect(x - 4, y - 10, 8, 10).fill(P.cream);
        g.ellipse(x, y - 10, 4, 1.6).fill(shade(P.woodMid, 0.8));
        g.rect(x - 4, y - 6, 8, 2).fill(shade(P.oxblood, 1.1));
      }
      g.ellipse(18, top + 1, 8, 3).fill(shade(P.brass, 0.75));
      g.ellipse(18, top - 4, 7, 6).fill(P.brass);
      g.circle(18, top - 11, 1.8).fill(shade(P.brass, 1.2));
      return g;
    }

    case "laptop":
      standing(g, ON_TABLE, TABLE_H, 30);
      // Screen up, lid angled away from the player so the room can see the back
      // of it and not what is on it — what he is typing is not the player's.
      // On the table top (drawn 30px up), at the side he sits.
      block(g, [-0.24, -0.13], [0.0, 0.13], [30, 32], shade(P.steel, 0.92));
      block(g, [0.0, -0.13], [0.03, 0.13], [31, 46], shade(P.steel, 0.98));
      return g;

    case "flowers": {
      standing(g, ON_TABLE, TABLE_H, 30);
      // On the middle of a table (drawn 30px up): a small vase, three stems.
      g.poly([-3.5, -40, 3.5, -40, 2.5, -31, -2.5, -31]).fill(P.glass);
      g.ellipse(0, -31, 2.8, 1.3).fill(shade(P.glass, 0.8));
      const blooms: Array<[number, number, number]> = [
        [-5, -49, shade(P.oxblood, 1.35)],
        [5, -50, 0xf2c14e],
        [0, -55, 0xf6e3da],
      ];
      for (const [x, y, color] of blooms) {
        g.moveTo(0, -39)
          .lineTo(x, y)
          .stroke({ color: shade(P.green, 0.8), width: 1.2 });
        g.circle(x, y, 3.2).fill(color);
        g.circle(x, y, 1.1).fill(shade(P.brass, 1.1));
      }
      return g;
    }

    case "cups": {
      standing(g, ON_TABLE, TABLE_H, 30);
      // Two cups left on a table, a saucer under each, and the sugar.
      for (const [x, y] of [
        [-15, -31],
        [13, -26],
      ]) {
        g.ellipse(x, y, 7, 3.4).fill(shade(P.marbleEdge, 1.05));
        g.poly([x - 4, y - 7, x + 4, y - 7, x + 2.8, y, x - 2.8, y]).fill(P.oxblood);
        g.ellipse(x, y - 7, 4, 1.7).fill(shade(P.woodDark, 0.9));
      }
      g.rect(9, -43, 5, 7).fill({ color: P.glass, alpha: 0.9 });
      g.rect(8.5, -45, 6, 2.2).fill(P.steel);
      return g;
    }
  }
}

// ── Seats ─────────────────────────────────────────────────────────────────────

type Dir = "N" | "E" | "S" | "W";

/** Turn a point drawn for a seat facing south so that it faces `dir`. */
function turned(dir: Dir, x: number, y: number): [number, number] {
  switch (dir) {
    case "S":
      return [x, y];
    case "N":
      return [-x, -y];
    case "E":
      return [y, -x];
    case "W":
      return [-y, x];
  }
}

/** A box given for a seat facing south, turned with it. */
function part(
  g: Graphics,
  dir: Dir,
  [x0, y0, x1, y1]: [number, number, number, number],
  z: [number, number],
  color: number,
  top?: number,
): void {
  const a = turned(dir, x0, y0);
  const b = turned(dir, x1, y1);
  block(
    g,
    [Math.min(a[0], b[0]), Math.min(a[1], b[1])],
    [Math.max(a[0], b[0]), Math.max(a[1], b[1])],
    z,
    color,
    top,
  );
}

/**
 * One half of a seat facing `dir`. `behind` goes under whoever sits there and
 * `front` over them: the back of a chair turned away from the camera, and the
 * near arm of an armchair, are both between you and the person.
 */
function drawSeat(style: SeatStyle, dir: Dir, half: "behind" | "front"): Graphics {
  const g = pin(new Graphics());
  const backNear = dir === "N" || dir === "W";
  const front = half === "front";
  const top = SEAT_TOP[style];
  const h = SEAT_HALF[style];
  // Pulled in to its table, whoever is sitting there with it.
  const { x: inX, y: inY } = seatShift(style, dir);
  g.translateTransform(inX, inY);

  if (style === "armchair") {
    const cloth = shade(P.forest, 1.3);
    const arm = 0.065;
    if (!front) {
      g.ellipse(0, 2, 25, 12.5).fill({ color: 0x000000, alpha: 0.14 });
      part(g, dir, [-h, -h, h, h - 0.02], [1, top - 3], cloth);
      part(
        g,
        dir,
        [-h + arm, -h + 0.08, h - arm, h - 0.03],
        [top - 3, top],
        shade(cloth, 1.15),
        shade(cloth, 1.35),
      );
    }
    const back = () => part(g, dir, [-h, -h - 0.02, h, -h + 0.08], [1, backNear ? 17 : 23], cloth);
    // The arm nearer the camera is the one with the larger x or y once turned.
    const near = (side: number) => {
      const [ax, ay] = turned(dir, side, 0);
      return ax + ay > 0;
    };
    const drawArm = (side: number) =>
      part(
        g,
        dir,
        side > 0 ? [h - arm, -h, h, h - 0.02] : [-h, -h, -h + arm, h - 0.02],
        [1, 13],
        cloth,
      );
    if (front === backNear) back();
    for (const side of [-1, 1]) if (near(side) === front) drawArm(side);
    return g;
  }

  // The café chair: slim legs, a green cushion, and a back of two rails you can
  // see through.
  const wood = P.woodMid;
  const post = 0.028;
  if (!front) {
    g.ellipse(0, 1.5, 14, 7).fill({ color: 0x000000, alpha: 0.13 });
    for (const x of [-h, h - post])
      for (const y of [-h, h - post]) part(g, dir, [x, y, x + post, y + post], [0, top - 4], wood);
    part(g, dir, [-h, -h, h, h], [top - 4, top - 2], shade(wood, 1.2));
    part(
      g,
      dir,
      [-h + 0.02, -h + 0.03, h - 0.02, h - 0.015],
      [top - 2, top],
      P.forest,
      shade(P.forest, 1.45),
    );
  }
  if (front === backNear) {
    for (const x of [-h, h - post])
      part(g, dir, [x, -h, x + post, -h + post], [top - 2, top + 12], wood);
    part(g, dir, [-h, -h, h, -h + post], [top + 3, top + 5], wood);
    part(g, dir, [-h, -h, h, -h + post], [top + 9, top + 13], shade(wood, 1.15));
  }
  return g;
}

/** The two halves of a seat, for every style and way it can face. */
export type SeatTextures = Record<
  SeatStyle,
  Record<Dir, { behind: Texture; front: Texture | null }>
>;

function bakeSeats(renderer: Renderer, all: Texture[]): SeatTextures {
  const one = (style: SeatStyle, dir: Dir) => {
    const behind = bake(renderer, drawSeat(style, dir, "behind"));
    all.push(behind);
    // A café chair facing the camera has nothing in front of its sitter.
    const hasFront = style === "armchair" || dir === "N" || dir === "W";
    const front = hasFront ? bake(renderer, drawSeat(style, dir, "front")) : null;
    if (front) all.push(front);
    return { behind, front };
  };
  const style = (st: SeatStyle) =>
    ({ N: one(st, "N"), E: one(st, "E"), S: one(st, "S"), W: one(st, "W") }) as const;
  return { cafe: style("cafe"), armchair: style("armchair") };
}

// ── Baking ────────────────────────────────────────────────────────────────────

export interface CafeTextures {
  prop: Record<PropKind, Texture>;
  seat: SeatTextures;
  /** Every unique texture, for disposal on unmount. */
  all: Texture[];
}

const ALL_KINDS: PropKind[] = [
  "wall_plank",
  "wall_window",
  "wall_window_side",
  "wall_books",
  "wall_menu",
  "wall_menu_end",
  "wall_art",
  "wall_art_side",
  "wall_board",
  "wall_kitchen",
  "wall_sill",
  "wall_planter",
  "wall_planter_side",
  "wall_end",
  "wall_end_far",
  "counter",
  "flap",
  "live_counter",
  "table",
  "table_small",
  "chair",
  "shelf",
  "plant",
  "door_mat",
  "cake_display",
  "fridge",
  "espresso_machine",
  "till",
  "pickup",
  "laptop",
  "flowers",
  "cups",
];

function bake(renderer: Renderer, g: Graphics): Texture {
  const texture = renderer.generateTexture({ target: g, resolution: 2 });
  g.destroy();
  return texture;
}

export function bakeCafeTextures(renderer: Renderer): CafeTextures {
  const all: Texture[] = [];
  const prop = {} as Record<PropKind, Texture>;
  for (const kind of ALL_KINDS) {
    const sprite = PROP_SPRITE[kind];
    const fromPack = sprite ? cafeTex(sprite.key) : undefined;
    if (fromPack) {
      prop[kind] = fromPack;
      continue;
    }
    const t = bake(renderer, drawProp(kind));
    prop[kind] = t;
    all.push(t);
  }
  return { prop, seat: bakeSeats(renderer, all), all };
}
