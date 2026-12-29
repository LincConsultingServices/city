// Pure Pixi scene builders for the Café — no React, no store, no ticker. Given a
// baked texture set they return containers the canvas can drop into its layer
// graph. Placement follows the city's own conventions exactly (world/CityCanvas
// .tsx §makeProp): anchor (0.5, 1) at `mapToWorld(cell) + TILE_H/2`, depth via
// `zIndex = cell.x + cell.y` plus a per-class epsilon.
import { Container, Graphics, Polygon, Sprite, Text } from "pixi.js";
import { TILE_H, TILE_W, mapToWorld } from "@/lib/iso";
import { CAFE_PALETTE, shade, type CafeTextures } from "./props";
import { COUNTER_H } from "./proportions";
import { PROP_SPRITE } from "./assets";
import {
  FURNITURE,
  GATES,
  NEAR_EDGE,
  ROOM_H,
  ROOM_W,
  SIGNS,
  type Furniture,
  type Gate,
  type PropKind,
  type Sign,
} from "./room";

/** Depth offsets, so props sharing a cell stack in a sensible order. */
/**
 * What lies on the floor sorts below the whole room rather than with its own row:
 * sorted by row, a mat is drawn over anyone stepping onto it from behind.
 */
const Z_FLAT = -1000;
const Z_OVERLAY = 0.2; // the pastry case in front of its wall
/**
 * The near-edge sills sort *behind* everything on their own row. They are the
 * frontmost row in the room, so by depth alone they would clip the feet of
 * anyone standing along the front — and there is nothing between them and the
 * camera for them to occlude anyway.
 */
const Z_NEAR_EDGE = -0.5;
/** The near half of a seat: over whoever is sitting on it (Z_CAST), under you. */
const Z_SEAT_FRONT = 0.58;
export const Z_PLAYER = 0.6; // matches the city's own player offset
/**
 * The cast sort just behind the player, so when you walk onto the cell somebody
 * is standing on it is you in front — the room should never hide you from
 * yourself.
 */
export const Z_CAST = 0.55;

function place(sprite: Sprite, cx: number, cy: number): Sprite {
  const w = mapToWorld(cx, cy);
  sprite.anchor.set(0.5, 1);
  sprite.position.set(w.x, w.y + TILE_H / 2);
  return sprite;
}

/** Where the tile of the counter lane meets the oak of the seating, in cells. */
const FLOOR_SPLIT = 3.5;

/**
 * The whole floor as a single Graphics: tile along the counter, oak where people
 * sit, the rug, and the light lying on all three.
 *
 * One geometry and one draw call, under everything. The rug is in here rather
 * than among the furniture because it lies on the floor: when it was four props
 * that sorted with the people, it was drawn over whoever stepped onto it.
 */
