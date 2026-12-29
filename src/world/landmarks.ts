// The buildings on the street that are drawn rather than picked from the pack.
//
// The tile pack has shops and towers but nothing that says "café" or "bank", so
// the two places the player goes back to were a stranger's shop and an office
// block with no door on the side you walk up to. These are vector art like Ray's
// truck (truckView.ts), on the same isometric axes, and each one is the outside
// of the room behind it: the café in brick and its own green, with a cup on the
// roof; the bank in pale stone and Meridian blue, with steps, columns and a
// clock.
//
// Everything stays inside the building's own footprint, which nobody can walk
// on, and the door is always in the side the entrance marker is on.
import { Container, Graphics, Matrix, Sprite, Text } from "pixi.js";
import { TILE_H, TILE_W } from "@/lib/iso";
import { tex } from "./assets";

export interface Landmark {
  /** Drawn from the footprint's front (screen-bottom) corner. */
  view: Container;
  /** Inside the view, behind whatever stands in front of the windows. What shows once the street is dark; the ticker sets its alpha. */
  lights: Container;
  /** Where steam comes off it, from the same corner. */
  steam?: { x: number; y: number };
}

type P = readonly [number, number, number];

/** A pen for a footprint `w` by `h` cells: cells along, cells deep, pixels up. */
export function pen(w: number, h: number) {
  const at = (u: number, v: number, z: number) => ({
    x: ((u - w - (v - h)) * TILE_W) / 2,
    y: ((u - w + (v - h)) * TILE_H) / 2 - z,
  });
  const flat = (...pts: P[]) =>
    pts.flatMap(([u, v, z]) => {
      const p = at(u, v, z);
      return [p.x, p.y];
    });
  /** A rectangle facing the entrance: the lighter side, down and to the left. */
  const front = (u0: number, u1: number, z0: number, z1: number, v: number) =>
    flat([u0, v, z1], [u1, v, z1], [u1, v, z0], [u0, v, z0]);
  /** A rectangle on the end: the shaded side, down and to the right. */
  const end = (v0: number, v1: number, z0: number, z1: number, u: number) =>
    flat([u, v0, z1], [u, v1, z1], [u, v1, z0], [u, v0, z0]);
  const top = (u0: number, u1: number, v0: number, v1: number, z: number) =>
    flat([u0, v0, z], [u1, v0, z], [u1, v1, z], [u0, v1, z]);
  const box = (
    g: Graphics,
    [u0, u1]: readonly [number, number],
    [v0, v1]: readonly [number, number],
    [z0, z1]: readonly [number, number],
    c: { top: number; front: number; end: number },
  ) => {
    g.poly(front(u0, u1, z0, z1, v1)).fill(c.front);
    g.poly(end(v0, v1, z0, z1, u1)).fill(c.end);
    g.poly(top(u0, u1, v0, v1, z1)).fill(c.top);
  };
  return { at, flat, front, end, top, box };
}

type Pen = ReturnType<typeof pen>;

/** The lit windows again, added on top, so they glow rather than just change colour. */
function shine(windows: Graphics): Graphics {
  const g = new Graphics(windows.context);
  g.blendMode = "add";
  g.tint = 0xffa070;
  return g;
}

/** A soft pool of light, on the ground or round a lamp. */
function pool(at: { x: number; y: number }, w: number, h: number, alpha: number): Sprite {
  const s = new Sprite(tex("fx_soft"));
  s.anchor.set(0.5);
  s.width = w;
  s.height = h;
  s.tint = 0xffb04a;
  s.blendMode = "add";
  s.alpha = alpha;
  s.position.set(at.x, at.y);
  return s;
}

/** Lettering that lies along the front of a building. */
function lettering(
  words: string,
  p: { x: number; y: number },
  style: { size: number; fill: number; family: string; spacing: number },
): Container {
  const text = new Text({
    text: words,
    style: {
      fill: style.fill,
      fontFamily: style.family,
      fontSize: style.size,
      fontWeight: "800",
      letterSpacing: style.spacing,
    },
    resolution: Math.max(2, Math.ceil(window.devicePixelRatio || 1) * 2),
  });
  text.anchor.set(0.5);
  const lying = new Container();
  lying.addChild(text);
  lying.setFromMatrix(new Matrix(0.894, 0.447, 0, 1, p.x, p.y));
  return lying;
}

