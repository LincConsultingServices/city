# CEO City — frontend

A 2.5D isometric, tycoon-style training city. Buildings are business **venues**;
entering one launches training activities scored by the CEO City backend
(`academy-backend` repo, deployed as `ceo-city-backend`).
Web-native stack per **ADR-004** (React + TypeScript + Vite + PixiJS) — see the
master PRD: [docs/PRD_City_Frontend.md](docs/PRD_City_Frontend.md).

## Quick start

Requires **Node 20+** (built on Node 22).

```bash
cp .env.example .env       # set the VITE_FIREBASE_* values + VITE_API_BASE_URL
npm install
npm run dev                # http://localhost:5173
```

Next.js-style `NEXT_PUBLIC_*` env names are also accepted as aliases.

## Scripts

- `npm run dev` — Vite dev server (HMR)
- `npm run build` — typecheck (`tsc`) + production build
- `npm test` — Vitest unit suite
- `npm run typecheck` — `tsc --noEmit`

## How it works (PRD §10)

1. Create an account or sign in inside the game (email + password or Google),
   using CEO City's own Firebase project, `ceocity-humanfirst`.
2. Every backend call sends `Authorization: Bearer <idToken>`; the backend
   auto-provisions the academy user. Bootstrap is `GET /api/v1/registry/modules`
   (no `/me` route exists yet — see PRD §21).
3. The client never computes scores/coins/badges — it submits structured results
   and renders what the server returns.

## Layout (PRD §12.1)

```
src/
  framework/     shared runtime: api (client + Zod schemas + errors), auth,
                 economy, events, building, config
  world/         PixiJS: CityCanvas, iso city, camera, click-to-move (A*)
  activities/    PlayerShell, renderers/, content/
  ui/            Login, Hud, CityScreen, design system
  lib/           pure/testable: iso math, pathfinding
```

## Status

- **F0 (skeleton):** ✅ login → gray-box Pixi iso city, click-to-move, one venue
  with proximity prompt; typed ApiClient (auth + envelope + base-URL, ported and
  unit-tested from the Godot F0). 23 unit tests green.
- **F1 (vertical slice):** 🚧 activity-list bound to the live registry + player
  shell + MCQ renderer + submit loop are in; remaining renderers and real
  per-activity content are next.