export function buildFloor(): Graphics {
  const g = new Graphics();
  const P = CAFE_PALETTE;
  /** A quad in map space. */
  const quad = (x0: number, y0: number, x1: number, y1: number): number[] =>
    [mapToWorld(x0, y0), mapToWorld(x1, y0), mapToWorld(x1, y1), mapToWorld(x0, y1)].flatMap(
      (p) => [p.x, p.y],
    );
  const far = -0.5;
  const right = ROOM_W - 0.5;
  const near = ROOM_H - 0.5;

  // Tile, half a cell to a side: cream and sage, turn and turn about.
  g.poly(quad(far, far, right, FLOOR_SPLIT)).fill(P.tileLight);
  for (let i = 0; i < ROOM_W * 2; i++)
    for (let k = 0; k < (FLOOR_SPLIT - far) * 2; k++)
      if ((i + k) % 2 === 1)
        g.poly(quad(far + i / 2, far + k / 2, far + (i + 1) / 2, far + (k + 1) / 2)).fill(
          P.tileSage,
        );
  for (let i = 0; i <= ROOM_W * 2; i++) {
    const a = mapToWorld(far + i / 2, far);
    const b = mapToWorld(far + i / 2, FLOOR_SPLIT);
    g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ color: P.tileSeam, width: 1, alpha: 0.35 });
  }
  for (let k = 0; k <= (FLOOR_SPLIT - far) * 2; k++) {
    const a = mapToWorld(far, far + k / 2);
    const b = mapToWorld(right, far + k / 2);
    g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ color: P.tileSeam, width: 1, alpha: 0.35 });
  }

  // Oak boards, a third of a cell wide, their ends staggered row to row and no
  // two neighbours quite the same colour.
  const rows = (near - FLOOR_SPLIT) * 3;
  for (let row = 0; row < rows; row++) {
    const y0 = FLOOR_SPLIT + row / 3;
    const y1 = y0 + 1 / 3;
    for (let x0 = far - ((row * 1.3) % 2.6), n = 0; x0 < right; x0 += 2.6, n++) {
      const tone = 0.95 + ((row * 5 + n * 3) % 5) * 0.025;
      const from = Math.max(far, x0);
      g.poly(quad(from, y0, Math.min(right, x0 + 2.6), y1)).fill(shade(P.oak, tone));
      const a = mapToWorld(from, y0);
      const b = mapToWorld(from, y1);
      g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ color: P.oakSeam, width: 1, alpha: 0.5 });
    }
    const a = mapToWorld(far, y0);
    const b = mapToWorld(right, y0);
    g.moveTo(a.x, a.y).lineTo(b.x, b.y).stroke({ color: P.oakSeam, width: 1, alpha: 0.45 });
  }
  // The brass strip where the two floors meet.
  g.poly(quad(far, FLOOR_SPLIT - 0.035, right, FLOOR_SPLIT + 0.035)).fill(shade(P.brass, 0.9));

  // The runner, in from the door between the tables.
  g.poly(quad(3.58, 4.55, 4.42, 7.95)).fill(P.cream);
  g.poly(quad(3.62, 4.6, 4.38, 7.9)).fill(P.oxblood);
  g.poly(quad(3.7, 4.7, 4.3, 7.8)).stroke({ color: P.cream, width: 1.5, alpha: 0.85 });
  for (const y of [5.05, 5.65, 6.25, 6.85, 7.45]) {
    g.poly(quad(3.86, y - 0.14, 4.14, y + 0.14)).fill(P.forest);
    g.poly(quad(3.93, y - 0.07, 4.07, y + 0.07)).fill(P.cream);
  }

  // Sun from the two windows on the left, lying across the boards and the rug.
  // Two panes each, slanting away from the glass.
  const sun = (y: number, reach: number) => {
    for (const [from, to] of [
      [-0.34, -0.03],
      [0.03, 0.34],
    ]) {
      const pts = [
        mapToWorld(0.62, y + from),
        mapToWorld(0.62 + reach, y + from + 0.55),
        mapToWorld(0.62 + reach, y + to + 0.55),
        mapToWorld(0.62, y + to),
      ].flatMap((p) => [p.x, p.y]);
      g.poly(pts).fill({ color: P.sun, alpha: 0.42 });
    }
  };
  sun(6, 3);
  sun(7, 3);

  // The warmth of the room, pooled in the middle of the seating. In map space, so
  // it stays on the floor and never spills past the walls.
  for (let i = 6; i >= 1; i--) {
    const k = i / 6;
    g.poly(quad(6 - 5 * k, 6.4 - 2.6 * k, 6 + 5 * k, 6.4 + 2.6 * k)).fill({
      color: P.lamp,
      alpha: 0.035,
    });
  }

  // The shade at the foot of the two tall walls, so they stand on the floor.
  g.poly(quad(far, 0.5, right, 0.72)).fill({ color: 0x3a2618, alpha: 0.16 });
  g.poly(quad(0.5, far, 0.68, near)).fill({ color: 0x3a2618, alpha: 0.14 });

  return g;
}

export interface FurnitureLayer {
  /** Everything that y-sorts against the player. */
  root: Container;
  /** The counter flap: a hinged leaf over a half-door, drawn at any openness. */
  flap: FlapView;
  /**
   * The espresso machine, so the ambient layer can shake it when the grinder
   * runs. It is the hero prop and the one thing in the room loud enough to be
   * worth animating for a beat and a half (PRD §6).
   */
  machine: Sprite | null;
}

/**
 * Every prop in the room, plus the counter flap as a separately-addressable
 * hinged container. `root.sortableChildren` is on: Pixi re-sorts it each render,
 * which is what lets the player walk in front of and behind the furniture.
 */
/** Where a prop sorts among the people and the other props. */
export function depthOf(p: Furniture): number {
  const base = p.cell.x + p.cell.y;
  if (NEAR_EDGE.has(p.kind)) return base + Z_NEAR_EDGE;
  if (p.overlay) return base + Z_OVERLAY;
  return p.blocking ? base : Z_FLAT;
}

export function buildFurniture(tex: CafeTextures): FurnitureLayer {
  const root = new Container();
  root.sortableChildren = true;
  let machine: Sprite | null = null;

  for (const p of FURNITURE) {
    if (p.seat) {
      const { behind, front } = tex.seat[p.seat.style][p.seat.faces];
      const under = place(new Sprite(behind), p.cell.x, p.cell.y);
      under.zIndex = depthOf(p);
      root.addChild(under);
      if (front) {
        const over = place(new Sprite(front), p.cell.x, p.cell.y);
        over.zIndex = depthOf(p) + Z_SEAT_FRONT;
        root.addChild(over);
      }
      continue;
    }
    const sprite = place(new Sprite(tex.prop[p.kind]), p.cell.x, p.cell.y);
    if (p.kind === "espresso_machine") machine = sprite;
    fitSprite(sprite, p.kind);
    sprite.zIndex = depthOf(p);
    root.addChild(sprite);
  }

  const flap = buildFlap(GATES[0]);
  root.addChild(flap.view);

  for (const s of SIGNS) root.addChild(buildSign(s));

  return { root, flap, machine };
}