/** An arch in the front or the end of a building, as points for `poly`. */
function arch(k: Pen, face: "front" | "end", from: number, to: number, z: P, on: number): number[] {
  const [low, spring, crown] = z;
  const pts: P[] = [];
  const put = (s: number, h: number) => pts.push(face === "front" ? [s, on, h] : [on, s, h]);
  put(from, low);
  for (let i = 0; i <= 10; i++) {
    const t = Math.PI * (1 - i / 10);
    put((from + to) / 2 + (Math.cos(t) * (to - from)) / 2, spring + Math.sin(t) * (crown - spring));
  }
  put(to, low);
  return k.flat(...pts);
}

const GLASS = 0x9fd0dc;
const GLASS_SHADE = 0x7fb2c0;
const LAMP = 0xffd98a;
/** A lit window after dark. Deep amber, because the night tint takes the warmth out. */
const LIT = 0xff7e1c;

// ── The café ────────────────────────────────────────────────────────────────

const CAFE_CELLS = [2, 2] as const;
const CAFE = {
  brick: 0xc27a55,
  brickShade: 0x9c5c3e,
  brickLine: 0x7f4830,
  green: 0x2f7356,
  greenShade: 0x235843,
  greenLight: 0x4c9473,
  cream: 0xfaf0da,
  creamShade: 0xdccdae,
  roof: 0xcdbd9e,
  roofShade: 0xb3a282,
  wood: 0xc08a56,
  woodShade: 0x96683c,
  gold: 0xe9bd62,
  coffee: 0x5d3821,
  leaf: 0x5b9a4e,
  leafShade: 0x44793b,
  bloom: 0xe8705f,
  dark: 0x2b1f18,
};

/** Courses of brick, enough to read as brick and no more. */
function bricks(g: Graphics, k: Pen, face: "front" | "end", span: P, on: number, high: number) {
  const [from, to, low] = span;
  const quad = face === "front" ? k.front : k.end;
  for (let row = 0, z = low + 7; z < high - 3; row++, z += 9) {
    g.poly(quad(from, to, z, z + 1, on)).fill({ color: CAFE.brickLine, alpha: 0.22 });
    for (let s = from + (row % 2 ? 0.1 : 0.2); s < to - 0.03; s += 0.2) {
      g.poly(quad(s, s + 0.012, z + 1, z + 9, on)).fill({ color: CAFE.brickLine, alpha: 0.2 });
    }
  }
}

/** The big cup on the roof, standing on a little plinth. */
function drawCup(g: Graphics, x: number, y: number) {
  g.ellipse(x, y, 45, 17).fill(CAFE.creamShade);
  g.ellipse(x, y - 3, 45, 17).fill(CAFE.cream);
  g.ellipse(x, y - 3, 27, 9).fill({ color: CAFE.creamShade, alpha: 0.9 });
  g.ellipse(x + 34, y - 30, 14, 13).stroke({ color: CAFE.creamShade, width: 7 });
  // The cup itself, turned a little towards the light.
  const body = (from: number, to: number) => [
    x + from * 34,
    y - 48,
    x + from * 31,
    y - 24,
    x + from * 18,
    y - 5,
    x + to * 18,
    y - 5,
    x + to * 31,
    y - 24,
    x + to * 34,
    y - 48,
  ];
  g.poly(body(-1, 1)).fill(CAFE.cream);
  g.ellipse(x, y - 5, 18, 6).fill(CAFE.cream);
  g.poly(body(0.5, 1)).fill({ color: CAFE.creamShade, alpha: 0.5 });
  // Its green band.
  g.poly([x - 32.6, y - 37, x + 32.6, y - 37, x + 31, y - 25, x - 31, y - 25]).fill(CAFE.green);
  g.ellipse(x, y - 25, 31, 8).fill(CAFE.green);
  g.ellipse(x, y - 37, 32.6, 8).fill(CAFE.cream);
  g.ellipse(x, y - 48, 34, 12.5).fill(0xffffff);
  g.ellipse(x, y - 47, 29.5, 9.6).fill(CAFE.coffee);
  g.ellipse(x - 5, y - 47.5, 14, 4).fill({ color: 0xc99663, alpha: 0.85 });
}

