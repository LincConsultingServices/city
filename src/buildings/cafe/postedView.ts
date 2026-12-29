// People told to go and stand somewhere (dispute.ts): they walk there from
// wherever they are, stay, and walk back to their own spot once it is over.
//
// The cast's own view only knows a loop behind the counter, and a walk-up only
// knows one person coming to one place. While somebody is posted this view is
// the one drawing them, and the canvas keeps them out of the other (`busy`).
import { Container, Graphics, Sprite, type Renderer, type Texture } from "pixi.js";
import { mapToWorld, roundCell, worldToMap } from "@/lib/iso";
import { findPath, type Cell } from "@/lib/pathfinding";
import { bakePersonTextures, bakeShadowTexture, type PersonTextures } from "@/world/characterArt";
import type { PersonPalette } from "@/world/characterArt";
import type { Cardinal } from "@/world/assets";
import { GATES, makeRoomGrid } from "./room";
import { Z_CAST } from "./scene";
import { facingFrom } from "./cast";
import { makeBubble } from "./walkInView";

const WALK_SPEED = 80;
const STEP_S = 0.28;
const BOB_PX = 2;
const MARK_Y = 46;

export interface PostedAt {
  who: string;
  at: Cell;
  face: Cardinal;
  /** Two red strokes over their head: they are having words. */
  cross: boolean;
  /** They have the floor: the talking bubble, as somebody at your table has. */
  talking?: boolean;
}

export interface PostedView {
  textures: Texture[];
  /** `posts` empty sends everyone home. */
  update(dtS: number, posts: readonly PostedAt[]): void;
  /** Whoever this view is drawing right now. */
  busy(): ReadonlySet<string>;
  /** Where somebody is standing, for the marker. */
  pixelOf(who: string): { x: number; y: number; seated: boolean } | null;
  /** How many have reached where they were told to stand. */
  settled(): number;
}

interface Figure {
  who: string;
  home: Cell;
  tex: PersonTextures;
  holder: Container;
  body: Sprite;
  mark: Graphics;
  bubble: Container;
  dots: Graphics[];
  cell: Cell;
  goal: Cell;
  pixel: { x: number; y: number };
  path: Cell[];
  facing: Cardinal;
  stepClock: number;
}

/** A white bubble with two exclamation marks in it. */
function crossMark(): Graphics {
  const g = new Graphics()
    .roundRect(-9, -8, 18, 14, 5)
    .fill({ color: 0xfffaf0 })
    .stroke({ color: 0x3b2a1e, width: 1, alpha: 0.5 })
    .poly([-2, 5.5, 2, 5.5, 0, 9])
    .fill({ color: 0xfffaf0 });
  for (const x of [-3.4, 1.4])
    g.roundRect(x, -5.5, 2, 6, 1)
      .fill(0xb8402e)
      .circle(x + 1, 2.4, 1.1)
      .fill(0xb8402e);
  g.position.set(0, -MARK_Y);
  return g;
}

