// Whoever is coming up to you during a stage worked from one spot
// (counterShift.ts): a customer to the till, Tomas to the pass, Ray to the
// table.
//
// In from where they were — the door, or their own spot behind the counter —
// across to you, and once their scene is done back the way they came. The next
// one sets off while the last is still leaving. Arriving is what opens the
// conversation: `onArrive` tells the room they are standing in front of you.
//
// People from the street path on the flap-down grid, like the ambient
// customers (customersView.ts), so they never cut behind the counter; the staff
// come round through it.
//
// While they are with you a small speech bubble sits over them, so the words in
// the box at the foot of the screen belong to somebody you can see in the room.
// Once you have answered them the bubble is a face, and it goes out with them.
// A customer served at the till leaves with a takeaway cup — every one of them,
// whatever you said: the room acts the scene out, it never grades it.
import { Container, Graphics, Sprite, type Renderer, type Texture } from "pixi.js";
import { mapToWorld, roundCell, worldToMap } from "@/lib/iso";
import { findPath, type Cell } from "@/lib/pathfinding";
import { bakePersonTextures, bakeShadowTexture, type PersonTextures } from "@/world/characterArt";
import type { Cardinal } from "@/world/assets";
import { GATES, NO_GATES_OPEN, makeRoomGrid } from "./room";
import { Z_CAST } from "./scene";
import { DOOR } from "./customers";
import { facingFrom } from "./cast";
import type { WalkIn } from "./counterShift";
import type { Mood } from "./reactions";

/** How far above their feet the speech bubble floats, in world px. */
const BUBBLE_Y = 44;

/** The speech bubble: a small white pill with three dots that take turns. */
export function makeBubble(): { bubble: Container; dots: Graphics[] } {
  const bubble = new Container();
  const pill = new Graphics()
    .roundRect(-9, -6, 18, 11, 5.5)
    .fill({ color: 0xfffaf0 })
    .stroke({ color: 0x3b2a1e, width: 1, alpha: 0.5 });
  // The tail, pointing down at whoever is talking.
  const tail = new Graphics().poly([-2, 4.5, 2, 4.5, -1, 8]).fill({ color: 0xfffaf0 });
  bubble.addChild(pill, tail);
  const dots = [-4.5, 0, 4.5].map((x) => {
    const d = new Graphics().circle(0, 0, 1.3).fill({ color: 0x3b2a1e });
    d.position.set(x, -0.5);
    bubble.addChild(d);
    return d;
  });
  bubble.position.set(0, -BUBBLE_Y);
  bubble.visible = false;
  return { bubble, dots };
}

/** Mouths for the face over their head, by how they took what you decided. */
const MOUTH: Readonly<Record<Mood, (g: Graphics) => Graphics>> = {
  delighted: (g) =>
    g.moveTo(-3.6, 1).quadraticCurveTo(0, 6.4, 3.6, 1).closePath().fill({ color: 0x3b2a1e }),
  pleased: (g) => g.moveTo(-3.2, 1.4).quadraticCurveTo(0, 4.8, 3.2, 1.4),
  calm: (g) => g.moveTo(-2.8, 2.4).lineTo(2.8, 2.4),
  unsure: (g) =>
    g.moveTo(-3, 3).quadraticCurveTo(-1.4, 0.8, 0, 2.4).quadraticCurveTo(1.4, 4, 3, 1.8),
  let_down: (g) => g.moveTo(-3, 3.8).quadraticCurveTo(0, 0.4, 3, 3.8),
  upset: (g) => g.moveTo(-3.2, 4).quadraticCurveTo(0, 0, 3.2, 4),
};

/** How they took it, small enough to go over a head. One colour for every face. */
function makeFace(mood: Mood): Graphics {
  const ink = { width: 1.3, color: 0x3b2a1e, cap: "round" } as const;
  const g = new Graphics()
    .circle(0, 0, 8.5)
    .fill({ color: 0xf6c95c })
    .stroke({ color: 0x3b2a1e, width: 1, alpha: 0.6 });
  g.circle(-2.8, -1.8, 1.1).circle(2.8, -1.8, 1.1).fill({ color: 0x3b2a1e });
  if (mood === "upset")
    g.moveTo(-5, -5).lineTo(-1.6, -3.4).moveTo(5, -5).lineTo(1.6, -3.4).stroke(ink);
  MOUTH[mood](g).stroke(ink);
  g.position.set(0, -BUBBLE_Y);
  return g;
}