/** A round table for two under a parasol, on the café's own terrace. */
function drawTerrace(g: Graphics, k: Pen, u: number, v: number) {
  const p = k.at(u, v, 7);
  for (const side of [-1, 1]) {
    const x = p.x + side * 24;
    const y = p.y + side * 3;
    g.rect(x - 6, y - 10, 2, 11).fill(CAFE.woodShade);
    g.rect(x + 4, y - 10, 2, 11).fill(CAFE.woodShade);
    g.roundRect(x + (side < 0 ? -8 : 5), y - 25, 3, 17, 1).fill(CAFE.woodShade);
    g.ellipse(x, y - 11, 8, 4).fill(CAFE.greenLight);
  }
  g.ellipse(p.x, p.y, 10, 4).fill({ color: 0x000000, alpha: 0.25 });
  g.rect(p.x - 1.5, p.y - 60, 3, 60).fill(CAFE.woodShade);
  g.ellipse(p.x, p.y - 17, 17, 7.5).fill(CAFE.creamShade);
  g.ellipse(p.x, p.y - 19, 17, 7.5).fill(0xffffff);
  g.ellipse(p.x - 6, p.y - 20, 4, 2).fill(CAFE.coffee);
  g.ellipse(p.x + 7, p.y - 18, 4, 2).fill(CAFE.coffee);
  // The parasol, in the awning's stripes.
  const n = 8;
  const rim = (i: number) => {
    const t = (i / n) * Math.PI;
    return [p.x - Math.cos(t) * 27, p.y - 47 + Math.sin(t) * 9] as const;
  };
  g.ellipse(p.x, p.y - 47, 27, 9).fill(CAFE.creamShade);
  for (let i = 0; i < n; i++) {
    g.poly([p.x, p.y - 64, ...rim(i), ...rim(i + 1)]).fill(i % 2 ? CAFE.cream : CAFE.green);
  }
  g.circle(p.x, p.y - 65, 2.2).fill(CAFE.gold);
}

/** A row of plants in a green box. */
function flowers(g: Graphics, points: Array<{ x: number; y: number }>) {
  points.forEach((p, i) => {
    g.circle(p.x, p.y - 3, 5).fill(i % 2 ? CAFE.leaf : CAFE.leafShade);
    if (i % 2 === 0) g.circle(p.x + 1, p.y - 6, 2.4).fill(CAFE.bloom);
  });
}

