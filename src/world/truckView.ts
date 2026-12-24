// Ray's food truck, drawn on the street.
//
// Vector art like the people (characterArt.ts), not a sprite: there is no truck
// in the tile pack, and this one has to have a man in the hatch, a menu you can
// go up to, and lights that come on when the street gets dark. It is a box on
// the same isometric axes as everything else — cream over red, a striped
// awning, bulbs along the roof — parked at the café's kerb or across the road,
// whichever the café's save says (framework/city/foodTruck.ts).
import { Container, Graphics, Matrix, Sprite, Text, type Renderer, type Texture } from "pixi.js";
import { TILE_H, TILE_W, mapToWorld } from "@/lib/iso";
import { CAFE_CAST, paletteOf } from "@/ui/characters";
import {
  QUEUE_START,
  RAY_AT_DOOR,
  TRUCK_SITES,
  queueLength,
  useTruck,
  type TruckSpot,
} from "@/framework/city/foodTruck";
import { NPC_PALETTES, bakePersonTextures, bakeShadowTexture } from "./characterArt";
import { setParked } from "./cityMap";

const C = {
  cream: 0xf3e6cc,
  creamShade: 0xd9c8a4,
  roof: 0xfaf1dc,
  red: 0xb8463a,
  redShade: 0x93342b,
  gold: 0xd9a441,
  wood: 0xc98f58,
  dark: 0x2c211b,
  inside: 0x7a5233,
  glass: 0xa9cfd8,
  tyre: 0x26262b,
  hub: 0xb9bec6,
  board: 0x2b2f2c,
  chalk: 0xeee7d6,
  bulb: 0xffe7ad,
};

/** A point on the truck: cells along it, cells across it, pixels up. */
const at = (a: number, b: number, h: number) => ({
  x: ((a - b) * TILE_W) / 2,
  y: ((a + b) * TILE_H) / 2 - h,
});
type P = readonly [number, number, number];
const flat = (...pts: P[]) =>
  pts.flatMap(([a, b, h]) => {
    const p = at(a, b, h);
    return [p.x, p.y];
  });

/** The body, in cells from the middle of its first cell. */
const A0 = -0.42;
const CAB = 1.0;
const A1 = 1.38;
const B0 = -0.34;
const B1 = 0.32;
const FLOOR = 11;
const WAIST = 38;
const TOP = 88;
const CAB_TOP = 68;
/** The hatch, in the long side. */
const HATCH = { a0: -0.24, a1: 0.66, low: 40, high: 72 };

/** A rectangle on the long side, the one with the hatch in it. */
const side = (a0: number, a1: number, h0: number, h1: number, b = B1) =>
  flat([a0, b, h1], [a1, b, h1], [a1, b, h0], [a0, b, h0]);
/** A rectangle on the end, the one with the windscreen. */
const end = (b0: number, b1: number, h0: number, h1: number, a = A1) =>
  flat([a, b0, h1], [a, b1, h1], [a, b1, h0], [a, b0, h0]);
const top = (a0: number, a1: number, h: number) =>
  flat([a0, B0, h], [a1, B0, h], [a1, B1, h], [a0, B1, h]);

/** Pixels in one cell along the side of the truck. */
const CELL_PX = Math.hypot(TILE_W / 2, TILE_H / 2);

function wheel(g: Graphics, a: number): void {
  const ring = (r: number, color: number) =>
    g
      .poly(
        Array.from({ length: 20 }, (_, i) => {
          const t = (i / 20) * Math.PI * 2;
          const p = at(a + (Math.cos(t) * r) / CELL_PX, B1 + 0.01, 11 + Math.sin(t) * r);
          return [p.x, p.y];
        }).flat(),
      )
      .fill(color);
  ring(12, C.tyre);
  ring(6, C.hub);
}