/** A takeaway cup with a sleeve and a lid, held at hip height. */
function makeCup(): Graphics {
  const cup = new Graphics()
    .poly([-2.2, -5, 2.2, -5, 1.7, 1.5, -1.7, 1.5])
    .fill({ color: 0xf7f1e6 })
    .rect(-2.1, -3.2, 4.2, 2.2)
    .fill({ color: 0x9a6b43 })
    .roundRect(-2.6, -6.4, 5.2, 1.6, 0.6)
    .fill({ color: 0x5b4636 });
  cup.position.set(5, -13);
  cup.visible = false;
  return cup;
}

/** A little brisker than the ambient crowd: they have somewhere to be — you. */
const WALK_SPEED = 74;
const STEP_S = 0.28;
const BOB_PX = 2;

export interface WalkInView {
  textures: Texture[];
  /**
   * `want` is who should be with you now (null: nobody). A change of `key`
   * sends whoever is there out and brings the next one in.
   */
  update(
    dtS: number,
    want: WalkIn | null,
    events: { arrive(key: string): void; bell(): void },
    /** How whoever is with you took your answer, while it is on screen. */
    mood?: Mood | null,
  ): void;
  /** The named people currently walking up, standing with you, or walking back. */
  busy(): ReadonlySet<string>;
}

type Phase = "coming" | "here" | "going";

/** One person on their way to you, with you, or on their way back. */
interface Figure {
  key: string;
  who: string | null;
  home: Cell;
  face: Cardinal;
  tex: PersonTextures;
  holder: Container;
  body: Sprite;
  phase: Phase;
  /** "…" over their head while they are talking to you. */
  bubble: Container;
  dots: Graphics[];
  /** The face over their head once you have answered them. It leaves with them. */
  mood: Mood | null;
  emote: Graphics | null;
  /** The takeaway cup a customer leaves with, or null for the staff. */
  cup: Graphics | null;
  /** Seconds since they arrived, for the bubble's dots. */
  clock: number;
  cell: Cell;
  pixel: { x: number; y: number };
  path: Cell[];
  facing: Cardinal;
  stepClock: number;
}