function drawCafe(): Landmark {
  const k = pen(...CAFE_CELLS);
  const g = new Graphics();
  const [L, R, BACK, F] = [0.08, 1.92, 0.08, 1.46];
  const [BASE, FASCIA, EAVE, TOP] = [7, 94, 116, 125];

  // The ground it stands on: a boarded terrace along the front.
  g.poly(k.top(0.02, 2, 0.04, 2, 0)).fill({ color: 0x000000, alpha: 0.2 });
  k.box(g, [0.04, 1.96], [0.04, 1.95], [0, BASE], {
    top: CAFE.wood,
    front: CAFE.woodShade,
    end: 0x7d5430,
  });
  for (let v = F + 0.08; v < 1.94; v += 0.1) {
    g.poly(k.top(0.04, 1.96, v, v + 0.012, BASE)).fill({ color: 0x7d5430, alpha: 0.45 });
  }

  // The two walls you see.
  g.poly(k.front(L, R, BASE, EAVE, F)).fill(CAFE.brick);
  g.poly(k.end(BACK, F, BASE, EAVE, R)).fill(CAFE.brickShade);
  bricks(g, k, "front", [L, R, BASE], F, FASCIA);
  bricks(g, k, "end", [BACK, F, BASE], R, FASCIA);

  // The shopfront: green woodwork, one wide window and the door.
  g.poly(k.front(0.16, 1.2, BASE, FASCIA, F)).fill(CAFE.green);
  g.poly(k.front(0.22, 1.14, 13, 25, F)).fill(CAFE.greenLight);
  g.poly(k.front(0.22, 1.14, 30, 90, F)).fill(0xffe2a6);
  // What you can see through it: the counter, the machine and somebody's lamp.
  g.poly(k.front(0.22, 1.14, 30, 43, F)).fill(CAFE.woodShade);
  g.poly(k.front(0.22, 1.14, 43, 46, F)).fill(CAFE.cream);
  g.poly(k.front(0.4, 0.62, 46, 62, F)).fill(0x8b939b);
  g.poly(k.front(0.44, 0.58, 50, 55, F)).fill(CAFE.dark);
  g.poly(k.front(0.8, 1.05, 60, 62, F)).fill(CAFE.wood);
  [0.82, 0.9, 0.98].forEach((u, i) =>
    g.poly(k.front(u, u + 0.05, 62, 69, F)).fill([CAFE.green, CAFE.bloom, CAFE.cream][i]),
  );
  g.poly(k.flat([0.3, F, 90], [0.44, F, 90], [0.32, F, 30], [0.22, F, 30])).fill({
    color: 0xffffff,
    alpha: 0.22,
  });
  for (const u of [0.52, 0.83]) g.poly(k.front(u, u + 0.025, 28, 90, F)).fill(CAFE.green);
  g.poly(k.front(0.14, 1.22, 25, 30, F)).fill(CAFE.cream);

  g.poly(k.front(1.29, 1.71, BASE, FASCIA, F)).fill(CAFE.cream);
  g.poly(k.front(1.33, 1.67, BASE, 78, F)).fill(CAFE.green);
  g.poly(k.front(1.38, 1.62, 26, 72, F)).fill(0xffe2a6);
  g.poly(k.front(1.38, 1.62, 11, 22, F)).fill(CAFE.greenLight);
  g.poly(k.front(1.35, 1.375, 34, 46, F)).fill(CAFE.gold);
  g.poly(k.front(1.44, 1.56, 50, 60, F)).fill(CAFE.cream);
  // A mat, and a lamp on the wall beside the door.
  g.poly(k.top(1.32, 1.68, 1.56, 1.78, BASE)).fill(CAFE.greenShade);
  g.poly(k.top(1.35, 1.65, 1.59, 1.75, BASE)).fill(CAFE.greenLight);
  const lamp = k.at(1.81, F + 0.03, 62);
  g.rect(lamp.x - 1, lamp.y - 12, 2, 8).fill(CAFE.dark);
  g.roundRect(lamp.x - 4, lamp.y - 6, 8, 12, 2)
    .fill(LAMP)
    .stroke({ color: CAFE.dark, width: 1.4 });

  // The end wall: two windows with flower boxes.
  for (const v of [0.22, 0.86]) {
    g.poly(k.end(v, v + 0.46, 36, 88, R)).fill(CAFE.cream);
    g.poly(k.end(v + 0.03, v + 0.43, 40, 85, R)).fill(GLASS_SHADE);
    g.poly(k.end(v + 0.03, v + 0.43, 40, 52, R)).fill({ color: 0xffd58c, alpha: 0.55 });
    g.poly(k.flat([R, v + 0.3, 85], [R, v + 0.4, 85], [R, v + 0.24, 40], [R, v + 0.14, 40])).fill({
      color: 0xffffff,
      alpha: 0.2,
    });
    g.poly(k.end(v + 0.215, v + 0.245, 40, 85, R)).fill(CAFE.cream);
    g.poly(k.end(v + 0.03, v + 0.43, 64, 67, R)).fill(CAFE.cream);
    g.poly(k.end(v - 0.02, v + 0.48, 27, 37, R + 0.03)).fill(CAFE.greenShade);
    flowers(
      g,
      [0.03, 0.11, 0.19, 0.27, 0.35, 0.43].map((d) => k.at(R + 0.03, v + d, 37)),
    );
  }

  // The fascia right round, then the parapet and the flat roof.
  g.poly(k.front(L - 0.02, R + 0.02, FASCIA, EAVE, F + 0.02)).fill(CAFE.green);
  g.poly(k.end(BACK, F + 0.02, FASCIA, EAVE, R + 0.02)).fill(CAFE.greenShade);
  g.poly(k.front(L - 0.02, R + 0.02, FASCIA, FASCIA + 2, F + 0.02)).fill(CAFE.gold);
  g.poly(k.end(BACK, F + 0.02, FASCIA, FASCIA + 2, R + 0.02)).fill(0xb98f43);
  k.box(g, [L - 0.05, R + 0.05], [BACK - 0.03, F + 0.05], [EAVE, TOP], {
    top: CAFE.cream,
    front: CAFE.cream,
    end: CAFE.creamShade,
  });
  g.poly(k.top(L + 0.07, R - 0.07, BACK + 0.09, F - 0.07, TOP)).fill(CAFE.roofShade);
  g.poly(k.top(L + 0.07, R - 0.07, BACK + 0.19, F - 0.07, TOP - 5)).fill(CAFE.roof);

  // The cup, on its plinth in the middle of the roof.
  k.box(g, [0.68, 1.32], [0.45, 1.09], [TOP - 5, TOP + 7], {
    top: CAFE.wood,
    front: CAFE.woodShade,
    end: 0x7d5430,
  });
  const cup = k.at(1, 0.77, TOP + 7);
  drawCup(g, cup.x, cup.y);

  // Everything in front of the windows, so their light falls behind it.
  const near = new Graphics();
  // The awning over the window and the door.
  const n = 14;
  const wide = (1.76 - 0.12) / n;
  const out = F + 0.27;
  near.poly(k.front(0.12, 1.76, 58, 72, F)).fill({ color: 0x000000, alpha: 0.16 });
  for (let i = 0; i < n; i++) {
    const u = 0.12 + i * wide;
    const plain = i % 2 === 1;
    near
      .poly(k.flat([u, F, 93], [u + wide, F, 93], [u + wide, out, 80], [u, out, 80]))
      .fill(plain ? CAFE.cream : CAFE.greenLight);
    near
      .poly(
        k.flat(
          [u, out, 80],
          [u + wide, out, 80],
          [u + wide, out, 74],
          [u + wide / 2, out, 70],
          [u, out, 74],
        ),
      )
      .fill(plain ? CAFE.creamShade : CAFE.green);
  }
  near
    .poly(k.flat([1.76, F, 93], [1.76, out, 80], [1.76, out, 74], [1.76, F, 74]))
    .fill(CAFE.greenShade);

  // The terrace, and a planter at the corner.
  drawTerrace(near, k, 0.36, 1.74);
  k.box(near, [1.72, 1.92], [1.66, 1.9], [BASE, 21], {
    top: CAFE.leafShade,
    front: CAFE.green,
    end: CAFE.greenShade,
  });
  flowers(
    near,
    [
      [1.76, 1.7],
      [1.87, 1.7],
      [1.75, 1.8],
      [1.83, 1.78],
      [1.8, 1.87],
      [1.89, 1.85],
    ].map(([u, v]) => k.at(u, v, 22)),
  );

  const glow = new Graphics();
  glow.poly(k.front(0.22, 1.14, 30, 90, F)).fill({ color: LIT, alpha: 1 });
  glow.poly(k.front(1.38, 1.62, 26, 72, F)).fill({ color: LIT, alpha: 1 });
  for (const v of [0.25, 0.89]) {
    for (const [a, b] of [
      [v, v + 0.185],
      [v + 0.215, v + 0.4],
    ]) {
      glow.poly(k.end(a, b, 40, 64, R)).fill({ color: LIT, alpha: 1 });
      glow.poly(k.end(a, b, 67, 85, R)).fill({ color: LIT, alpha: 1 });
    }
  }
  const lights = new Container();
  lights.addChild(
    glow,
    shine(glow),
    pool(k.at(0.95, 1.95, 0), 330, 150, 0.6),
    pool(lamp, 70, 70, 0.6),
  );

  const view = new Container();
  view.addChild(
    g,
    lights,
    near,
    lettering("CAFÉ", k.at(1, F + 0.02, (FASCIA + EAVE) / 2), {
      size: 17,
      fill: CAFE.cream,
      family: "Outfit, sans-serif",
      spacing: 7,
    }),
  );
  return { view, lights, steam: { x: cup.x, y: cup.y - 56 } };
}

