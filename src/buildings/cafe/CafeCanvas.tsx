// The Café room's renderer — the building's single Pixi↔React seam. React never
// re-renders the room; the ticker reads and writes `cafeStore` and the DOM shell
// reads the same store through selectors (PRD §12.2, mirroring CityCanvas).
//
// It does NOT own a PIXI.Application. Two Applications alive at once breaks Pixi
// v8: the second renderer's mere existence corrupts the city's batcher, the city
// throws out of its own ticker listener, and its RAF loop never reschedules — so
// the street never comes back. Verified with an empty second Application and no
// textures at all. Instead we borrow the city's renderer through the framework's
// interior stage, hide its layers, and give everything back on the way out.
//
// The camera is the bank's (framework/interior/camera.ts): close, following you,
// stopping at the walls. The room used to be framed whole, which kept everyone
// in it small and left the people you were talking to under the card.
import { useEffect } from "react";
import { Container, Graphics, Sprite, Texture, type FederatedPointerEvent } from "pixi.js";
import { TILE_H, TILE_W, mapToWorld, roundCell, worldToMap } from "@/lib/iso";
import { findPath, type Cell } from "@/lib/pathfinding";
import { prefersReducedMotion } from "@/lib/motion";
import { audio } from "@/framework/audio/audioManager";
import { whenInteriorHost, type InteriorHost } from "@/framework/building/interiorStage";
import {
  bakePersonTextures,
  bakeShadowTexture,
  destroyTextures,
  type PersonTextures,
} from "@/world/characterArt";
import { playerOutfitFor, type PlayerOutfit } from "@/ui/characters";
import { currentIdentity, paletteFor } from "@/framework/player/identity";
import type { Cardinal } from "@/world/assets";
import {
  CAMERA_LOOK_EASE,
  cameraOffset,
  edgeArrow,
  followCamera,
  newCamera,
  noLook,
  stepLook,
  type Bounds,
} from "@/framework/interior/camera";
import { drawEdgeArrow } from "@/framework/interior/edgeArrow";
import { loadCafeAssets } from "./assets";
import { createSteam } from "./steam";
import { CAFE_PALETTE, bakeCafeTextures } from "./props";
import { Z_PLAYER, buildFloor, buildFurniture } from "./scene";
import {
  GATES,
  ROOM_H,
  ROOM_W,
  SPAWN,
  STATIONS,
  EXIT,
  exitNear,
  gateNear,
  makeRoomGrid,
  type GateId,
} from "./room";
import { awaitsHost, readyAtStation, toggleFlap, useRoomStore } from "./roomStore";
import { createHostMarker } from "./hostMarker";
import { outranks, stageById } from "./journey";
import { createTeardown } from "./teardown";
import { CAST, castById, castFor, castNear, facingFrom, type CastId } from "./cast";
import {
  currentItem,
  currentScene,
  currentStage,
  currentUnit,
  disputeIsOn,
  truckNow,
  useJourneyStore,
} from "./journeyStore";
import { stepWith } from "@/framework/city/foodTruck";
import { PRIYA_WAITS } from "./truckLevel";
import { createCast } from "./castView";
import { CREW, CREW_IDS, CREW_OFF_TILL } from "./crew";
import { interviewLight, type Light } from "./light";
import { createCustomers } from "./customersView";
import { createWalkIn } from "./walkInView";
import { person, planFor, servesAtTill, stillFor, walkInCast, walkInNow } from "./counterShift";
import { createPosted } from "./postedView";
import {
  CANDIDATES_HERE,
  CANDIDATE_COUNT,
  candidatePerson,
  candidatePosts,
  speakingNow,
} from "./candidates";
import { markerName, placesFor, postsFor, useDispute } from "./dispute";
import { createSchedule } from "./ambient";
import { createPigeon } from "./pigeon";

const WALK_SPEED = 175; // px/sec — the city's pace, so indoors feels like outdoors
const STEP_S = 0.18; // seconds per walk-cycle frame
const FLAP_SWING_S = 0.25;
/** How long a single ambient steam beat keeps the group head puffing. */
const STEAM_BURST_S = 2.6;
/** How long the grinder shakes the machine. Matches ambient.ts's duck window. */
const GRIND_S = 1.5;
/**
 * How far the camera may go, in world pixels: the wall ring, the height of the
 * back wall, and a little under the near sill, where the "Go to" row sits.
 */
