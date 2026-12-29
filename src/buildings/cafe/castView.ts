// Drawing the cast. Room-local and shaped like steam.ts: given a renderer it
// returns a container, an update(dt) to call from the ticker, and the textures it
// baked so the canvas's teardown can free them.
//
// The rig is the city's own (world/characterArt.ts), which takes a palette, so
// the people indoors are recognisably made of the same stuff as the people
// outside — and the player, walking in from the street, does not change species
// on the way through the door.
//
// What this does is deliberately small: stand somewhere, walk a short loop, and
// look up when someone comes near. That last one is two frames of texture swap
// and it is worth more than the other two put together — a room where nobody
// registers you is a diorama.
import { Container, Sprite, type Renderer, type Texture } from "pixi.js";
import { mapToWorld, roundCell, worldToMap } from "@/lib/iso";
import { bakePersonTextures, bakeShadowTexture, type PersonTextures } from "@/world/characterArt";
import type { Cardinal } from "@/world/assets";
import type { Cell } from "@/lib/pathfinding";
import { CAST_PAUSE_S, CAST_WALK_SPEED, facingFrom, type Figure } from "./cast";
import { Z_CAST } from "./scene";
import { seatAt } from "./room";
import { SIT_FOOT, bakeSitting, lookFrom, seatShift } from "./sitting";

/** Slower than the player's 0.18 — a shorter stride for a slower walk. */
const STEP_S = 0.26;
const BOB_PX = 2;
const BREATH = 0.012;

interface Actor<M extends Figure> {
  member: M;
  tex: PersonTextures;
  /** Sitting: the picture for each way they might look. Null for anyone on their feet. */
  sit: Record<Cardinal, Texture> | null;
  view: Container;
  body: Sprite;
  pixel: { x: number; y: number };
  cell: Cell;
  facing: Cardinal;
  /** Index into the patrol loop they are heading for. */
  leg: number;
  /** Seconds still to stand here before moving on. */
  pause: number;
  stepClock: number;
  /** So a room full of people does not breathe in unison. */
  phase: number;
  /** Seconds of ambient movement still to play. */
  nudge: number;
}

/**
 * Draws any set of figures — the cast, and the crew behind the counter, who are
 * drawn exactly the same way and simply never answer the prompt to speak.
 */
export interface CastView<M extends Figure> {
  /** Everything baked here, for the canvas's teardown stack to free. */
  textures: Texture[];
  /**
   * `player` is the cell the player is standing on this frame. `present` is who
   * the world says is in the room — Marcus goes when the regulars thin out, and
   * his chair being visibly empty is the point of week 18.
   */
  update(
    dtS: number,
    player: Cell,
    present: ReadonlySet<string>,
    /** Anyone here goes back to their anchor and stays there instead of walking their loop. */
    still?: ReadonlySet<string>,
  ): void;
  /**
   * Where everyone is standing right now. The room asks this rather than reading
   * anchors, so the prompt to speak to somebody tracks the person and not the
   * spot they started from.
   */
  positions(): Array<{ member: M; cell: Cell }>;
  /**
   * Where someone is standing this frame, in world pixels, and whether they are
   * sitting — for the marker that floats over whoever you are wanted by. Null
   * for anyone not in the room.
   */
  pixelOf(id: string): { x: number; y: number; seated: boolean } | null;
  /**
   * A one-off movement from the ambient layer: Priya wiping down, Marcus turning
   * a page (PRD §6). Deliberately not a new animation — it is a short squash on
   * the frame they are already showing, which at this size reads as somebody
   * shifting in their seat and costs no textures. Ignored for anyone not in the
   * room, and ignored under reduced motion.
   */
  nudge(id: string): void;
  destroy(): void;
}

/**
 * `parent` must be the room's sorted container — the same one the furniture and
 * the player are in. Each person is added to it directly rather than through a
 * container of their own: a nested container carries a single zIndex, so the
 * whole cast would sort as one block and Priya would end up either in front of
 * the counter or behind it, never passing along it.
 */