// ── The bank ────────────────────────────────────────────────────────────────

const BANK_CELLS = [3, 2] as const;
const BANK = {
  stone: 0xf4efe4,
  stoneMid: 0xdcd5c6,
  stoneShade: 0xbfb8a9,
  stoneDeep: 0x9d9789,
  blue: 0x1666c5,
  blueDeep: 0x0f4c98,
  blueLight: 0x3d86d8,
  slate: 0x5b7391,
  slateShade: 0x475c77,
  gold: 0xe2b95a,
  goldShade: 0xb98f43,
  door: 0x6e4527,
  doorLight: 0x8f5e38,
  ink: 0x22303f,
};

/** One column, from the top step to the beam. */
function column(g: Graphics, k: Pen, u: number, v: number, low: number, high: number) {
  const foot = k.at(u, v, low);
  const head = k.at(u, v, high);
  const r = 10.5;
  k.box(g, [u - 0.13, u + 0.13], [v - 0.13, v + 0.13], [low, low + 5], {
    top: BANK.stone,
    front: BANK.stoneMid,
    end: BANK.stoneShade,
  });
  g.ellipse(foot.x, foot.y - 5, r + 3, r / 2 + 1.5).fill(BANK.stoneMid);
  g.ellipse(foot.x, foot.y - 7, r + 2, r / 2 + 1).fill(BANK.stone);
  g.ellipse(foot.x, foot.y - 8, r, r / 2).fill(BANK.stoneMid);
  g.rect(foot.x - r, head.y + 6, r * 2, foot.y - head.y - 14).fill(BANK.stone);
  // Fluting, and the side away from the light.
  g.rect(foot.x + r * 0.35, head.y + 6, r * 0.65, foot.y - head.y - 13).fill(BANK.stoneShade);
  for (const d of [-0.55, -0.12]) {
    g.rect(foot.x + r * d, head.y + 8, 1.4, foot.y - head.y - 15).fill(BANK.stoneMid);
  }
  k.box(g, [u - 0.11, u + 0.11], [v - 0.11, v + 0.11], [high - 7, high], {
    top: BANK.stone,
    front: BANK.stone,
    end: BANK.stoneShade,
  });
}

