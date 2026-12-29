// Meridian Bank's renderer — the building's single Pixi↔React seam. React never
// re-renders the room; the ticker reads and writes `roomStore`, and the DOM shell
// reads the same store through selectors.
//
// It does NOT own a PIXI.Application — see framework/building/interiorStage.ts
// for why two Applications break Pixi v8. It borrows the city's renderer, hides
// its layers, and gives everything back on the way out. Like the Café and
// MAISON, the whole room fits on screen, so it is framed once and stays framed.
import { useEffect } from "react";
import {
  AlphaFilter,
  Container,
  Graphics,
  Sprite,
  Texture,
  type FederatedPointerEvent,
} from "pixi.js";
import { currentIdentity, paletteFor } from "@/framework/player/identity";
import { TILE_H, TILE_W, mapToWorld, roundCell, worldToMap } from "@/lib/iso";
import { findPath, type Cell } from "@/lib/pathfinding";
import { prefersReducedMotion } from "@/lib/motion";
import { audio } from "@/framework/audio/audioManager";
import { whenInteriorHost, type InteriorHost } from "@/framework/building/interiorStage";
import {
  bakePersonTextures,
  bakeShadowTexture,
  destroyTextures,
  type PersonPalette,
  type PersonTextures,
} from "@/world/characterArt";
import type { Cardinal } from "@/world/assets";
import { BANK_PALETTE, bakeBankTextures } from "./props";
import {
  Z_PLAYER,
  buildFloor,
  buildLights,
  buildRoom,
  face,
  placePerson,
  towards,
  type Figure,
} from "./scene";
import {
  ROOM_H,
  ROOM_W,
  SEAT,
  SPAWN,
  exitNear,
  makeRoomGrid,
  stationById,
  stationNear,
} from "./room";
import { actHere, ticketLabel, useRoomStore } from "./roomStore";
import {
  CAMERA_LOOK_EASE,
  cameraOffset,
  edgeArrow,
  followCamera,
  newCamera,
  type Bounds,
} from "@/framework/interior/camera";
import { drawEdgeArrow } from "@/framework/interior/edgeArrow";
import { spotArea, spotlightOff, stepSpotlight } from "./spotlight";
import { STAFF, STILL_CUSTOMERS, WALKING_CUSTOMERS, type StaffMember } from "./cast";

const WALK_SPEED = 175; // px/sec — the city's pace
const CUSTOMER_SPEED = 70; // unhurried; nobody runs in a bank
const ROSA_SPEED = 120; // on her tour: brisk, so she is waiting when you arrive
const STEP_S = 0.18;
/** The player's own small light in a dark hall: how much of the dark it lifts, and its size. */
const OWN_LIGHT = 0.6;
const OWN_LIGHT_R = 70;
/** Screen pixels Rosa's bubble takes at the bottom while she walks you round. */
const TOUR_BUBBLE_H = 190;
/** The room's extent in world pixels, walls and signs included: the camera stops here. */
const ROOM_BOUNDS: Bounds = (() => {
  const left = mapToWorld(-1, ROOM_H).x - TILE_W / 2;
  const right = mapToWorld(ROOM_W, -1).x + TILE_W / 2;
  const top = mapToWorld(-1, -1).y - 190; // the back wall and the sign over it
  const bottom = mapToWorld(ROOM_W, ROOM_H).y + TILE_H;
  return { left, right, top, bottom };
})();
const NOTICE_RANGE = 2; // cells — how close before staff turn to you
/** How high over the floor the "go here" chevron floats, in world pixels: just above a head. */
const GUIDE_ARROW_Y = 46;
/** Where a sitting player's feet hang, over the bench's cell, in world pixels. */
const SEAT_HEIGHT = 9;
const MOVE_KEYS = new Set(["w", "a", "s", "d", "arrowup", "arrowleft", "arrowdown", "arrowright"]);

/** The dark of the hall round the spotlight: the bank's navy, nearly black. */
const SPOT_DARK = 0x060b18;

/** A pool of light: full in the middle, with a soft edge. */
function bakeLightTexture(): Texture {
  const R = 128;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = R * 2;
  const g = canvas.getContext("2d");
  if (g) {
    const fade = g.createRadialGradient(R, R, R * 0.55, R, R, R);
    fade.addColorStop(0, "rgba(255,255,255,1)");
    fade.addColorStop(0.5, "rgba(255,255,255,0.5)");
    fade.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = fade;
    g.fillRect(0, 0, R * 2, R * 2);
  }
  return Texture.from(canvas);
}