/**
 * How far above its counter cell a sign hangs. Somebody working behind the
 * counter one cell to the left stands directly above the counter on screen, with
 * their head ~106px up — so the board hangs above that, or it hides their face.
 */
const SIGN_LIFT = 132;

/**
 * A board hanging over the counter, naming what happens beneath it. The room's
 * stations are where a customer's visit goes — order, collect, the kitchen — and
 * a player new to the room should be able to read that off the counter rather
 * than work it out from where people stand.
 */
function buildSign(sign: Sign): Container {
  const holder = new Container();
  const w = mapToWorld(sign.cell.x, sign.cell.y);
  holder.position.set(w.x, w.y - SIGN_LIFT);
  // In front of the counter it hangs over, behind anyone standing in front of it.
  holder.zIndex = sign.cell.x + sign.cell.y + 0.3;

  const label = new Text({
    text: sign.text,
    style: {
      fill: CAFE_PALETTE.cream,
      fontFamily: "Outfit, sans-serif",
      fontSize: 12,
      fontWeight: "700",
      letterSpacing: 1.5,
    },
    resolution: Math.max(2, Math.ceil(window.devicePixelRatio || 1) * 2),
  });
  label.anchor.set(0.5, 0.5);

  const padX = 9;
  const padY = 4;
  const bw = label.width + padX * 2;
  const bh = label.height + padY * 2;
  const board = new Graphics();
  // A dark board with a brass edge.
  board.roundRect(-bw / 2, -bh / 2, bw, bh, 4).fill(CAFE_PALETTE.espresso);
  board.roundRect(-bw / 2, -bh / 2, bw, bh, 4).stroke({ color: CAFE_PALETTE.brass, width: 1.5 });
  holder.addChild(board, label);
  return holder;
}

/** The counter flap, as the room animates it. */
export interface FlapView {
  view: Container;
  /** What you click to lift or lower it. Its hit area is the closed counter's shape. */
  hit: Graphics;
  /** 0 is down and shut, 1 is up and open; anything between is mid-swing. */
  setOpen(t: number): void;
}

/** Counter height, matching the counter run either side (props.ts §counter). */
const FLAP_H = COUNTER_H;
/** How thick the lifting leaf is. */
const LEAF_T = 5;
/** Pixels of rise per map cell of leaf, so the leaf keeps its length as it lifts. */
const LEAF_RISE = 58;

/**
 * The counter flap, the way a real one works: the countertop over the gap is a
 * hinged leaf that folds back onto the counter beside it, and under it a
 * half-door swings in toward the staff side. Shut, the two read as one more
 * section of counter; open, there is a gap you can walk through.
 *
 * Drawn in map space and projected, rather than rotating a sprite, so the leaf
 * turns about its hinge in depth instead of the whole counter tipping over.
 * The hinge is the edge shared with the counter at x−1; the half-door hangs off
 * the customer-side corner of that same edge.
 */