const ROOM_BOUNDS: Bounds = {
  left: mapToWorld(0, ROOM_H - 1).x - TILE_W / 2 - 24,
  right: mapToWorld(ROOM_W - 1, 0).x + TILE_W / 2 + 24,
  top: mapToWorld(0, 0).y - TILE_H / 2 - 110,
  bottom: mapToWorld(ROOM_W - 1, ROOM_H - 1).y + TILE_H / 2 + 60,
};
/** What a conversation covers at the bottom of the screen (Sheet.tsx: 56vh, up to 30rem). */
const sheetCovers = (h: number) => Math.min(h * 0.56, 480) + 20;
/** The marker's tag floats this far over the feet it belongs to. */
const TAG_LIFT = 50;
const MOVE_KEYS = new Set(["w", "a", "s", "d", "arrowup", "arrowleft", "arrowdown", "arrowright"]);

export function CafeCanvas({
  onReady,
  onError,
}: {
  onReady?: () => void;
  /**
   * The build failed and everything borrowed from the city has been given back.
   * The shell should leave the building — there is no room to stand in.
   */
  onError?: (err: unknown) => void;
}) {
  useEffect(() => {
    let destroyed = false;
    let baked: Texture[] = [];
    let unsubscribe: (() => void) | null = null;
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

    // The collision grid is a pure function of which gates are open, so opening
    // the flap is literally "rebuild the grid" — pathing needs no special case.
    const openGates = new Set<GateId>();
    let grid = makeRoomGrid(openGates);

    let curCell: Cell = { ...SPAWN };
    let charPixel = mapToWorld(SPAWN.x, SPAWN.y);
    let pathTargets: Cell[] = [];
    let facing: Cardinal = "N"; // you come in through the door, facing the room

    const walkableAt = (px: number, py: number) => {
      const c = roundCell(worldToMap(px, py));
      return grid.isWalkable(c.x, c.y);
    };

    (async () => {
      const host: InteriorHost = await whenInteriorHost();
      if (destroyed) return;

      // Sprite-backed props need their bundle in Pixi's cache before we bake.
      await loadCafeAssets();
      if (destroyed) return;

      const { app } = host;

      // Armed empty, before the city has been touched, and grown as each thing
      // is borrowed. Assembling it at the end instead is the frozen-city defect:
      // the bake below can throw, and a throw with no teardown yet leaves the
      // street hidden for the rest of the session with the player inside a
      // building they cannot leave (teardown.ts).
      const borrowed = createTeardown();
      detach = () => borrowed.run();

      host.hideWorld();
      borrowed.onUndo(() => host.showWorld());

      // Recorded before the first bake so a bake that throws half-way through
      // still frees the textures it managed to make.
      borrowed.onUndo(() => {
        destroyTextures(baked);
        baked = [];
      });

      // Our own root on the city's stage. `backdrop` is screen-space — the room
      // is a diamond, and without it the city's green sky shows through the
      // corners; `world` carries the room and takes the camera's transform.
      const root = new Container();
      const backdrop = new Sprite(Texture.WHITE);
      backdrop.tint = CAFE_PALETTE.void;
      const world = new Container();
      // The season's light (light.ts): two screen-space quads over the finished
      // frame — one multiplied for the grade, one added for the warmth. Doing it
      // here rather than as a second light source in the bake means the week can
      // change in 1.2 seconds without re-baking a single prop.
      const grade = new Sprite(Texture.WHITE);
      grade.blendMode = "multiply";
      const glow = new Sprite(Texture.WHITE);
      glow.blendMode = "add";
      glow.tint = CAFE_PALETTE.lamp;
      // Points at the next place while it is out of view.
      const edge = drawEdgeArrow(CAFE_PALETTE.brass, CAFE_PALETTE.espresso);
      root.addChild(backdrop, world, grade, glow, edge);
      app.stage.addChild(root);
      borrowed.onUndo(() => {
        app.stage.removeChild(root);
        root.destroy({ children: true });
      });

      const tex = bakeCafeTextures(app.renderer);
      baked.push(...tex.all);
      world.addChild(buildFloor());

      const { root: actors, flap, machine: machineSprite } = buildFurniture(tex);
      world.addChild(actors);

      // Steam off the espresso machine. Sits on the machine's own cell, lifted
      // to the top of its body so the wisp starts at the group head.
      const machine = mapToWorld(4, 0);
      const steam = createSteam({ x: machine.x - 14, y: machine.y - 46 }, reduced);
      steam.view.zIndex = 4 + 0 + 0.3;
      actors.addChild(steam.view);
      // And off the griddle on the live counter, which is always cooking
      // something — the kitchen in view is the point of a live counter.
      const griddle = mapToWorld(9, 2);
      const kitchenSteam = createSteam({ x: griddle.x, y: griddle.y - 50 }, reduced);
      kitchenSteam.view.zIndex = 9 + 2 + 0.3;
      actors.addChild(kitchenSteam.view);

      // ── The player ──────────────────────────────────────────────────────────
      // Same procedural rig as the street, so it is recognisably you indoors —
      // dressed for the job: your own clothes as a candidate, the house uniform
      // on the counter, a suit once the branch is yours (ui/characters.ts).
      // Each outfit is baked the first time it is worn.
      const outfitTex = new Map<PlayerOutfit, PersonTextures>();
      const texFor = (outfit: PlayerOutfit): PersonTextures => {
        let t = outfitTex.get(outfit);
        if (!t) {
          t = bakePersonTextures(app.renderer, paletteFor(currentIdentity(), outfit));
          baked.push(...t.all);
          outfitTex.set(outfit, t);
        }
        return t;
      };
      let playerTex = texFor(playerOutfitFor(useJourneyStore.getState().role));
      let lastRole = useJourneyStore.getState().role;
      const shadowTex = bakeShadowTexture(app.renderer);
      baked.push(shadowTex);

      const char = new Container();
      const charShadow = new Sprite(shadowTex);
      charShadow.anchor.set(0.5, 0.5);
      charShadow.position.set(0, 1);
      const charBody = new Sprite(playerTex.idle.N);
      charBody.anchor.set(0.5, 1);
      char.addChild(charShadow, charBody);
      actors.addChild(char);

      // ── The cast ────────────────────────────────────────────────────────────
      // Added to the same sorted container as the furniture and the player, so
      // Priya passes behind the counter and Marcus sits in front of his table
      // without any of it being special-cased.
      // Everyone who can appear this season is baked once — six palettes over
      // one rig, which is cheap — and who is actually in the room is a per-frame
      // question the world state and the live mission answer between them.
      const cast = createCast(app.renderer, CAST, reduced, actors);

      // Whoever the current stage is waiting on — Owen for the interview,
      // Priya for a shift at the counter — gets a name tag floating over them.
      const marker = createHostMarker(reduced);
      actors.addChild(marker.view);
      baked.push(...cast.textures);
      // Regulars who come in through the door to you during a stage are kept
      // out of their usual places for it, so nobody is in the room twice.
      const NOBODY: ReadonlySet<string> = new Set();
      const presentNow = () => {
        const { role, stageId } = useJourneyStore.getState();
        const stage = stageById(stageId);
        const away = walkInCast(stage);
        return new Set<string>(castFor(role).filter((id) => !away.has(id)));
      };

      // The rest of the shift: somebody on the till and a cook on the live
      // counter, in the same uniform as Priya. Drawn like the cast, but never
      // asked who is near — nobody here talks to them.
      const crew = createCast(app.renderer, CREW, reduced, actors);
      baked.push(...crew.textures);

      // ── The room's population ───────────────────────────────────────────────
      // Unnamed, never an objective, and the reason the café reads as a café
      // when nothing is being asked of you (PRD §5.7).
      const customers = createCustomers(app.renderer, reduced, actors);
      // It bakes people onto chairs as they sit, so its list is read at the end.
      borrowed.onUndo(() => destroyTextures(customers.textures));
      // Whoever is coming up to the till on your shift. Bakes as people arrive,
      // so its textures are freed on their own.
      const walkIn = createWalkIn(app.renderer, reduced, actors);
      borrowed.onUndo(() => destroyTextures(walkIn.textures));
      // Tomas and Dev, while they are having it out (dispute.ts).
      const posted = createPosted(
        app.renderer,
        reduced,
        actors,
        (id) => person(id) ?? candidatePerson(id),
      );
      /** Seconds since you asked the candidates in, while they are wanted. */
      let interviewing = 0;
      borrowed.onUndo(() => destroyTextures(posted.textures));
      // The bell, and the street coming in with it for a moment. `ui_open` is a
      // stand-in: the Café's own sound names are a closed union in the framework
      // and are filed to the maintainer (PRD §20.7), so the beat ships on a
      // borrowed sound rather than not at all.
      const ringBell = () => audio.play("cafe_bell", { volume: 0.55 });
      // Not every order rings the till — a till on every sale is a slot machine.
      const ringTill = () => {
        if (Math.random() < 0.35) audio.play("cafe_till", { volume: 0.5 });
      };

      // ── The ambient layer ───────────────────────────────────────────────────
      // §6's beat table, scheduled in ambient.ts and played here, with the
      // Café's own sounds (framework/audio/synth.ts): the steamer, the grinder,
      // a cup on a saucer.
      const beats = createSchedule(reduced);
      const pigeonAt = mapToWorld(10, 0);
      const pigeon = createPigeon({ x: pigeonAt.x, y: pigeonAt.y - 24 }, reduced);
      pigeon.view.zIndex = 10 + 0 + 0.4;
      actors.addChild(pigeon.view);
      // Seconds of grinder shudder still to play on the hero prop, and where it
      // sits when nothing is shaking it.
      let grind = 0;
      const machineBaseX = machineSprite?.position.x ?? 0;
      // Seconds of steam still to come off the group head. §6 gives the machine
      // "a short particle puff", not a permanent plume.
      let steamFor = 0;

      const pathLine = new Graphics();
      world.addChild(pathLine);

      // ── Input ───────────────────────────────────────────────────────────────
      // The flap stops its own click from reaching the stage, or lifting it would
      // also order the player to walk into the counter.
      flap.hit.on("pointerdown", (e: FederatedPointerEvent) => {
        e.stopPropagation();
        if (useRoomStore.getState().inputLocked) return;
        toggleFlap();
      });

      // The city has its own stage listener; it no-ops the whole time a venue is
      // open because the world's `inputLocked` is set. Ours comes off by name.
      const onStageDown = (e: FederatedPointerEvent) => {
        if (useRoomStore.getState().inputLocked) return;
        const local = world.toLocal(e.global);
        const goal = roundCell(worldToMap(local.x, local.y));
        if (!grid.isWalkable(goal.x, goal.y)) return;
        const path = findPath(grid, curCell, goal);
        if (path.length <= 1) return;
        pathTargets = path.slice(1);
        drawPathPreview(pathLine, pathTargets);
      };
      app.stage.on("pointerdown", onStageDown);
      borrowed.onUndo(() => app.stage.off("pointerdown", onStageDown));

      // ── The flap, reacting to the store ─────────────────────────────────────
      let flapTarget = 0;
      let flapOpenness = 0;
      unsubscribe = useRoomStore.subscribe((s, prev) => {
        if (destroyed || s.flapOpen === prev.flapOpen) return;
        if (s.flapOpen) openGates.add(GATES[0].id);
        else openGates.delete(GATES[0].id);
        grid = makeRoomGrid(openGates);
        // A queued path may now be stale in either direction — drop it rather
        // than let the player walk through a flap that just came down.
        pathTargets = [];
        pathLine.clear();
        flapTarget = s.flapOpen ? 1 : 0;
        if (reduced) {
          flapOpenness = flapTarget;
          flap.setOpen(flapOpenness);
        }
      });

      // ── Ticker ──────────────────────────────────────────────────────────────
      let stepClock = 0;
      let lastStepFrame = 0;
      let elapsed = 0;
      let lastW = 0;
      let lastH = 0;
      const cam = newCamera();
      let look = noLook();

      // ── The light ───────────────────────────────────────────────────────────
      // One light for the sitting. It used to cross-fade between nine weeks as
      // the season moved under the player; an interview happens in one morning,
      // so it is set once and the fade machinery goes with the season.
      const shown: Light = interviewLight();
      grade.tint = shown.tint;
      grade.alpha = shown.grade;
      glow.alpha = shown.glow;

      /** Whoever you are talking to, so the camera can keep the two of you in view. */
      const youAreWith = (): { x: number; y: number } | null => {
        const { speakingToId, acceptedStageId } = useRoomStore.getState();
        const { stageId } = useJourneyStore.getState();
        const stage = stageById(stageId);
        const on = acceptedStageId === stageId;
        const visitor = on ? planFor(stage)?.serveAt : undefined;
        const talk = on && disputeIsOn() ? useDispute.getState().talk : null;
        // The truck level, where Priya has the coffees for you at the pickup.
        const withPriya =
          on && truckNow() !== null && stepWith(useJourneyStore.getState()) === "priya";
        const at = speakingToId
          ? cast.pixelOf(speakingToId)
          : talk
            ? posted.pixelOf(talk === "row" || talk === "together" ? "crew_kitchen" : talk)
            : withPriya
              ? posted.pixelOf("priya")
              : visitor
                ? mapToWorld(visitor.x, visitor.y)
                : on && stage?.hostNpc
                  ? cast.pixelOf(stage.hostNpc)
                  : null;
        // Somebody across the room is not somebody you are standing with.
        const near = at && Math.hypot(at.x - charPixel.x, at.y - charPixel.y) < TILE_W * 3;
        return near ? at : null;
      };

      const tick = (ticker: { deltaMS: number }) => {
        if (destroyed) return;
        const dt = ticker.deltaMS / 1000;
        elapsed += dt;
        const locked = useRoomStore.getState().inputLocked;

        // A station button asking the room to walk somewhere. Polled rather than
        // subscribed: the ticker is already reading this store every frame, and a
        // re-entrant setState inside a subscriber is a needless puzzle.
        const want = useRoomStore.getState().walkTo;
        if (want) {
          store.setWalkTo(null);
          const path = findPath(grid, curCell, want);
          if (path.length > 1) {
            pathTargets = path.slice(1);
            drawPathPreview(pathLine, pathTargets);
          } else if (path.length === 0) {
            // No route at all. In this room that is always the staff zone with
            // the flap down — the pass-through is a guide entry and it is behind
            // the counter. Say so in the room's own words: a button that quietly
            // does nothing reads as broken, and it is the only signal a player
            // navigating by keyboard gets.
            store.announce(
              useRoomStore.getState().flapOpen
                ? "There's no way through to there."
                : GATES[0].closedSays,
            );
          }
        }

        // Put somewhere outright. Only the pixels move here: the cell, and all
        // that hangs off it, follow below exactly as they do for a step.
        const put = useRoomStore.getState().placeAt;
        if (put) {
          useRoomStore.setState({ placeAt: null });
          pathTargets = [];
          pathLine.clear();
          charPixel = mapToWorld(put.x, put.y);
          cam.set = false; // a cut, like the move itself
          const at = stageById(useJourneyStore.getState().stageId);
          const visitor = planFor(at)?.serveAt;
          if (visitor) facing = facingFrom(put, visitor);
          else if (at?.kind === "succession") facing = "N";
        }

        const prevX = charPixel.x;
        const prevY = charPixel.y;

        // WASD / arrows — screen-relative direct drive, overrides the click path.
        let dx = 0;
        let dy = 0;
        if (!locked) {
          if (keys.has("d") || keys.has("arrowright")) dx += 1;
          if (keys.has("a") || keys.has("arrowleft")) dx -= 1;
          if (keys.has("s") || keys.has("arrowdown")) dy += 1;
          if (keys.has("w") || keys.has("arrowup")) dy -= 1;
        }

        if (dx !== 0 || dy !== 0) {
          pathTargets = [];
          pathLine.clear();
          const len = Math.hypot(dx, dy);
          const step = WALK_SPEED * dt;
          const nx = charPixel.x + (dx / len) * step;
          const ny = charPixel.y + (dy / len) * step;
          if (walkableAt(nx, charPixel.y)) charPixel.x = nx; // per-axis slide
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

        // Facing from the dominant map-axis of this frame's motion, 2-frame
        // stride, bob — the city's convention, so the walk reads the same.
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
            // Tile indoors — always the hard-surface step.
            audio.play(stepFrame === 0 ? "step_hard_1" : "step_hard_2", {
              volume: 0.34,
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
          if (!reduced) charBody.scale.y = 1 + 0.012 * Math.sin(elapsed * 2); // breathing
        }
        charBody.scale.x = facing === "W" ? -1 : 1;
        const roleNow = useJourneyStore.getState().role;
        playerTex = texFor(playerOutfitFor(roleNow));
        // A promotion: everybody in the room looks up and reacts — a small
        // movement from each, in the same breath, the room noticing.
        if (roleNow !== lastRole) {
          if (outranks(roleNow, lastRole)) {
            for (const m of CAST) cast.nudge(m.id);
            for (const id of CREW_IDS) crew.nudge(id);
          }
          lastRole = roleNow;
        }

        char.position.set(charPixel.x, charPixel.y);
        const cell = roundCell(worldToMap(charPixel.x, charPixel.y));
        char.zIndex = cell.x + cell.y + Z_PLAYER;

        if (cell.x !== curCell.x || cell.y !== curCell.y) {
          curCell = cell;
          store.setCharCell(curCell);
          store.setNearExit(exitNear(curCell));
          store.setNearGate(gateNear(curCell)?.id ?? null);
          // The runner decides whether arriving here was an objective. Most of
          // the time it is not, and it says so by not moving.
        }

        // Every frame, not just when the player moves: the cast move too, and
        // somebody can walk up to a player who is standing still. Nadia comes in
        // at 8:05 while you are already at the counter, and if this only ran on
        // your own movement she would arrive un-speakable-to.
        store.setNearCast(castNear(curCell, cast.positions(), waitingHost())?.id ?? null);

        // ── Ambient ───────────────────────────────────────────────────────────
        // Somebody is at the machine when Priya is standing on the two cells in
        // front of it. The steam is hers, not the room's.
        const roomWorld = useRoomStore.getState().world;
        const atMachine = cast
          .positions()
          .some((p) => p.cell.y <= 1 && p.cell.x >= 3 && p.cell.x <= 5);

        for (const beat of beats.tick(dt, {
          world: roomWorld,
          seated: customers.countInside(),
          atMachine,
        })) {
          switch (beat) {
            case "steam":
              steamFor = STEAM_BURST_S;
              // Heard every other time: the puff is frequent, the hiss shouldn't be.
              if (Math.random() < 0.5) audio.play("cafe_steam", { volume: 0.5 });
              break;
            case "grinder":
              // The one beat loud enough to be used deliberately before a hard
              // line. It shakes the hero prop and holds the room for 1.5 s.
              grind = GRIND_S;
              audio.play("cafe_grind", { volume: 0.55 });
              break;
            case "cup":
              audio.play("cafe_cup", { volume: 0.45 });
              break;
            case "wipe":
              cast.nudge("priya");
              break;
            case "typing":
              cast.nudge("owen");
              break;
            case "pigeon":
              pigeon.land();
              break;
          }
        }

        if (steamFor > 0) steamFor -= dt;
        pigeon.update(dt);
        if (machineSprite) {
          // A hand-width of jitter for a beat and a half, then dead still. Any
          // longer and it stops being a grinder and becomes a fault.
          if (grind > 0) {
            grind -= dt;
            machineSprite.position.x = machineBaseX + Math.sin(elapsed * 70) * 0.9;
          } else if (machineSprite.position.x !== machineBaseX) {
            machineSprite.position.x = machineBaseX;
          }
        }

        steam.update(dt, steamFor > 0);
        kitchenSteam.update(dt, true);
        // Fed the player's cell rather than their pixels: everything the cast
        // does with it is a cell-distance question, and a cell changes ~30× less
        // often than a position does.
        // A stage worked from one spot — the till, the pass, the table: people
        // come to you there, and anyone walking over is not also at their place.
        const shift = (() => {
          const journey = useJourneyStore.getState();
          const room = useRoomStore.getState();
          const stage = stageById(journey.stageId);
          const tillShift = servesAtTill(stage);
          const on = !!planFor(stage) && room.acceptedStageId === journey.stageId;
          return {
            // On the till you take over from Sam, from the briefing on.
            tillYours:
              tillShift &&
              (room.briefedStageId === journey.stageId || room.acceptedStageId === journey.stageId),
            // Nobody new comes in off the street while customers come to you.
            // …nor while you are interviewing: the floor by your table is theirs.
            doorShut:
              (tillShift && on) ||
              (stage?.kind === "succession" && room.acceptedStageId === journey.stageId),
            due: on ? walkInNow(stage, currentUnit()) : null,
            still: on ? stillFor(stage) : NOBODY,
            dispute: on && disputeIsOn() ? useDispute.getState() : null,
            // The food truck: Priya if she is next, or the way out to it.
            truck: on && truckNow() !== null ? stepWith(journey) : null,
            // The interviews you give: the three of them, until you have chosen.
            candidates:
              stage?.kind === "succession" &&
              room.acceptedStageId === journey.stageId &&
              currentItem() !== null,
          };
        })();
        interviewing = shift.candidates ? interviewing + dt : 0;
        posted.update(
          dt,
          shift.dispute
            ? postsFor(shift.dispute.step)
            : shift.truck === "priya"
              ? [PRIYA_WAITS]
              : shift.candidates
                ? candidatePosts(
                    interviewing,
                    // Between questions nobody has the floor but you.
                    useJourneyStore.getState().consequence === null
                      ? speakingNow(currentStage(), currentScene())
                      : null,
                  )
                : [],
        );
        if (shift.candidates && posted.settled() === CANDIDATE_COUNT)
          useRoomStore.getState().setCustomerAtTill(CANDIDATES_HERE);
        // Priya keeps to the machine while the two of them fill the bar. So does
        // whoever you have been sent to: Tomas walks further than his voice
        // carries, and you would arrive beside somebody else.
        const wantedHost = waitingHost();
        const still =
          shift.dispute?.step === "row"
            ? new Set([...shift.still, "priya"])
            : wantedHost
              ? new Set([...shift.still, wantedHost])
              : shift.still;
        const busy = new Set([...walkIn.busy(), ...posted.busy()]);
        const without = (ids: ReadonlySet<string>) =>
          busy.size === 0 ? ids : new Set([...ids].filter((id) => !busy.has(id)));
        cast.update(dt, curCell, without(presentNow()), still);

        // The marker: only while a stage is waiting for you to go to its host,
        // and only when nothing else is on screen.
        const open = useRoomStore.getState().inputLocked;
        const next = ((): {
          at: { x: number; y: number; seated: boolean } | null;
          name: string;
        } | null => {
          if (open) return null;
          const journey = useJourneyStore.getState();
          const room = useRoomStore.getState();
          const stage = stageById(journey.stageId);
          // The argument: over whoever is still to be gone to.
          const place = shift.dispute ? placesFor(shift.dispute)[0] : null;
          if (place) {
            const who =
              place.talk === "row" || place.talk === "together" ? "crew_kitchen" : place.talk;
            return { at: posted.pixelOf(who), name: markerName(place) };
          }
          if (shift.truck === "priya") return { at: posted.pixelOf("priya"), name: "Priya" };
          if (shift.truck)
            return { at: { ...mapToWorld(EXIT.x, EXIT.y), seated: false }, name: "Go outside" };
          // A briefed shift is started at its station, so the marker goes there.
          const station = readyAtStation(journey.stageId, room.acceptedStageId, room.briefedStageId)
            ? STATIONS.find((st) => st.id === stage?.station)
            : undefined;
          if (station)
            return {
              at: { ...mapToWorld(station.cell.x, station.cell.y), seated: false },
              name: "Start here",
            };
          const host =
            awaitsHost(journey.stageId, room.acceptedStageId) && stage?.hostNpc
              ? castById(stage.hostNpc as CastId)
              : null;
          return host ? { at: cast.pixelOf(host.id), name: host.name } : null;
        })();
        marker.update(elapsed, next?.at ?? null, next?.name ?? "");
        crew.update(dt, curCell, without(shift.tillYours ? CREW_OFF_TILL : CREW_IDS), shift.still);
        const { consequence, reaction, thinking } = useJourneyStore.getState();
        // Only over the person it belongs to: Tomas may have brought it to you
        // and Priya be the one with something to say.
        // And not while they are still thinking about it: the face is the answer.
        const theirs = !reaction?.who || reaction.who === shift.due?.who;
        walkIn.update(
          dt,
          shift.due,
          {
            arrive: (key) => useRoomStore.getState().setCustomerAtTill(key),
            bell: ringBell,
          },
          consequence !== null && !thinking && reaction && theirs ? reaction.mood : null,
        );
        customers.update(dt, useRoomStore.getState().world, {
          closed: shift.doorShut,
          bell: ringBell,
          // The till takes the order and Priya hands it over at the pickup —
          // a small movement from each, so the counter is seen to serve.
          order: () => {
            crew.nudge("crew_till");
            ringTill();
          },
          collect: () => cast.nudge("priya"),
        });

        // The flap swing. Linear over FLAP_SWING_S so it reads as a hinge rather
        // than a spring; reduced motion snapped it already, above.
        if (!reduced && flapOpenness !== flapTarget) {
          const swing = dt / FLAP_SWING_S;
          const delta = flapTarget - flapOpenness;
          flapOpenness =
            Math.abs(delta) <= swing ? flapTarget : flapOpenness + Math.sign(delta) * swing;
          // Eased, so the leaf starts and settles gently, like a real hinge.
          flap.setOpen(flapOpenness * flapOpenness * (3 - 2 * flapOpenness));
        }

        const screen = { w: app.screen.width, h: app.screen.height };
        if (screen.w !== lastW || screen.h !== lastH) {
          lastW = screen.w;
          lastH = screen.h;
          for (const s of [backdrop, grade, glow]) {
            s.width = screen.w;
            s.height = screen.h;
          }
        }

        // The camera. It follows you; when there is somewhere new to go that you
        // cannot see from here it looks over at it once; and while a card is open
        // it frames you and whoever you are with in the part left showing.
        const tag = next?.at ? { x: next.at.x, y: next.at.y - TAG_LIFT } : null;
        const before = cameraOffset(cam, screen);
        const onScreen = (p: { x: number; y: number }, from = cameraOffset(cam, screen)) => ({
          x: from.x + p.x * cam.zoom,
          y: from.y + p.y * cam.zoom,
        });
        look = stepLook(
          look,
          {
            key: next ? `${useJourneyStore.getState().stageId}:${next.name}` : null,
            outOfView: tag !== null && cam.set && edgeArrow(onScreen(tag, before), screen) !== null,
            locked: open,
            moving: movedX !== 0 || movedY !== 0,
            reduced,
          },
          dt,
        );
        const beside = open ? youAreWith() : null;
        followCamera(
          cam,
          beside
            ? { x: (charPixel.x + beside.x) / 2, y: (charPixel.y + beside.y) / 2 }
            : look.looking && next?.at
              ? next.at
              : charPixel,
          ROOM_BOUNDS,
          screen,
          dt,
          {
            cut: reduced,
            ease: look.looking || open ? CAMERA_LOOK_EASE : undefined,
            covered: open ? sheetCovers(screen.h) : 0,
          },
        );
        const offset = cameraOffset(cam, screen);
        world.scale.set(cam.zoom);
        world.position.set(offset.x, offset.y);

        const arrow = tag && !look.looking ? edgeArrow(onScreen(tag), screen) : null;
        edge.visible = arrow !== null;
        if (arrow) {
          edge.position.set(arrow.x, arrow.y);
          edge.rotation = arrow.angle;
          edge.scale.set(reduced ? 1 : 1 + 0.08 * Math.sin(elapsed * 3.2));
        }
      };
      app.ticker.add(tick);
      borrowed.onUndo(() => app.ticker.remove(tick));

      // Unwound in reverse, that is: stop the ticker, drop the stage listener,
      // take our container off the city's stage and destroy it, free the baked
      // textures, show the city. Its Application is left running exactly as we
      // found it — we never destroy what we did not make.

      store.setNearExit(exitNear(curCell));
      store.setNearGate(gateNear(curCell)?.id ?? null);
      store.setNearCast(castNear(curCell, cast.positions(), waitingHost())?.id ?? null);
      audio.preload(["step_hard_1", "step_hard_2"]);
      // What time of year you have walked back into. A returning player mid-season
      // sees it; this is how everyone else gets it.
      store.announce(shown.says);

      // Unmounted while we were building? Hand it all straight back — the React
      // cleanup already ran and found nothing to clean.
      if (destroyed) {
        detach();
        detach = null;
        return;
      }
      onReady?.();
    })().catch((err: unknown) => {
      // The one failure a player cannot walk away from. Unhandled, this
      // rejection is silent: the city stays hidden, the shell holds "Pushing the
      // door open…" forever, and leaving runs a cleanup that has nothing to
      // restore. Give the street back first, then tell the shell to go.
      console.error("[cafe] the room failed to build", err);
      detach?.();
      detach = null;
      onError?.(err);
    });

    return () => {
      destroyed = true;
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      unsubscribe?.();
      unsubscribe = null;
      detach?.();
      detach = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Renders no DOM at all: the room is drawn into the city's existing canvas, so
  // there is nothing here to mount. Anything we did render would sit on top of
  // that canvas and swallow the clicks meant for it.
  return null;
}

/** Gold dotted trail to the click target, with a ring on the destination. */
/**
 * The person the current stage is waiting for you to go and see, while it
 * waits for them (the same person the marker floats over), or null.
 */
function waitingHost(): CastId | null {
  const journey = useJourneyStore.getState();
  const room = useRoomStore.getState();
  if (!awaitsHost(journey.stageId, room.acceptedStageId)) return null;
  if (readyAtStation(journey.stageId, room.acceptedStageId, room.briefedStageId)) return null;
  return (stageById(journey.stageId)?.hostNpc as CastId | undefined) ?? null;
}

function drawPathPreview(line: Graphics, targets: Cell[]): void {
  line.clear();
  if (targets.length === 0) return;
  for (const t of targets) {
    const w = mapToWorld(t.x, t.y);
    line.circle(w.x, w.y, 3).fill({ color: 0xe2be78, alpha: 0.5 });
  }
  const end = mapToWorld(targets[targets.length - 1].x, targets[targets.length - 1].y);
  line.ellipse(end.x, end.y, 16, 8).stroke({ color: 0xe2be78, width: 2, alpha: 0.8 });
}