/** Everything behind the man in the hatch. */
function drawBack(): Graphics {
  const g = new Graphics();
  g.poly(
    flat([A0 - 0.06, B0, 0], [A1 + 0.06, B0, 0], [A1 + 0.06, B1 + 0.12, 0], [A0, B1 + 0.12, 0]),
  );
  g.fill({ color: 0x000000, alpha: 0.24 });
  // The long side: red below, cream above, a gold line between.
  g.poly(side(A0, A1, FLOOR, WAIST)).fill(C.red);
  g.poly(side(A0, CAB, WAIST, TOP)).fill(C.cream);
  g.poly(side(CAB, A1, WAIST, CAB_TOP)).fill(C.cream);
  g.poly(side(A0, A1, WAIST - 1, WAIST + 2)).fill(C.gold);
  // The end you see: the back of the box standing over the cab, then the cab.
  g.poly(end(B0, B1, CAB_TOP, TOP, CAB)).fill(C.creamShade);
  g.poly(end(B0, B1, FLOOR, WAIST)).fill(C.redShade);
  g.poly(end(B0, B1, WAIST, CAB_TOP)).fill(C.creamShade);
  g.poly(end(B0 + 0.07, B1 - 0.07, WAIST + 5, CAB_TOP - 5)).fill(C.glass);
  g.poly(end(B0 + 0.07, B0 + 0.24, WAIST + 5, CAB_TOP - 5)).fill({ color: 0xffffff, alpha: 0.28 });
  g.poly(end(B0 + 0.02, B1 - 0.02, FLOOR - 3, FLOOR + 5)).fill(C.hub);
  for (const b of [B0 + 0.1, B1 - 0.1]) {
    const p = at(A1, b, 25);
    g.ellipse(p.x, p.y, 4, 5).fill(C.bulb);
  }
  // The roofs, and the vent.
  g.poly(top(A0, CAB, TOP)).fill(C.roof);
  g.poly(top(CAB, A1, CAB_TOP)).fill(C.roof);
  const vent = at(0.7, -0.04, TOP);
  g.roundRect(vent.x - 9, vent.y - 13, 18, 14, 3).fill(C.hub);
  g.ellipse(vent.x, vent.y - 13, 9, 4).fill(0xd9dde2);
  // The cab's side window, with his week on a card in it.
  g.poly(side(CAB + 0.06, A1 - 0.06, WAIST + 6, CAB_TOP - 5)).fill(C.glass);
  g.poly(side(CAB + 0.12, CAB + 0.24, WAIST + 8, WAIST + 19)).fill(0xffffff);
  wheel(g, -0.12);
  wheel(g, 1.16);
  // The hatch: warm inside, a shelf of sauces on the back wall.
  g.poly(side(HATCH.a0, HATCH.a1, HATCH.low, HATCH.high)).fill(C.dark);
  g.poly(side(HATCH.a0 + 0.03, HATCH.a1 - 0.03, HATCH.low, HATCH.high - 2)).fill(C.inside);
  g.poly(side(HATCH.a0 + 0.03, HATCH.a1 - 0.03, HATCH.high - 12, HATCH.high - 2)).fill({
    color: 0xffcf7a,
    alpha: 0.35,
  });
  [C.red, C.gold, C.chalk, 0x7d9a55].forEach((c, i) => {
    const a = 0.3 + i * 0.075;
    g.poly(side(a, a + 0.045, 52, 60)).fill(c);
  });
  g.poly(side(0.28, 0.61, 50, 52)).fill(C.wood);
  return g;
}

/** Everything in front of him: the counter, the awning and the lights. */
function drawFront(): Graphics {
  const g = new Graphics();
  const out = B1 + 0.09;
  g.poly(
    flat(
      [HATCH.a0 - 0.03, B1, HATCH.low + 1],
      [HATCH.a1 + 0.03, B1, HATCH.low + 1],
      [HATCH.a1 + 0.03, out, HATCH.low + 1],
      [HATCH.a0 - 0.03, out, HATCH.low + 1],
    ),
  ).fill(C.wood);
  g.poly(side(HATCH.a0 - 0.03, HATCH.a1 + 0.03, HATCH.low - 3, HATCH.low + 1, out)).fill(0x8a5a34);
  // The awning: stripes that come out and down over the hatch.
  const n = 9;
  const from = HATCH.a0 - 0.06;
  const w = (HATCH.a1 - HATCH.a0 + 0.12) / n;
  const far = B1 + 0.2;
  for (let i = 0; i < n; i++) {
    const a = from + i * w;
    const color = i % 2 ? C.cream : C.red;
    g.poly(flat([a, B1, 82], [a + w, B1, 82], [a + w, far, 73], [a, far, 73])).fill(color);
    g.poly(
      flat([a, far, 73], [a + w, far, 73], [a + w, far, 68], [a + w / 2, far, 65], [a, far, 68]),
    ).fill(i % 2 ? C.creamShade : C.redShade);
  }
  // A string of bulbs along the edge of the roof.
  const bulbs = 9;
  for (let i = 0; i < bulbs; i++) {
    const t = i / (bulbs - 1);
    const p = at(
      A0 + 0.03 + t * (CAB - A0 - 0.06),
      B1 + 0.01,
      TOP - 1 - 4 * Math.sin(t * Math.PI * 4) ** 2,
    );
    g.circle(p.x, p.y, 2.3).fill(C.bulb).stroke({ color: C.gold, width: 0.8 });
  }
  return g;
}