export function createCast<M extends Figure>(
  renderer: Renderer,
  members: readonly M[],
  reduced: boolean,
  parent: Container,
): CastView<M> {
  const textures: Texture[] = [];
  const shadowTex = bakeShadowTexture(renderer);
  textures.push(shadowTex);

  const actors: Actor<M>[] = members.map((member, i) => {
    const tex = bakePersonTextures(renderer, member.palette);
    textures.push(...tex.all);

    const holder = new Container();
    const shadow = new Sprite(shadowTex);
    shadow.anchor.set(0.5, 0.5);
    shadow.position.set(0, 1);
    // The seat casts its own.
    shadow.visible = !member.seated;

    const body = new Sprite(tex.idle.S);
    body.anchor.set(0.5, 1);
    // Their legs follow the chair; the body can turn to whoever is beside it.
    const chair = member.seated ? seatAt(member.anchor) : null;
    let sit: Actor<M>["sit"] = null;
    if (chair) {
      const looks = {} as Record<Cardinal, Texture>;
      for (const at of ["N", "E", "S", "W"] as const) {
        const look = lookFrom(chair.faces, at);
        looks[look] ??= bakeSitting(renderer, member.palette, chair.style, chair.faces, look);
      }
      textures.push(...Object.values(looks));
      for (const at of ["N", "E", "S", "W"] as const) looks[at] ??= looks[chair.faces];
      sit = looks;
    }

    holder.addChild(shadow, body);

    const pixel = mapToWorld(member.anchor.x, member.anchor.y);
    holder.position.set(pixel.x, pixel.y);
    holder.zIndex = member.anchor.x + member.anchor.y + Z_CAST;
    parent.addChild(holder);

    return {
      member,
      tex,
      sit,
      view: holder,
      body,
      pixel: { x: pixel.x, y: pixel.y },
      cell: { ...member.anchor },
      // Whoever sits starts out facing their table.
      facing: chair?.faces ?? "S",
      leg: 0,
      pause: CAST_PAUSE_S,
      stepClock: 0,
      phase: i * 1.7,
      nudge: 0,
    };
  });

  let elapsed = 0;

  return {
    textures,

    nudge(id) {
      if (reduced) return;
      const a = actors.find((x) => x.member.id === id);
      if (a?.view.visible) a.nudge = NUDGE_S;
    },

    // Only people who are actually in the room. Somebody hidden must not still
    // be answering the prompt to speak to them from behind the scenery.
    positions: () =>
      actors.filter((a) => a.view.visible).map((a) => ({ member: a.member, cell: a.cell })),

    pixelOf(id) {
      const a = actors.find((x) => x.member.id === id);
      if (!a || !a.view.visible) return null;
      // Somebody sitting is drawn pulled in to their table, not mid-cell.
      const chair = a.member.seated ? seatAt(a.member.anchor) : null;
      const by = chair ? seatShift(chair.style, chair.faces) : { x: 0, y: 0 };
      return { x: a.pixel.x + by.x, y: a.pixel.y + by.y, seated: a.member.seated };
    },

    update(dtS, player, present, still) {
      elapsed += dtS;

      for (const a of actors) {
        const { member } = a;
        const here = present.has(member.id);
        if (a.view.visible !== here) a.view.visible = here;
        if (!here) {
          a.nudge = 0;
          continue;
        }
        if (a.nudge > 0) a.nudge = Math.max(0, a.nudge - dtS);
        const dist = Math.abs(player.x - a.cell.x) + Math.abs(player.y - a.cell.y);
        const noticed = dist <= member.noticesAt;

        // Being looked at beats everything else they might be doing. Someone who
        // keeps wiping the counter while you stand in front of them has not
        // noticed you, whatever their head is doing.
        if (noticed) {
          a.facing = facingFrom(a.cell, player);
          a.stepClock = 0;
          idlePose(a, elapsed, reduced);
          continue;
        }

        const stay = still?.has(member.id) ?? false;
        const home = stay && a.cell.x === member.anchor.x && a.cell.y === member.anchor.y;
        const walking = !reduced && !member.seated && member.patrol.length > 1 && !home;
        if (!walking) {
          idlePose(a, elapsed, reduced);
          continue;
        }

        if (a.pause > 0 && !stay) {
          a.pause -= dtS;
          a.stepClock = 0;
          idlePose(a, elapsed, reduced);
          continue;
        }

        const goal = stay ? member.anchor : member.patrol[a.leg];
        const to = mapToWorld(goal.x, goal.y);
        const dx = to.x - a.pixel.x;
        const dy = to.y - a.pixel.y;
        const gap = Math.hypot(dx, dy);
        const step = CAST_WALK_SPEED * dtS;

        if (gap <= step) {
          a.pixel.x = to.x;
          a.pixel.y = to.y;
          if (stay) {
            a.cell = { ...member.anchor };
          } else {
            a.leg = (a.leg + 1) % member.patrol.length;
            a.pause = CAST_PAUSE_S;
          }
        } else {
          a.pixel.x += (dx / gap) * step;
          a.pixel.y += (dy / gap) * step;
          a.facing = facingFrom(a.cell, goal);
          a.stepClock += dtS;
          const frame = Math.floor(a.stepClock / STEP_S) % 2;
          a.body.texture = a.tex.walk[a.facing][frame];
          a.body.position.y = -Math.abs(Math.sin((a.stepClock * Math.PI) / STEP_S)) * BOB_PX;
          a.body.scale.y = 1;
        }

        a.view.position.set(a.pixel.x, a.pixel.y);
        const cell = roundCell(worldToMap(a.pixel.x, a.pixel.y));
        if (cell.x !== a.cell.x || cell.y !== a.cell.y) {
          a.cell = cell;
          a.view.zIndex = cell.x + cell.y + Z_CAST;
        }
        a.body.scale.x = a.facing === "W" ? -1 : 1;
      }
    },

    // Destroying each holder detaches it from the parent too, so the room's
    // container is left exactly as clean as if nobody had ever been in it.
    destroy() {
      for (const a of actors) a.view.destroy({ children: true });
      actors.length = 0;
    },
  };
}

/** How long a wipe or a page turn takes. */
const NUDGE_S = 0.9;
/** How far it squashes them. Twice the breath, so it reads without being a gag. */
const NUDGE = 0.03;

/** Standing still: face the way they were left, and breathe. */
function idlePose<M extends Figure>(a: Actor<M>, elapsed: number, reduced: boolean): void {
  a.body.texture = a.sit ? a.sit[a.facing] : a.tex.idle[a.facing];
  // Sitting is baked facing each way; standing, west is east turned over.
  a.body.scale.x = !a.sit && a.facing === "W" ? -1 : 1;
  a.body.position.y = a.sit ? SIT_FOOT : 0;
  if (reduced) {
    a.body.scale.y = 1;
    return;
  }
  // The nudge rides on top of the breath rather than replacing it — one full
  // cycle over NUDGE_S, tapering as it runs out, so it settles rather than snaps.
  const breath = BREATH * Math.sin(elapsed * 2 + a.phase);
  const k = a.nudge / NUDGE_S;
  const move = k > 0 ? NUDGE * k * Math.sin((1 - k) * Math.PI * 2) : 0;
  a.body.scale.y = 1 + breath + move;
}