export function createWalkIn(renderer: Renderer, reduced: boolean, parent: Container): WalkInView {
  const textures: Texture[] = [];
  const shadowTex = bakeShadowTexture(renderer);
  textures.push(shadowTex);
  const baked = new Map<string, PersonTextures>();
  // People from the street keep to the public floor; the staff come round
  // through the flap.
  const street = makeRoomGrid(NO_GATES_OPEN);
  const staffSide = makeRoomGrid(new Set(GATES.map((g) => g.id)));
  /** At most two: the one leaving, and the next one already on their way in. */
  const figures: Figure[] = [];

  function texFor(w: WalkIn): PersonTextures {
    let t = baked.get(w.key);
    if (!t) {
      t = bakePersonTextures(renderer, w.palette);
      textures.push(...t.all);
      baked.set(w.key, t);
    }
    return t;
  }

  function routeTo(f: Figure, goal: Cell): void {
    const fromDoor = f.home.x === DOOR.x && f.home.y === DOOR.y;
    const p = findPath(fromDoor ? street : staffSide, f.cell, goal);
    f.path = p.length > 1 ? p.slice(1) : [];
  }

  function spawn(w: WalkIn): Figure {
    const holder = new Container();
    const shadow = new Sprite(shadowTex);
    shadow.anchor.set(0.5, 0.5);
    shadow.position.set(0, 1);
    const tex = texFor(w);
    const body = new Sprite(tex.idle.N);
    body.anchor.set(0.5, 1);
    const { bubble, dots } = makeBubble();
    // Only somebody in off the street leaves with a coffee; the staff go back to work.
    const cup = w.from.x === DOOR.x && w.from.y === DOOR.y ? makeCup() : null;
    holder.addChild(shadow, body, ...(cup ? [cup] : []), bubble);
    parent.addChild(holder);
    const f: Figure = {
      key: w.key,
      who: w.who,
      home: { ...w.from },
      face: w.face,
      tex,
      holder,
      body,
      phase: "coming",
      bubble,
      dots,
      mood: null,
      emote: null,
      cup,
      clock: 0,
      cell: { ...w.from },
      pixel: mapToWorld(w.from.x, w.from.y),
      path: [],
      facing: "N",
      stepClock: 0,
    };
    routeTo(f, w.serveAt);
    return f;
  }

  /** Put a face over them, or take it away. */
  function setMood(f: Figure, mood: Mood | null): void {
    if (f.mood === mood) return;
    f.mood = mood;
    f.emote?.destroy();
    f.emote = mood ? makeFace(mood) : null;
    if (f.emote) f.holder.addChild(f.emote);
  }

  /** Move one figure a frame along; true once they have gone out of the door. */
  function step(f: Figure, dtS: number, arrive: (key: string) => void): boolean {
    const next = f.path[0];
    if (next) {
      const target = mapToWorld(next.x, next.y);
      const dx = target.x - f.pixel.x;
      const dy = target.y - f.pixel.y;
      const dist = Math.hypot(dx, dy);
      const stepPx = WALK_SPEED * dtS * (reduced ? 1.4 : 1);
      f.facing = facingFrom(f.cell, next);
      if (dist <= stepPx) {
        f.pixel = target;
        f.cell = { ...next };
        f.path.shift();
      } else {
        f.pixel = { x: f.pixel.x + (dx / dist) * stepPx, y: f.pixel.y + (dy / dist) * stepPx };
      }
      f.stepClock += dtS;
      const frame = Math.floor(f.stepClock / STEP_S) % 2;
      f.body.texture = f.tex.walk[f.facing][frame];
      f.body.position.y = reduced
        ? 0
        : -Math.abs(Math.sin((f.stepClock * Math.PI) / STEP_S)) * BOB_PX;
    } else {
      f.stepClock = 0;
      f.body.position.y = 0;
      if (f.phase === "coming") {
        // Arrived, facing you.
        f.phase = "here";
        f.facing = f.face;
        arrive(f.key);
      } else if (f.phase === "going") {
        return true;
      }
      f.body.texture = f.tex.idle[f.facing];
    }
    f.body.scale.x = f.facing === "W" ? -1 : 1;
    // Talking: the bubble shows while they are with you, its dots taking turns.
    f.bubble.visible = f.phase === "here" && f.mood === null;
    if (f.phase === "here") {
      f.clock += dtS;
      f.dots.forEach((d, i) => {
        d.alpha = reduced ? 0.8 : 0.35 + 0.65 * Math.max(0, Math.sin(f.clock * 5 - i * 0.9));
      });
    }
    // Served: the cup goes out of the door with them, in the hand nearest you.
    if (f.cup) {
      f.cup.visible = f.phase === "going";
      f.cup.position.x = f.facing === "W" ? -5 : 5;
    }
    f.holder.position.set(f.pixel.x, f.pixel.y);
    // By where they are, not the last cell they finished, or they would sort
    // behind what they are already in front of.
    const at = roundCell(worldToMap(f.pixel.x, f.pixel.y));
    f.holder.zIndex = at.x + at.y + Z_CAST;
    return false;
  }

  return {
    textures,

    busy: () => new Set(figures.map((f) => f.who).filter((id): id is string => !!id)),

    update(dtS, want, events, mood = null) {
      // Whoever is not the one due now heads for the door.
      for (const f of figures) {
        if (f.phase !== "going" && f.key !== want?.key) {
          f.phase = "going";
          routeTo(f, f.home);
        } else if (f.phase === "here") {
          setMood(f, mood);
        }
      }
      // The one due comes in — while the last one is still on their way out.
      if (want && !figures.some((f) => f.key === want.key && f.phase !== "going")) {
        figures.push(spawn(want));
        if (want.from.x === DOOR.x && want.from.y === DOOR.y) events.bell();
      }
      for (let i = figures.length - 1; i >= 0; i--) {
        const f = figures[i];
        if (step(f, dtS, events.arrive)) {
          f.holder.destroy({ children: true });
          figures.splice(i, 1);
        }
      }
    },
  };
}