function buildFlap(gate: Gate): FlapView {
  const view = new Container();
  const w = mapToWorld(gate.cell.x, gate.cell.y);
  view.position.set(w.x, w.y);
  view.zIndex = gate.cell.x + gate.cell.y;

  const hw = TILE_W / 2;
  const hh = TILE_H / 2;
  /** Map offset from the cell centre (mx, my) and height z → local pixels. */
  const at = (mx: number, my: number, z: number): [number, number] => [
    (mx - my) * hw,
    (mx + my) * hh - z,
  ];
  const flat = (pts: [number, number][]) => pts.flat();
  /** Twice the signed area: positive when the polygon winds clockwise on screen. */
  const winding = (pts: [number, number][]) => {
    let a = 0;
    for (let k = 0; k < pts.length; k++) {
      const [x1, y1] = pts[k];
      const [x2, y2] = pts[(k + 1) % pts.length];
      a += x1 * y2 - x2 * y1;
    }
    return a;
  };

  const P = CAFE_PALETTE;
  const g = new Graphics();
  // Clicks land on the shape of the closed counter, whatever the drawing is doing.
  g.hitArea = new Polygon(
    flat([
      at(-0.5, -0.5, FLAP_H),
      at(0.5, -0.5, FLAP_H),
      at(0.5, -0.5, 0),
      at(0.5, 0.5, 0),
      at(-0.5, 0.5, 0),
      at(-0.5, 0.5, FLAP_H),
    ]),
  );
  g.eventMode = "static";
  g.cursor = "pointer";
  view.addChild(g);

  // The closed top, for telling which way up the leaf is facing as it turns.
  const upright = winding([at(-0.5, -0.5, 0), at(0.5, -0.5, 0), at(0.5, 0.5, 0), at(-0.5, 0.5, 0)]);

  function setOpen(t: number): void {
    const open = Math.max(0, Math.min(1, t));
    g.clear();

    // The dark under the counter top, seen through the open side of the gap.
    // It fades as the leaf lifts and the light gets in.
    g.poly(
      flat([at(0.5, -0.5, FLAP_H), at(0.5, 0.5, FLAP_H), at(0.5, 0.5, 0), at(0.5, -0.5, 0)]),
    ).fill({ color: 0x000000, alpha: 0.32 * (1 - open) });

    // The half-door: hinged at the customer-side corner by the counter at x−1,
    // swinging in toward the staff side.
    const phi = open * (Math.PI / 2) * 0.96;
    const fx = -0.5 + Math.cos(phi);
    const fy = 0.5 - Math.sin(phi);
    const door = (u: number, v: number): [number, number] =>
      at(-0.5 + (fx + 0.5) * u, 0.5 + (fy - 0.5) * u, 2 + (FLAP_H - 6) * v);
    // Its customer-side face is lit; turned edge-on and past, it falls into shade.
    const doorShade = 0.95 - 0.33 * open;
    g.poly(flat([door(0, 0), door(1, 0), door(1, 1), door(0, 1)])).fill(shade(P.forest, doorShade));
    // A brass-edged panel inset, and a kick plate along the bottom.
    g.poly(flat([door(0.14, 0.22), door(0.86, 0.22), door(0.86, 0.86), door(0.14, 0.86)])).stroke({
      color: P.brass,
      width: 1.5,
      alpha: 0.75,
    });
    g.poly(flat([door(0, 0), door(1, 0), door(1, 0.1), door(0, 0.1)])).fill({
      color: P.brass,
      alpha: 0.35,
    });

    // The leaf: the countertop over the gap, turning about the hinge edge and
    // folding right back to rest upside down on the counter beside it.
    const theta = open * Math.PI * 0.985;
    const c = Math.cos(theta);
    const sn = Math.sin(theta);
    /** A point on the leaf: `d` along it from the hinge, `my` across, `under` into it. */
    const leaf = (d: number, my: number, under = 0): [number, number] =>
      at(
        -0.5 + d * c + under * sn * (LEAF_T / LEAF_RISE),
        my,
        FLAP_H + d * sn * LEAF_RISE + ((1 - c) / 2) * LEAF_T - under * c * LEAF_T,
      );
    const top: [number, number][] = [leaf(0, -0.5), leaf(1, -0.5), leaf(1, 0.5), leaf(0, 0.5)];
    const under: [number, number][] = [
      leaf(0, -0.5, 1),
      leaf(1, -0.5, 1),
      leaf(1, 0.5, 1),
      leaf(0, 0.5, 1),
    ];
    // Edges first — the customer-side edge and the free end — then the face.
    g.poly(flat([top[3], top[2], under[2], under[3]])).fill(shade(P.forest, 0.78));
    g.poly(flat([top[1], top[2], under[2], under[1]])).fill(shade(P.forest, 0.6));
    const faceUp = Math.sign(winding(top)) === Math.sign(upright) && open < 0.5;
    if (faceUp) {
      g.poly(flat(top)).fill(shade(P.counterTop, 0.98 - 0.17 * open));
      // The brass strip along the free edge — the one detail that says "flap".
      g.poly(flat([leaf(0.92, -0.5), leaf(1, -0.5), leaf(1, 0.5), leaf(0.92, 0.5)])).fill({
        color: P.brass,
        alpha: 0.8,
      });
    } else {
      // The underside: bare wood and the hinge plates.
      g.poly(flat(under)).fill(shade(P.counterTop, 0.7));
      for (const y0 of [-0.36, 0.2]) {
        g.poly(
          flat([
            leaf(0, y0, 1),
            leaf(0.12, y0, 1),
            leaf(0.12, y0 + 0.16, 1),
            leaf(0, y0 + 0.16, 1),
          ]),
        ).fill({ color: P.steel, alpha: 0.9 });
      }
    }
  }

  setOpen(0);
  return { view, hit: g, setOpen };
}

/**
 * Procedural bakes already come out tile-sized; a real sprite arrives at its own
 * native resolution, so it has to be scaled to the width the layout expects.
 */
function fitSprite(sprite: Sprite, kind: PropKind): void {
  const spec = PROP_SPRITE[kind];
  if (!spec || !sprite.texture.width) return;
  sprite.scale.set(spec.width / sprite.texture.width);
}