function drawBank(): Landmark {
  const k = pen(...BANK_CELLS);
  const g = new Graphics();
  const [L, R, BACK, F] = [0.1, 2.9, 0.08, 1.5];
  const PORCH = 1.74;
  const [BASE, BEAM, CORNICE, EAVE] = [18, 128, 150, 157];
  const RIDGE = EAVE + 48;
  const MID = 1.5;

  g.poly(k.top(0, 3, 0.03, 2, 0)).fill({ color: 0x000000, alpha: 0.2 });
  // The base, with three steps up the front of it.
  const steps: Array<[number, number]> = [
    [1.98, 6],
    [1.92, 12],
    [1.86, BASE],
  ];
  steps.forEach(([v, z], i) =>
    k.box(g, [0.04 + i * 0.02, 2.96 - i * 0.02], [0.04, v], [i * 6, z], {
      top: i === 2 ? 0xe9e2d3 : BANK.stone,
      front: BANK.stoneMid,
      end: BANK.stoneDeep,
    }),
  );
  // A blue runner from the pavement to the door.
  g.poly(k.top(1.27, 1.73, F, 1.86, BASE)).fill(BANK.blue);
  steps.forEach(([v, z], i) => {
    const next = steps[i + 1]?.[0];
    if (next) g.poly(k.top(1.27, 1.73, next, v, z)).fill(BANK.blueLight);
    g.poly(k.front(1.27, 1.73, z - 6, z, v)).fill(BANK.blueDeep);
  });

  // The hall itself.
  g.poly(k.front(L, R, BASE, BEAM, F)).fill(BANK.stoneMid);
  g.poly(k.end(BACK, F, BASE, BEAM, R)).fill(BANK.stoneShade);
  g.poly(k.front(L, R, BASE, BASE + 14, F)).fill(BANK.stoneShade);
  g.poly(k.end(BACK, F, BASE, BASE + 14, R)).fill(BANK.stoneDeep);

  // The way in: tall double doors under a fanlight.
  g.poly(arch(k, "front", 1.18, 1.82, [BASE, 88, 118], F)).fill(BANK.stone);
  g.poly(arch(k, "front", 1.24, 1.76, [BASE, 86, 111], F)).fill(BANK.ink);
  g.poly(arch(k, "front", 1.27, 1.73, [84, 86, 107], F)).fill(0xffe2a6);
  for (const u of [1.36, 1.5, 1.64]) {
    g.poly(k.flat([1.49, F, 84], [1.51, F, 84], [u + 0.012, F, 106], [u - 0.012, F, 106])).fill(
      BANK.goldShade,
    );
  }
  for (const [a, b] of [
    [1.27, 1.49],
    [1.51, 1.73],
  ]) {
    g.poly(k.front(a, b, BASE, 81, F)).fill(BANK.door);
    g.poly(k.front(a + 0.04, b - 0.04, 24, 42, F)).fill(BANK.doorLight);
    g.poly(k.front(a + 0.04, b - 0.04, 48, 76, F)).fill(GLASS);
    g.poly(k.front(a + 0.04, b - 0.04, 60, 62, F)).fill(BANK.door);
  }
  g.poly(k.front(1.455, 1.475, 42, 58, F)).fill(BANK.gold);
  g.poly(k.front(1.525, 1.545, 42, 58, F)).fill(BANK.gold);

  // Tall windows in the outer bays.
  for (const u of [0.24, 2.09]) {
    g.poly(arch(k, "front", u, u + 0.34, [42, 92, 108], F)).fill(BANK.stone);
    g.poly(arch(k, "front", u + 0.05, u + 0.29, [46, 90, 103], F)).fill(GLASS);
    g.poly(k.front(u + 0.16, u + 0.18, 46, 102, F)).fill(BANK.stone);
    g.poly(k.front(u + 0.05, u + 0.29, 70, 72.5, F)).fill(BANK.stone);
  }

  // The end wall: flat pilasters with a tall window in each bay.
  for (const v of [0.08, 0.53, 0.97, 1.4]) {
    g.poly(k.end(v, v + 0.1, BASE, BEAM, R)).fill(BANK.stoneMid);
    g.poly(k.end(v - 0.015, v + 0.115, BEAM - 8, BEAM, R)).fill(BANK.stone);
  }
  for (const v of [0.24, 0.685, 1.12]) {
    g.poly(arch(k, "end", v, v + 0.23, [40, 94, 110], R)).fill(BANK.stone);
    g.poly(arch(k, "end", v + 0.035, v + 0.195, [44, 92, 105], R)).fill(GLASS_SHADE);
    g.poly(k.end(v + 0.107, v + 0.123, 44, 104, R)).fill(BANK.stone);
    g.poly(k.end(v + 0.035, v + 0.195, 70, 72.5, R)).fill(BANK.stone);
  }
  // Shade under the porch.
  g.poly(k.front(L, R, BEAM - 16, BEAM, F)).fill({ color: BANK.ink, alpha: 0.18 });

  // Everything in front of the wall, so the light from the doors falls behind it.
  const near = new Graphics();
  // Four columns. They stand a little in front of the wall, so on screen each
  // covers the wall just to its left: the door and windows sit in the gaps.
  for (const u of [0.2, 0.94, 2.03, 2.8]) column(near, k, u, PORCH - 0.06, BASE, BEAM);

  // The beam they carry, with the name on it, and the cornice.
  near.poly(k.front(L - 0.02, R + 0.02, BEAM, CORNICE, PORCH + 0.05)).fill(BANK.stone);
  near.poly(k.end(BACK, PORCH + 0.05, BEAM, CORNICE, R + 0.02)).fill(BANK.stoneShade);
  near.poly(k.front(0.36, 2.64, BEAM + 3, CORNICE - 2, PORCH + 0.05)).fill(BANK.blue);
  near.poly(k.end(BACK, PORCH + 0.05, BEAM, BEAM + 3, R + 0.02)).fill(BANK.stone);
  near.poly(k.end(BACK, PORCH + 0.05, BEAM + 6, BEAM + 8, R + 0.02)).fill(BANK.stoneDeep);
  k.box(near, [L - 0.07, R + 0.07], [BACK - 0.03, PORCH + 0.1], [CORNICE, EAVE], {
    top: BANK.stoneMid,
    front: BANK.stone,
    end: BANK.stoneShade,
  });

  // The roof: two slopes to a ridge that runs back from the gable.
  const [RL, RR, RB, RF] = [L - 0.05, R + 0.05, BACK - 0.01, PORCH + 0.08];
  near
    .poly(k.flat([RL, RB, EAVE], [MID, RB, RIDGE], [MID, RF, RIDGE], [RL, RF, EAVE]))
    .fill(BANK.slate);
  near
    .poly(k.flat([RR, RB, EAVE], [MID, RB, RIDGE], [MID, RF, RIDGE], [RR, RF, EAVE]))
    .fill(BANK.slateShade);
  for (let i = 1; i < 6; i++) {
    const t = i / 6;
    const z = EAVE + (RIDGE - EAVE) * t;
    const u = RR + (MID - RR) * t;
    near.poly(k.flat([u, RB, z], [u, RF, z], [u, RF, z + 1.3], [u, RB, z + 1.3])).fill({
      color: 0x33455c,
      alpha: 0.45,
    });
  }
  // The gable, with the clock in it.
  near.poly(k.flat([RL, RF, EAVE], [MID, RF, RIDGE], [RR, RF, EAVE])).fill(BANK.stone);
  near
    .poly(k.flat([RL + 0.24, RF, EAVE + 4], [MID, RF, RIDGE - 7], [RR - 0.24, RF, EAVE + 4]))
    .fill(BANK.stoneMid);
  const clock = k.at(MID, RF, EAVE + 19);
  near.ellipse(clock.x, clock.y, 14.5, 16).fill(BANK.goldShade);
  near.ellipse(clock.x, clock.y, 12.3, 13.8).fill(0xffffff);
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * Math.PI * 2;
    near.circle(clock.x + Math.sin(t) * 9.8, clock.y - Math.cos(t) * 11.2, 0.9).fill(BANK.ink);
  }
  // Ten past ten, as clocks on buildings always seem to say.
  near.moveTo(clock.x, clock.y).lineTo(clock.x - 5.4, clock.y - 5.6);
  near.moveTo(clock.x, clock.y).lineTo(clock.x + 6.8, clock.y - 4.4);
  near.stroke({ color: BANK.ink, width: 1.8 });
  near.circle(clock.x, clock.y, 1.6).fill(BANK.blue);

  // The flag, flying from the front of the ridge.
  const pole = k.at(MID, RF - 0.06, RIDGE);
  near.rect(pole.x - 1.3, pole.y - 50, 2.6, 51).fill(BANK.stoneDeep);
  near.circle(pole.x, pole.y - 51, 3).fill(BANK.gold);
  near
    .poly([0, -48, 13, -51, 26, -46, 38, -48, 38, -27, 26, -25, 13, -30, 0, -27].map(shift(pole)))
    .fill(BANK.blue);
  near
    .poly([0, -40, 13, -43, 26, -38, 38, -40, 38, -35, 26, -33, 13, -38, 0, -35].map(shift(pole)))
    .fill(BANK.gold);

  // A clipped bush in a stone pot at each end of the steps.
  for (const u of [0.32, 2.68]) {
    const p = k.at(u, 1.93, 9);
    near
      .poly([p.x - 9, p.y - 12, p.x + 9, p.y - 12, p.x + 6, p.y + 3, p.x - 6, p.y + 3])
      .fill(BANK.blue);
    near.ellipse(p.x, p.y - 12, 9, 3.5).fill(BANK.blueDeep);
    near.circle(p.x, p.y - 21, 10.5).fill(CAFE.leafShade);
    near.circle(p.x - 2.5, p.y - 23.5, 7.5).fill(CAFE.leaf);
  }

  const glow = new Graphics();
  glow.poly(arch(k, "front", 1.27, 1.73, [84, 86, 107], F)).fill({ color: LIT, alpha: 1 });
  for (const [a, b] of [
    [1.31, 1.45],
    [1.55, 1.69],
  ]) {
    glow.poly(k.front(a, b, 48, 76, F)).fill({ color: LIT, alpha: 1 });
  }
  for (const u of [0.29, 2.14]) {
    glow.poly(arch(k, "front", u, u + 0.24, [46, 90, 103], F)).fill({ color: LIT, alpha: 1 });
  }
  for (const v of [0.275, 0.72, 1.155]) {
    glow.poly(arch(k, "end", v, v + 0.16, [44, 92, 105], R)).fill({ color: LIT, alpha: 1 });
  }
  const lights = new Container();
  lights.addChild(glow, shine(glow), pool(k.at(MID, 1.95, 0), 380, 170, 0.5));

  const view = new Container();
  view.addChild(
    g,
    lights,
    near,
    lettering("MERIDIAN BANK", k.at(MID, PORCH + 0.05, (BEAM + CORNICE) / 2 + 0.5), {
      size: 14,
      fill: 0xfff3d2,
      family: "Georgia, 'Times New Roman', serif",
      spacing: 1.6,
    }),
  );
  return { view, lights };
}

/** Moves a flat list of x, y pairs to start from a point. */
function shift(p: { x: number; y: number }) {
  return (n: number, i: number) => n + (i % 2 ? p.y : p.x);
}

/** The venues that have a building of their own: the cells it covers, and how to draw it. */
export const LANDMARKS: Readonly<
  Record<string, { size: readonly [number, number]; draw: () => Landmark }>
> = {
  cafe: { size: CAFE_CELLS, draw: drawCafe },
  bank: { size: BANK_CELLS, draw: drawBank },
};