export function createPosted(
  renderer: Renderer,
  reduced: boolean,
  parent: Container,
  person: (id: string) => { palette: PersonPalette; home: Cell } | null,
): PostedView {
  const textures: Texture[] = [];
  const shadowTex = bakeShadowTexture(renderer);
  textures.push(shadowTex);
  const baked = new Map<string, PersonTextures>();
  // The staff come and go through the flap.
  const grid = makeRoomGrid(new Set(GATES.map((g) => g.id)));
  const figures: Figure[] = [];
  let elapsed = 0;

  function spawn(who: string): Figure | null {
    const p = person(who);
    if (!p) return null;
    let tex = baked.get(who);
    if (!tex) {
      tex = bakePersonTextures(renderer, p.palette);
      textures.push(...tex.all);
      baked.set(who, tex);
    }
    const holder = new Container();
    const shadow = new Sprite(shadowTex);
    shadow.anchor.set(0.5, 0.5);
    shadow.position.set(0, 1);
    const body = new Sprite(tex.idle.S);
    body.anchor.set(0.5, 1);
    const mark = crossMark();
    mark.visible = false;
    const { bubble, dots } = makeBubble();
    holder.addChild(shadow, body, mark, bubble);
    parent.addChild(holder);
    const f: Figure = {
      who,
      home: { ...p.home },
      tex,
      holder,
      body,
      mark,
      bubble,
      dots,
      cell: { ...p.home },
      goal: { ...p.home },
      pixel: mapToWorld(p.home.x, p.home.y),
      path: [],
      facing: "S",
      stepClock: 0,
    };
    figures.push(f);
    return f;
  }

  function sendTo(f: Figure, goal: Cell): void {
    if (f.goal.x === goal.x && f.goal.y === goal.y) return;
    f.goal = { ...goal };
    f.path = findPath(grid, f.cell, goal).slice(1);
  }

  /** One frame along the path; true while still walking. */
  function walk(f: Figure, dtS: number): boolean {
    const next = f.path[0];
    if (!next) return false;
    const target = mapToWorld(next.x, next.y);
    const dx = target.x - f.pixel.x;
    const dy = target.y - f.pixel.y;
    const dist = Math.hypot(dx, dy);
    const step = WALK_SPEED * dtS;
    if (next.x !== f.cell.x || next.y !== f.cell.y) f.facing = facingFrom(f.cell, next);
    if (dist <= step) {
      f.pixel = target;
      f.cell = { ...next };
      f.path.shift();
    } else {
      f.pixel = { x: f.pixel.x + (dx / dist) * step, y: f.pixel.y + (dy / dist) * step };
    }
    f.stepClock += dtS;
    f.body.texture = f.tex.walk[f.facing][Math.floor(f.stepClock / STEP_S) % 2];
    f.body.position.y = reduced
      ? 0
      : -Math.abs(Math.sin((f.stepClock * Math.PI) / STEP_S)) * BOB_PX;
    return true;
  }

  return {
    textures,
    busy: () => new Set(figures.map((f) => f.who)),
    pixelOf(who) {
      const f = figures.find((x) => x.who === who);
      return f ? { ...f.pixel, seated: false } : null;
    },
    settled: () => figures.filter((f) => f.path.length === 0).length,
    update(dtS, posts) {
      elapsed += dtS;
      for (const p of posts) {
        const f = figures.find((x) => x.who === p.who) ?? spawn(p.who);
        if (f) sendTo(f, p.at);
      }
      for (let i = figures.length - 1; i >= 0; i--) {
        const f = figures[i];
        const post = posts.find((p) => p.who === f.who);
        if (!post) sendTo(f, f.home);
        const walking = walk(f, dtS);
        if (!walking) {
          if (!post) {
            f.holder.destroy({ children: true });
            figures.splice(i, 1);
            continue;
          }
          f.stepClock = 0;
          f.facing = post.face;
          f.body.texture = f.tex.idle[f.facing];
          f.body.position.y = 0;
        }
        f.body.scale.x = f.facing === "W" ? -1 : 1;
        f.mark.visible = !walking && post?.cross === true;
        f.bubble.visible = !walking && post?.talking === true;
        if (f.bubble.visible)
          f.dots.forEach((d, n) => {
            d.alpha = reduced ? 0.8 : 0.35 + 0.65 * Math.max(0, Math.sin(elapsed * 5 - n * 0.9));
          });
        // They take turns: one mark up while the other is down.
        if (f.mark.visible && !reduced)
          f.mark.position.y = -MARK_Y - 2 * Math.max(0, Math.sin(elapsed * 6 + i * Math.PI));
        f.holder.position.set(f.pixel.x, f.pixel.y);
        // By where they are, not the last cell they finished, or they would sort
        // behind what they are already in front of.
        const at = roundCell(worldToMap(f.pixel.x, f.pixel.y));
        f.holder.zIndex = at.x + at.y + Z_CAST;
      }
    },
  };
}