/** A customer walking their loop of errands. */
interface Walker {
  fig: Figure;
  stops: readonly Cell[];
  stop: number;
  path: Cell[];
  pos: { x: number; y: number };
  wait: number;
  facing: Cardinal;
  stepClock: number;
}

export function BankCanvas({ onReady }: { onReady?: () => void }) {
  useEffect(() => {
    let destroyed = false;
    let baked: Texture[] = [];
    let unsubscribe: Array<() => void> = [];
    let detach: (() => void) | null = null;
    const reduced = prefersReducedMotion();

    const store = useRoomStore.getState();
    const keys = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (MOVE_KEYS.has(k)) keys.add(k);
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);

    const grid = makeRoomGrid();
    let curCell: Cell = { ...SPAWN };
    let charPixel = mapToWorld(SPAWN.x, SPAWN.y);
    let pathTargets: Cell[] = [];
    let facing: Cardinal = "N";

    const walkableAt = (px: number, py: number) => {
      const c = roundCell(worldToMap(px, py));
      return grid.isWalkable(c.x, c.y);
    };

    (async () => {
      const host: InteriorHost = await whenInteriorHost();
      if (destroyed) return;

      const { app } = host;
      host.hideWorld();

      const root = new Container();
      const backdrop = new Sprite(Texture.WHITE);
      backdrop.tint = BANK_PALETTE.void;
      const world = new Container();
      root.addChild(backdrop, world);
      app.stage.addChild(root);

      // Armed now, so a failed build still gives the street back.
      detach = () => {
        app.stage.removeChild(root);
        root.destroy({ children: true });
        destroyTextures(baked);
        baked = [];
        host.showWorld();
      };

      const tex = bakeBankTextures(app.renderer);
      baked.push(...tex.all);
      world.addChild(buildFloor(tex));
      world.addChild(buildLights());

      // Where the "Next" card points: a ring on the floor where you stand to use
      // it, under everyone, and a chevron over it, above everyone.
      const guideRing = new Graphics();
      world.addChild(guideRing);

      const { root: actors, hotspots, serving } = buildRoom(tex);
      world.addChild(actors);

      // ── People ──────────────────────────────────────────────────────────────
      const shadowTex = bakeShadowTexture(app.renderer);
      baked.push(shadowTex);
      const people = new Map<string, PersonTextures>();
      const personTex = (key: string, palette: PersonPalette): PersonTextures => {
        let t = people.get(key);
        if (!t) {
          t = bakePersonTextures(app.renderer, palette);
          baked.push(...t.all);
          people.set(key, t);
        }
        return t;
      };

      // The player, in their own clothes.
      const playerTex = personTex("player", paletteFor(currentIdentity(), "casual"));
      const char = new Container();
      const charShadow = new Sprite(shadowTex);
      charShadow.anchor.set(0.5, 0.5);
      charShadow.position.set(0, 1);
      const charBody = new Sprite(playerTex.idle.N);
      charBody.anchor.set(0.5, 1);
      char.addChild(charShadow, charBody);
      actors.addChild(char);

      // The staff — each at their post, each clickable.
      const staffFigs: Array<{ member: StaffMember; fig: Figure }> = [];
      for (const member of STAFF) {
        const fig = placePerson(
          personTex(member.id, member.palette),
          shadowTex,
          member.anchor,
          member.facing,
        );
        fig.body.eventMode = "static";
        fig.body.cursor = "pointer";
        hotspots.push({ sprite: fig.body, stationId: member.stationId });
        actors.addChild(fig.root);
        staffFigs.push({ member, fig });
      }

      // Customers who stay put.
      for (const c of STILL_CUSTOMERS) {
        actors.addChild(placePerson(personTex(c.key, c.palette), shadowTex, c.cell, c.facing).root);
      }

      // Customers who come and go.
      const walkers: Walker[] = WALKING_CUSTOMERS.map((c) => {
        const fig = placePerson(personTex(c.key, c.palette), shadowTex, c.stops[0], "N");
        fig.root.visible = false;
        actors.addChild(fig.root);
        const start = mapToWorld(c.stops[0].x, c.stops[0].y);
        return {
          fig,
          stops: c.stops,
          stop: 0,
          path: [],
          pos: { x: start.x, y: start.y },
          wait: c.delayS,
          facing: "N",
          stepClock: 0,
        };
      });

      const pathLine = new Graphics();
      world.addChild(pathLine);

      const guideArrow = new Graphics();
      world.addChild(guideArrow);
      let guideAt: string | null = null;
      let guideBaseY = 0;
      const placeGuide = () => {
        const id = useRoomStore.getState().guideStation;
        if (id === guideAt) return;
        guideAt = id;
        guideRing.clear();
        guideArrow.clear();
        const station = id ? stationById(id) : undefined;
        if (!station) return;
        const w = mapToWorld(station.cell.x, station.cell.y);
        guideRing.position.set(w.x, w.y);
        guideRing
          .ellipse(0, 0, 26, 13)
          .fill({ color: BANK_PALETTE.next, alpha: 0.18 })
          .ellipse(0, 0, 26, 13)
          .stroke({ color: BANK_PALETTE.next, width: 2.5, alpha: 0.9 });
        guideBaseY = w.y - GUIDE_ARROW_Y;
        guideArrow.position.set(w.x, guideBaseY);
        guideArrow
          .poly([-9, -8, 9, -8, 0, 4])
          .fill({ color: BANK_PALETTE.next })
          .stroke({ color: 0xffffff, width: 1.5 });
      };
      placeGuide();

      // The spotlight (spotlight.ts): one dark sheet over the room with the light
      // rubbed out of it, and an arrow at the edge while the place is out of view.
      // The sheet needs its own layer (the filter) or it would rub out the room too.
      const lightTex = bakeLightTexture();
      baked.push(lightTex);
      const darkness = new Container();
      darkness.eventMode = "none";
      darkness.visible = false;
      const darkLayer = new AlphaFilter({ alpha: 0 });
      darkness.filters = [darkLayer];
      const sheet = new Sprite(Texture.WHITE);
      sheet.tint = SPOT_DARK;
      const light = () => {
        const s = new Sprite(lightTex);
        s.anchor.set(0.5);
        s.blendMode = "erase";
        return s;
      };
      const placeLight = light();
      const ownLight = light();
      ownLight.alpha = OWN_LIGHT;
      darkness.addChild(sheet, placeLight, ownLight);
      const edge = drawEdgeArrow(BANK_PALETTE.next, 0xffffff);
      root.addChild(darkness, edge);
      let spot = spotlightOff();

      // Rosa, on her tour: she walks to a spot beside the next stop's marker
      // and waits there facing it; when the tour ends she walks back to her desk.
      const rosa = staffFigs.find((f) => f.member.id === "rosa");
      const rosaHome: Cell | null = rosa ? { ...rosa.member.anchor } : null;
      let rosaPos = rosaHome ? mapToWorld(rosaHome.x, rosaHome.y) : { x: 0, y: 0 };
      let rosaPath: Cell[] = [];
      let rosaFor: string | null = null;
      let rosaLook: Cell | null = null;
      let rosaStep = 0;
      const besideStation = (stationId: string, from: Cell): Cell | null => {
        const c = stationById(stationId)?.cell;
        if (!c) return null;
        const around = [
          { x: c.x + 1, y: c.y },
          { x: c.x - 1, y: c.y },
          { x: c.x, y: c.y + 1 },
          { x: c.x, y: c.y - 1 },
          { x: c.x + 1, y: c.y + 1 },
          { x: c.x - 1, y: c.y + 1 },
          { x: c.x + 1, y: c.y - 1 },
          { x: c.x - 1, y: c.y - 1 },
        ].filter((o) => grid.isWalkable(o.x, o.y));
        const far = (o: Cell) => Math.abs(o.x - from.x) + Math.abs(o.y - from.y);
        around.sort((p, q) => far(p) - far(q));
        return around[0] ?? null;
      };
      const moveRosa = (dt: number) => {
        if (!rosa || !rosaHome) return;
        const goal = useRoomStore.getState().rosaGoal;
        const here = roundCell(worldToMap(rosaPos.x, rosaPos.y));
        if (goal !== rosaFor) {
          rosaFor = goal;
          const dest = goal ? besideStation(goal, here) : rosaHome;
          rosaLook = goal ? (stationById(goal)?.cell ?? null) : null;
          rosaPath = dest ? findPath(grid, here, dest).slice(1) : [];
          if (rosaPath.length === 0) {
            face(rosa.fig, rosaLook ? towards(here, rosaLook) : rosa.member.facing);
          }
        }
        if (rosaPath.length > 0) {
          const target = mapToWorld(rosaPath[0].x, rosaPath[0].y);
          const dx = target.x - rosaPos.x;
          const dy = target.y - rosaPos.y;
          const dist = Math.hypot(dx, dy);
          const step = ROSA_SPEED * dt;
          if (dist <= step) {
            rosaPos = { x: target.x, y: target.y };
            rosaPath.shift();
          } else {
            rosaPos = { x: rosaPos.x + (dx / dist) * step, y: rosaPos.y + (dy / dist) * step };
          }
          const mdx = dx / TILE_W + dy / TILE_H;
          const mdy = dy / TILE_H - dx / TILE_W;
          const dir: Cardinal =
            Math.abs(mdx) >= Math.abs(mdy) ? (mdx > 0 ? "E" : "W") : mdy > 0 ? "S" : "N";
          rosaStep += dt;
          face(rosa.fig, dir, rosa.fig.tex.walk[dir][Math.floor(rosaStep / (STEP_S * 1.3)) % 2]);
          if (rosaPath.length === 0) {
            const at = roundCell(worldToMap(rosaPos.x, rosaPos.y));
            face(rosa.fig, rosaLook ? towards(at, rosaLook) : rosa.member.facing);
          }
        }
        const rc = roundCell(worldToMap(rosaPos.x, rosaPos.y));
        rosa.fig.root.position.set(rosaPos.x, rosaPos.y);
        rosa.fig.root.zIndex = rc.x + rc.y + Z_PLAYER - 0.05;
      };
      /** Rosa is away from her desk, or on her way: she isn't looking up from it. */
      const rosaOut = () => useRoomStore.getState().rosaGoal !== null || rosaPath.length > 0;

      // ── Input ───────────────────────────────────────────────────────────────
      const walkToCell = (goal: Cell): boolean => {
        if (!grid.isWalkable(goal.x, goal.y)) return false;
        const path = findPath(grid, curCell, goal);
        if (path.length <= 1) return false;
        pathTargets = path.slice(1);
        drawPathPreview(pathLine, pathTargets);
        return true;
      };

      const onStageDown = (e: FederatedPointerEvent) => {
        if (useRoomStore.getState().inputLocked) return;
        const local = world.toLocal(e.global);
        walkToCell(roundCell(worldToMap(local.x, local.y)));
      };
      app.stage.on("pointerdown", onStageDown);

      // Clicking a prop or a person walks you to its station; clicking it once
      // you are there does what E does — the same guarded path in the store.
      const onHotspot = (stationId: string) => (e: FederatedPointerEvent) => {
        e.stopPropagation();
        if (useRoomStore.getState().inputLocked) return;
        if (useRoomStore.getState().nearStationId === stationId) {
          actHere();
          return;
        }
        const station = stationById(stationId);
        if (!station || walkToCell(station.cell)) return;
        actHere();
      };
      for (const h of hotspots) h.sprite.on("pointerdown", onHotspot(h.stationId));

      unsubscribe.push(
        useRoomStore.subscribe((st) => {
          if (destroyed || !st.walkTo) return;
          const goal = st.walkTo;
          useRoomStore.getState().setWalkTo(null);
          walkToCell(goal);
        }),
      );

      // The queue screen follows the store.
      const showQueue = () => {
        const q = useRoomStore.getState().queue;
        serving.text =
          q.calledTo !== null
            ? `${ticketLabel(q.serving, q.service)}  →  WINDOW ${q.calledTo}`
            : `NOW SERVING  ${ticketLabel(q.serving, q.service)}`;
      };
      showQueue();
      unsubscribe.push(
        useRoomStore.subscribe((st, prev) => {
          if (!destroyed && st.queue !== prev.queue) showQueue();
        }),
      );

      // ── Ticker ──────────────────────────────────────────────────────────────
      let stepClock = 0;
      let lastStepFrame = 0;
      let elapsed = 0;
      /** How far down onto the bench you are: 0 standing, 1 sitting. */
      let sit = 0;
      const seatCell = mapToWorld(SEAT.x, SEAT.y);
      const seatAt = { x: seatCell.x, y: seatCell.y - SEAT_HEIGHT };
      const usesWheelchair = paletteFor(currentIdentity(), "casual").wheelchair === true;
      let lastW = 0;
      let lastH = 0;
      // Shot close, and it follows you (framework/interior/camera.ts).
      const cam = newCamera();

      const moveWalker = (w: Walker, dt: number) => {
        if (w.wait > 0) {
          w.wait -= dt;
          if (w.wait <= 0 && !w.fig.root.visible) {
            // Arriving through the door.
            w.fig.root.visible = true;
            w.fig.root.alpha = 0;
          }
          return;
        }
        if (w.fig.root.alpha < 1) w.fig.root.alpha = Math.min(1, w.fig.root.alpha + dt * 2);

        if (w.path.length === 0) {
          // At a stop. The last one is the door: leave, and come back later.
          if (w.stop === w.stops.length - 1) {
            w.fig.root.visible = false;
            w.stop = 0;
            const s = mapToWorld(w.stops[0].x, w.stops[0].y);
            w.pos = { x: s.x, y: s.y };
            w.wait = 6 + Math.random() * 8;
            return;
          }
          const here = w.stops[w.stop];
          const next = w.stops[w.stop + 1];
          w.stop += 1;
          w.path = findPath(grid, here, next).slice(1);
          return;
        }

        const target = mapToWorld(w.path[0].x, w.path[0].y);
        const dx = target.x - w.pos.x;
        const dy = target.y - w.pos.y;
        const dist = Math.hypot(dx, dy);
        const step = CUSTOMER_SPEED * dt;
        if (dist <= step) {
          w.pos = { x: target.x, y: target.y };
          w.path.shift();
          if (w.path.length === 0) {
            // Arrived at an errand: stand a while, facing whatever it is.
            w.wait = w.stop === w.stops.length - 1 ? 0.6 : 2.5 + Math.random() * 3;
            face(w.fig, w.facing);
          }
        } else {
          w.pos.x += (dx / dist) * step;
          w.pos.y += (dy / dist) * step;
          const mdx = dx / TILE_W + dy / TILE_H;
          const mdy = dy / TILE_H - dx / TILE_W;
          w.facing = Math.abs(mdx) >= Math.abs(mdy) ? (mdx > 0 ? "E" : "W") : mdy > 0 ? "S" : "N";
          w.stepClock += dt;
          const frame = Math.floor(w.stepClock / (STEP_S * 1.4)) % 2;
          face(w.fig, w.facing, w.fig.tex.walk[w.facing][frame]);
        }
        const cell = roundCell(worldToMap(w.pos.x, w.pos.y));
        w.fig.root.position.set(w.pos.x, w.pos.y);
        w.fig.root.zIndex = cell.x + cell.y + Z_PLAYER - 0.05;
      };

      const tick = (ticker: { deltaMS: number }) => {
        if (destroyed) return;
        const dt = Math.min(ticker.deltaMS / 1000, 0.1);
        elapsed += dt;
        const locked = useRoomStore.getState().inputLocked;
        const prevX = charPixel.x;
        const prevY = charPixel.y;

        let dx = 0;
        let dy = 0;
        if (!locked) {
          if (keys.has("d") || keys.has("arrowright")) dx += 1;
          if (keys.has("a") || keys.has("arrowleft")) dx -= 1;
          if (keys.has("s") || keys.has("arrowdown")) dy += 1;
          if (keys.has("w") || keys.has("arrowup")) dy -= 1;
        }

        // Setting off in any direction gets you up off the bench.
        const wasSeated = useRoomStore.getState().seated;
        if (wasSeated && !locked && (dx !== 0 || dy !== 0 || pathTargets.length > 0))
          useRoomStore.getState().setSeated(false);
        const seated = useRoomStore.getState().seated;

        if (dx !== 0 || dy !== 0) {
          pathTargets = [];
          pathLine.clear();
          const len = Math.hypot(dx, dy);
          const step = WALK_SPEED * dt;
          const nx = charPixel.x + (dx / len) * step;
          const ny = charPixel.y + (dy / len) * step;
          if (walkableAt(nx, charPixel.y)) charPixel.x = nx;
          if (walkableAt(charPixel.x, ny)) charPixel.y = ny;
        } else if (pathTargets.length > 0 && !locked) {
          const next = pathTargets[0];
          const target = mapToWorld(next.x, next.y);
          const ddx = target.x - charPixel.x;
          const ddy = target.y - charPixel.y;
          const dist = Math.hypot(ddx, ddy);
          const step = WALK_SPEED * dt;
          if (dist <= step) {
            charPixel = target;
            pathTargets.shift();
            drawPathPreview(pathLine, pathTargets);
          } else {
            charPixel.x += (ddx / dist) * step;
            charPixel.y += (ddy / dist) * step;
          }
        }

        const movedX = charPixel.x - prevX;
        const movedY = charPixel.y - prevY;
        if (movedX !== 0 || movedY !== 0) {
          const mdx = movedX / TILE_W + movedY / TILE_H;
          const mdy = movedY / TILE_H - movedX / TILE_W;
          facing = Math.abs(mdx) >= Math.abs(mdy) ? (mdx > 0 ? "E" : "W") : mdy > 0 ? "S" : "N";
          stepClock += dt;
          const stepFrame = Math.floor(stepClock / STEP_S) % 2;
          if (stepFrame !== lastStepFrame) {
            lastStepFrame = stepFrame;
            audio.play(stepFrame === 0 ? "step_hard_1" : "step_hard_2", {
              volume: 0.3,
              rate: 0.94 + Math.random() * 0.12,
            });
          }
          charBody.texture = playerTex.walk[facing][stepFrame];
          charBody.position.y = reduced
            ? 0
            : -Math.abs(Math.sin((stepClock * Math.PI) / STEP_S)) * 2.5;
          charBody.scale.y = 1;
        } else {
          stepClock = 0;
          charBody.texture = playerTex.idle[facing];
          charBody.position.y = 0;
          charBody.scale.y = reduced ? 1 : 1 + 0.012 * Math.sin(elapsed * 2);
        }
        charBody.scale.x = facing === "W" ? -1 : 1;

        // Down onto the bench, or up off it. The cell you stand on never changes:
        // only the figure moves, so everything about where you are still holds.
        const toSeat = seated && !usesWheelchair ? 1 : 0;
        sit = reduced ? toSeat : sit + (toSeat - sit) * Math.min(1, dt * 12);
        if (Math.abs(toSeat - sit) < 0.01) sit = toSeat;
        if (seated) facing = "S";
        if (sit > 0) {
          charBody.scale.y *= 1 - 0.18 * sit;
          charShadow.alpha = 1 - sit;
        } else charShadow.alpha = 1;

        const cell = roundCell(worldToMap(charPixel.x, charPixel.y));
        char.position.set(
          charPixel.x + (seatAt.x - charPixel.x) * sit,
          charPixel.y + (seatAt.y - charPixel.y) * sit,
        );
        char.zIndex = cell.x + cell.y + Z_PLAYER;

        if (cell.x !== curCell.x || cell.y !== curCell.y) {
          curCell = cell;
          store.setCharCell(curCell);
          store.setNearExit(exitNear(curCell));
          store.setNearStation(stationNear(curCell)?.id ?? null);

          // Staff look up when you come close, and go back to work when you leave.
          for (const { member, fig } of staffFigs) {
            if (member.id === "rosa" && rosaOut()) continue;
            const near =
              Math.abs(cell.x - member.anchor.x) + Math.abs(cell.y - member.anchor.y) <=
              NOTICE_RANGE;
            face(fig, near ? towards(member.anchor, cell) : member.facing);
          }
        }

        if (!reduced) for (const w of walkers) moveWalker(w, dt);
        moveRosa(reduced ? 10 : dt);

        // The guide marker breathes, and dims once you are standing at it.
        placeGuide();
        if (guideAt) {
          const there = useRoomStore.getState().nearStationId === guideAt;
          const pulse = reduced ? 1 : 1 + 0.08 * Math.sin(elapsed * 3.2);
          guideRing.scale.set(pulse);
          guideRing.alpha = there ? 0.35 : 1;
          guideArrow.alpha = there ? 0 : 1;
          guideArrow.position.y = guideBaseY + (reduced ? 0 : Math.sin(elapsed * 3.2) * 4);
        }

        const sw = app.screen.width;
        const sh = app.screen.height;
        if (sw !== lastW || sh !== lastH) {
          lastW = sw;
          lastH = sh;
          backdrop.width = sw;
          backdrop.height = sh;
        }

        const room = useRoomStore.getState();
        spot = stepSpotlight(
          spot,
          {
            task: room.guideTask,
            arrived: room.guideStation !== null && room.nearStationId === room.guideStation,
            // Nor under the roadmap, which covers half of it.
            locked: room.inputLocked || room.roadmap !== null,
            moving: movedX !== 0 || movedY !== 0,
            reduced,
          },
          dt,
        );
        const area = room.guideStation ? spotArea(room.guideStation) : null;

        // A new task: a look over at where it happens. Otherwise it follows you.
        followCamera(
          cam,
          spot.looking && area ? area : charPixel,
          ROOM_BOUNDS,
          { w: sw, h: sh },
          dt,
          { cut: reduced, ease: spot.looking ? CAMERA_LOOK_EASE : undefined },
        );
        const zoom = cam.zoom;
        const offset = cameraOffset(cam, { w: sw, h: sh });
        world.scale.set(zoom);
        world.position.set(offset.x, offset.y);

        darkness.visible = spot.dark > 0;
        const onScreen = (p: { x: number; y: number }) => ({
          x: world.position.x + p.x * zoom,
          y: world.position.y + p.y * zoom,
        });
        if (darkness.visible) {
          darkLayer.alpha = spot.dark;
          sheet.width = sw;
          sheet.height = sh;
          // With nowhere to light (the task is done), the pool fades where it was.
          if (area) {
            const p = onScreen(area);
            placeLight.position.set(p.x, p.y);
            placeLight.width = area.rx * 2 * zoom;
            placeLight.height = area.ry * 2 * zoom;
          }
          const you = onScreen(charPixel);
          ownLight.position.set(you.x, you.y - 20 * zoom);
          ownLight.width = ownLight.height = OWN_LIGHT_R * 2 * zoom;
        }
        const arrow =
          area &&
          spot.phase !== "off" &&
          spot.phase !== "settle" &&
          !room.inputLocked &&
          !room.roadmap
            ? edgeArrow(onScreen(area), { w: sw, h: sh }, room.tour ? TOUR_BUBBLE_H : 0)
            : null;
        edge.visible = arrow !== null && !spot.looking;
        if (arrow) {
          edge.position.set(arrow.x, arrow.y);
          edge.rotation = arrow.angle;
          edge.scale.set(reduced ? 1 : 1 + 0.08 * Math.sin(elapsed * 3.2));
        }
      };
      app.ticker.add(tick);

      detach = () => {
        app.ticker.remove(tick);
        app.stage.off("pointerdown", onStageDown);
        for (const h of hotspots) h.sprite.removeAllListeners();
        app.stage.removeChild(root);
        root.destroy({ children: true });
        destroyTextures(baked);
        baked = [];
        host.showWorld();
      };

      store.setNearExit(exitNear(curCell));
      store.setNearStation(stationNear(curCell)?.id ?? null);
      audio.preload(["step_hard_1", "step_hard_2"]);

      if (destroyed) {
        detach();
        detach = null;
        return;
      }
      onReady?.();
    })().catch((err) => {
      detach?.();
      detach = null;
      console.error("Bank: the room failed to build", err);
    });

    return () => {
      destroyed = true;
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      for (const u of unsubscribe) u();
      unsubscribe = [];
      detach?.();
      detach = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

/** A quiet brand-blue trail to the click target. */
function drawPathPreview(line: Graphics, targets: Cell[]): void {
  line.clear();
  if (targets.length === 0) return;
  for (const t of targets) {
    const w = mapToWorld(t.x, t.y);
    line.circle(w.x, w.y, 3).fill({ color: BANK_PALETTE.brand, alpha: 0.55 });
  }
  const end = targets[targets.length - 1];
  const w = mapToWorld(end.x, end.y);
  line.ellipse(w.x, w.y, 16, 8).stroke({ color: BANK_PALETTE.brand, width: 2, alpha: 0.85 });
}