/** The chalk menu that stands on the pavement. */
function drawMenu(): Graphics {
  const g = new Graphics();
  g.ellipse(0, 1, 15, 6).fill({ color: 0x000000, alpha: 0.22 });
  g.poly([-11, 0, -8, 0, -5, -30, -8, -30]).fill(0x8a5a34);
  g.poly([11, 0, 8, 0, 5, -30, 8, -30]).fill(0x8a5a34);
  g.roundRect(-12, -36, 24, 31, 2).fill(C.wood);
  g.roundRect(-10, -34, 20, 27, 1).fill(C.board);
  [-30, -24, -19, -14].forEach((y, i) =>
    g.rect(-7, y, i === 0 ? 14 : 9, i === 0 ? 2.4 : 1.5).fill(i === 0 ? C.gold : C.chalk),
  );
  [-24, -19, -14].forEach((y) => g.rect(4.5, y, 3, 1.5).fill(C.gold));
  return g;
}

export interface TruckView {
  textures: Texture[];
  /** `wanted` is true when the guide box is pointing here; `nightness` runs 0 to 1. */
  update(dtS: number, elapsed: number, wanted: boolean, nightness: number): void;
  destroy(): void;
}

export function createTruckView(
  renderer: Renderer,
  actors: Container,
  reduced: boolean,
  onPress: () => void,
): TruckView {
  const shadowTex = bakeShadowTexture(renderer);
  const rayTex = bakePersonTextures(renderer, paletteOf(CAFE_CAST.ray.look));
  const crowd = [2, 5, 7, 9, 3, 6, 8, 4].map((i) =>
    bakePersonTextures(renderer, NPC_PALETTES[i % NPC_PALETTES.length]),
  );
  const textures = [shadowTex, ...rayTex.all, ...crowd.flatMap((t) => t.all)];

  // ── The truck ─────────────────────────────────────────────────────────────
  const truck = new Container();
  truck.addChild(drawBack());
  const ray = new Sprite(rayTex.idle.S);
  ray.anchor.set(0.5, 1);
  const stand = at(0.02, B1, HATCH.low - 14);
  ray.position.set(stand.x, stand.y);
  const opening = new Graphics()
    .poly(side(HATCH.a0 + 0.03, HATCH.a1 - 0.03, HATCH.low, HATCH.high))
    .fill(0xffffff);
  ray.mask = opening;
  truck.addChild(opening, ray, drawFront());

  // His name, painted along the side.
  const name = new Text({
    text: "RAY'S",
    style: {
      fill: 0xfff3d8,
      fontFamily: "Outfit, sans-serif",
      fontSize: 19,
      fontWeight: "800",
      letterSpacing: 3,
    },
    resolution: Math.max(2, Math.ceil(window.devicePixelRatio || 1) * 2),
  });
  name.anchor.set(0.5);
  const painted = new Container();
  painted.addChild(name);
  const mid = at(0.5, B1, 25);
  painted.setFromMatrix(new Matrix(0.894, 0.447, 0, 1, mid.x, mid.y));
  truck.addChild(painted);

  // The light from the hatch, once the street is dark.
  const glow = new Graphics();
  const spill = at(0.2, B1 + 0.28, 0);
  glow.ellipse(spill.x, spill.y, 74, 34).fill({ color: 0xffc56a, alpha: 0.3 });
  glow.poly(side(HATCH.a0, HATCH.a1, HATCH.low, HATCH.high)).fill({ color: 0xffd98a, alpha: 0.55 });
  glow.blendMode = "add";
  glow.alpha = 0;
  truck.addChild(glow);

  const marker = new Graphics()
    .poly([-10, 0, 10, 0, 0, 12])
    .fill(0xffc65c)
    .stroke({ color: 0x2a1e12, width: 1.5, alpha: 0.7 });
  marker.zIndex = 10_000;

  truck.eventMode = "static";
  truck.cursor = "pointer";
  truck.on("pointerdown", (e) => {
    e.stopPropagation();
    onPress();
  });

  const menu = drawMenu();

  // ── People ────────────────────────────────────────────────────────────────
  const person = (body: Sprite) => {
    const c = new Container();
    const shadow = new Sprite(shadowTex);
    shadow.anchor.set(0.5, 0.5);
    shadow.position.set(0, 1);
    body.anchor.set(0.5, 1);
    c.addChild(shadow, body);
    return c;
  };
  const queue = crowd.map((t, i) => {
    const body = new Sprite(i === 0 ? t.idle.N : t.idle.E);
    // The line runs along the truck, so everyone behind the first looks up it.
    if (i > 0) body.scale.x = -1;
    return { body, view: person(body), sway: i * 1.7 };
  });
  const rayOnFoot = person(new Sprite(rayTex.idle.S));
  const door = mapToWorld(RAY_AT_DOOR.x, RAY_AT_DOOR.y);
  rayOnFoot.position.set(door.x, door.y);
  rayOnFoot.zIndex = RAY_AT_DOOR.x + RAY_AT_DOOR.y + 0.5;
  rayOnFoot.eventMode = "static";
  rayOnFoot.cursor = "pointer";
  rayOnFoot.on("pointerdown", (e) => {
    e.stopPropagation();
    onPress();
  });

  const all = [truck, menu, rayOnFoot, marker, ...queue.map((q) => q.view)];
  for (const v of all) {
    v.visible = false;
    actors.addChild(v);
  }

  let placed: TruckSpot | null | undefined;
  function place(spot: TruckSpot | null): void {
    placed = spot;
    truck.visible = menu.visible = spot !== null;
    setParked(spot ? TRUCK_SITES[spot].body : []);
    if (!spot) return;
    const s = TRUCK_SITES[spot];
    const origin = mapToWorld(s.body[0].x, s.body[0].y);
    truck.position.set(origin.x, origin.y);
    truck.zIndex = s.body[1].x + s.body[1].y + 0.2;
    const m = mapToWorld(s.menu.x, s.menu.y);
    // Beside where you stand to read it, not under your feet.
    menu.position.set(m.x + 12, m.y - 18);
    menu.zIndex = s.menu.x + s.menu.y - 0.2;
    queue.forEach((q, i) => {
      // The line has a road at the end of it, so late arrivals squeeze in
      // beside the people already there, a little nearer the kerb.
      const late = i >= QUEUE_START;
      const c = s.queue[i % QUEUE_START];
      const x = c.x + (late ? 0.35 : 0);
      const y = c.y + (late ? 0.3 : 0);
      const p = mapToWorld(x, y);
      q.view.position.set(p.x, p.y + (i % 2 ? 3 : -3));
      q.view.zIndex = x + y + 0.4;
    });
  }

  return {
    textures,
    update(dtS, elapsed, wanted, nightness) {
      const s = useTruck.getState();
      if (s.spot !== placed) place(s.spot);
      rayOnFoot.visible = s.rayOut;
      ray.visible = !s.rayOut;
      const waiting = s.spot !== null ? queueLength(s) : 0;
      for (const [i, q] of queue.entries()) {
        const here = i < waiting;
        // Walks up rather than popping in.
        q.view.alpha = here ? (reduced ? 1 : Math.min(1, q.view.alpha + dtS * 1.5)) : 0;
        q.view.visible = here;
        if (!reduced) q.body.scale.y = 1 + 0.014 * Math.sin(elapsed * 2 + q.sway);
      }
      if (!reduced) ray.position.y = stand.y + Math.sin(elapsed * 1.6) * 0.8;
      glow.alpha = nightness;
      marker.visible = wanted && (s.rayOut || s.spot !== null);
      if (marker.visible) {
        const bob = reduced ? 0 : Math.sin(elapsed * 3) * 4;
        if (s.rayOut) marker.position.set(door.x, door.y - 64 + bob);
        else {
          const over = at(0.3, 0, TOP + 56);
          marker.position.set(truck.position.x + over.x, truck.position.y + over.y + bob);
        }
      }
    },
    destroy() {
      setParked([]);
    },
  };
}
