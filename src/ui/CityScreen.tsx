import { Suspense, lazy, useCallback, useEffect, useRef, useState } from "react";
import { CityCanvas } from "@/world/CityCanvas";
import { VENUES, type CityBuilding } from "@/world/cityMap";
import { useWorldStore } from "@/world/worldStore";
import { events } from "@/framework/events";
import { BuildingGate } from "@/framework/building/BuildingGate";
import { loadBank } from "@/framework/bank/bankStore";
import {
  autosave,
  ensureGameSession,
  isAutosaveOn,
  takeRevertNote,
} from "@/framework/saves/saveGame";
import { getBuildingManifest } from "@/framework/building/registry";
import { useEggStore } from "@/framework/eggStore";
import { EGG_COUNT, KONAMI, konamiStep } from "@/lib/eggs";
import { audio } from "@/framework/audio/audioManager";
import { Modal } from "./Modal";
import { Hud } from "./Hud";
import { Minimap } from "./Minimap";
import { OptionsMenu } from "./OptionsMenu";
import { useSettings } from "@/framework/settings";
import { attachMusic } from "@/framework/audio/musicController";
import { Toaster } from "./Toaster";
import { Celebration } from "./Celebration";
import { TrophyHall } from "./TrophyHall";
import { ActivityListPanel } from "@/activities/ActivityListPanel";
import { EnterCity } from "./EnterCity";
import { CharacterCreator } from "./CharacterCreator";
import { hydrateIdentity } from "@/framework/player/identity";
import { hydrateCityState } from "@/framework/city/cityState";
import { api } from "@/framework/api";
import { useEconomyStore } from "@/framework/economy/economyStore";
import { WalletHistory } from "./WalletHistory";
import { Inventory } from "./inventory/Inventory";
import { Passbook } from "@/buildings/bank/Passbook";
import { ScamText } from "@/buildings/bank/ScamText";
import { ShopTill } from "./ShopTill";
import { trackIsDue } from "@/framework/city/track";
import { forgetStory, readStory } from "@/framework/city/firstMission";
import { useTruck } from "@/framework/city/foodTruck";
import { PlayerShell } from "@/activities/PlayerShell";
import { MaisonPanel } from "@/buildings/fashion_brand/MaisonPanel";
import type { LevelActivity } from "@/framework/api/schemas";
import type { VenueKind } from "@/world/cityMap";

/** What you can do at Ray's truck. Fetched only once there is a truck to go up to. */
const TruckStreet = lazy(() => import("@/buildings/cafe/TruckStreet"));

type WorldPanel = "billboard" | "plaque";

/** Kinds with a panel of their own; everything else falls back to InfoPanel. */
const PANELLED_KINDS: ReadonlySet<VenueKind> = new Set<VenueKind>([
  "shop",
  "competency",
  "trophy",
  "scenario",
  "bank",
]);

export function CityScreen() {
  const nearVenueId = useWorldStore((s) => s.nearVenueId);
  const setInputLocked = useWorldStore((s) => s.setInputLocked);
  const setInteriorOpen = useWorldStore((s) => s.setInteriorOpen);
  const [openVenue, setOpenVenue] = useState<CityBuilding | null>(null);
  const [playing, setPlaying] = useState<LevelActivity | null>(null);
  const [worldPanel, setWorldPanel] = useState<WorldPanel | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [inventoryOpen, setInventoryOpen] = useState(false);
  const [passbookOpen, setPassbookOpen] = useState(false);
  const showMinimap = useSettings((s) => s.showMinimap);
  const [worldReady, setWorldReady] = useState(false);
  const [loadPct, setLoadPct] = useState(0);
  const konamiRef = useRef(0);
  // The level question. `null` until the city document has been read, so a
  // player who answered on another device is never asked twice.
  const [askTrack, setAskTrack] = useState<boolean | null>(null);
  /**
   * Whether the player still has to make their character — null until the
   * city document has been read. The creator comes before the gate question:
   * you decide who you are, then you walk in.
   */
  const [makeCharacter, setMakeCharacter] = useState<boolean | null>(null);

  const nearVenue = nearVenueId ? (VENUES.find((v) => v.id === nearVenueId) ?? null) : null;
  const truckOut = useTruck((s) => s.spot !== null || s.rayOut);
  const truckTalk = useTruck((s) => s.open !== null);
  const panelOpen =
    truckTalk ||
    openVenue !== null ||
    playing !== null ||
    worldPanel !== null ||
    mapOpen ||
    optionsOpen ||
    walletOpen ||
    inventoryOpen ||
    passbookOpen;

  // A venue with a registered building module gets a real walkable interior;
  // everything else keeps the framework's overlay panels (PRD §7.2).
  const interior = openVenue ? getBuildingManifest(openVenue.id) : null;
  const inInterior = interior?.interior != null && !playing;

  const enterVenue = useCallback((v: CityBuilding) => {
    audio.play("ui_open");
    setOpenVenue(v);
    events.emit("venue_opened", v.id); // the world pops the building in response
  }, []);

  // Dev only: `?enter=<venue id>` walks straight into a building once the city
  // is up, so an interior can be checked without crossing town to it.
  // `import.meta.env.DEV` is false in production builds, so this never ships.
  useEffect(() => {
    if (!import.meta.env.DEV || !worldReady || makeCharacter !== false || askTrack !== false)
      return;
    const id = new URLSearchParams(location.search).get("enter");
    const venue = id ? VENUES.find((v) => v.id === id) : undefined;
    if (venue) enterVenue(venue);
  }, [worldReady, makeCharacter, askTrack, enterVenue]);

  // The city document is read once, on arrival. The track lives in it, so the
  // gate question waits for it rather than asking on top of an answer that is
  // already on its way.
  useEffect(() => {
    let live = true;
    // First, the save game: with autosave off, a session that ended without
    // saving is lost, and the server puts the game back at the last save
    // before anything here reads it (framework/saves/saveGame.ts).
    void ensureGameSession().then(() => {
      if (!live) return;
      const note = takeRevertNote();
      if (note) events.emit("toast", { message: note, kind: "info" });
      void hydrateCityState().then(() => {
        if (!live) return;
        const identity = hydrateIdentity();
        setMakeCharacter(!identity || !identity.confirmed);
        setAskTrack(trackIsDue());
        // Then how far the story has got, for the guide box.
        void readStory();
      });
      // The first authed call. It performs the starter grant server-side, which is
      // why the HUD can show a real number from the first second rather than an em
      // dash that fills in after the first activity.
      void api
        .getMe()
        .then((me) => {
          if (live) useEconomyStore.getState().applyWallet(me.wallet);
          // Then the bank — after /me, so a brand-new player's starter grant has
          // landed before the bank reports their cash. Reading it also pays in
          // any cheque that cleared while they were away.
          return live ? loadBank() : undefined;
        })
        .catch(() => {
          // No wallet is a wallet we do not know about, and the HUD says so.
        });
    });
    return () => {
      live = false;
      forgetStory();
    };
  }, []);

  // Autosave: every few minutes of play, and each time you step out of a
  // building (a café stage, a bank visit). Does nothing while autosave is off.
  const wasInside = useRef(false);
  useEffect(() => {
    if (wasInside.current && !inInterior) autosave(true);
    wasInside.current = inInterior;
  }, [inInterior]);
  useEffect(() => {
    const t = window.setInterval(() => autosave(), 5 * 60_000);
    return () => window.clearInterval(t);
  }, []);
  // With autosave off, leaving the page loses the session: let the browser ask.
  useEffect(() => {
    const onLeave = (e: BeforeUnloadEvent) => {
      if (isAutosaveOn()) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onLeave);
    return () => window.removeEventListener("beforeunload", onLeave);
  }, []);

  // The gate holds the street the same way a panel does: nothing walks, nothing
  // is clickable behind it, and the question cannot be dismissed unanswered.
  useEffect(() => {
    setInputLocked(panelOpen || askTrack !== false || makeCharacter !== false);
  }, [panelOpen, askTrack, makeCharacter, setInputLocked]);

  useEffect(() => {
    setInteriorOpen(inInterior);
    return () => setInteriorOpen(false);
  }, [inInterior, setInteriorOpen]);

  // The background score follows the audio settings for as long as the city is
  // on screen (framework/audio/musicController.ts).
  useEffect(() => attachMusic(), []);

  // World-side prop clicks (billboard headlines, founders' plaque) open DOM panels.
  useEffect(() => events.on("world_interact", ({ kind }) => setWorldPanel(kind)), []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      // The code. Tracked only while roaming the streets — some codes never die.
      if (!panelOpen) {
        konamiRef.current = konamiStep(konamiRef.current, e.key.toLowerCase());
        if (konamiRef.current === KONAMI.length) {
          konamiRef.current = 0;
          useEggStore.getState().markFound("konami");
          events.emit("konami", null); // the world throws the block party
        }
      }
      if (e.key === "Escape") {
        // An interior owns its own Escape (it has to work standalone per the
        // InteriorProps contract) — don't close it twice and double the sound.
        if (playing) setPlaying(null);
        else if (inInterior) return;
        else if (optionsOpen) setOptionsOpen(false);
        else if (inventoryOpen) setInventoryOpen(false);
        else if (mapOpen) setMapOpen(false);
        else if (openVenue) setOpenVenue(null);
        else if (worldPanel) setWorldPanel(null);
        return;
      }
      // I opens the inventory, from the street, when nothing else is open.
      if (
        (e.key === "i" || e.key === "I") &&
        !e.repeat &&
        !inInterior &&
        askTrack === false &&
        makeCharacter === false
      ) {
        if (inventoryOpen) setInventoryOpen(false);
        else if (!panelOpen) {
          audio.play("ui_open");
          setInventoryOpen(true);
        }
        return;
      }
      // M toggles the map, from the street only — never over a panel or a room.
      if (
        (e.key === "m" || e.key === "M") &&
        !e.repeat &&
        !inInterior &&
        askTrack === false &&
        makeCharacter === false
      ) {
        if (mapOpen) setMapOpen(false);
        else if (!panelOpen) {
          audio.play("ui_open");
          setMapOpen(true);
        }
        return;
      }
      if ((e.key === "e" || e.key === "E" || e.key === "Enter") && !panelOpen && nearVenue) {
        enterVenue(nearVenue);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [
    nearVenue,
    panelOpen,
    openVenue,
    playing,
    worldPanel,
    inInterior,
    enterVenue,
    mapOpen,
    optionsOpen,
    inventoryOpen,
    askTrack,
    makeCharacter,
  ]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-ink">
      <CityCanvas onReady={() => setWorldReady(true)} onProgress={setLoadPct} />
      {!worldReady && <CityLoader pct={loadPct} />}

      {/* Asked once, at the gate, over a city that has finished loading behind
          it — the first thing a player sees is the place, not a form. */}
      {worldReady && makeCharacter === true && (
        <CharacterCreator onDone={() => setMakeCharacter(false)} />
      )}
      {worldReady && makeCharacter === false && askTrack === true && (
        <EnterCity onAnswered={() => setAskTrack(false)} />
      )}
      {/* An interior owns the whole screen and brings its own chrome, so the
          street's HUD and control hint step aside rather than sit on top of it.
          Toasts and celebrations stay — they are about the player, not the view. */}
      {!inInterior && (
        <Hud
          onOptions={() => setOptionsOpen(true)}
          onWallet={() => setWalletOpen(true)}
          onInventory={() => setInventoryOpen(true)}
        />
      )}
      {!inInterior && inventoryOpen && (
        <Inventory
          onClose={() => setInventoryOpen(false)}
          onOpenWallet={() => {
            setInventoryOpen(false);
            setWalletOpen(true);
          }}
          onOpenPassbook={() => {
            setInventoryOpen(false);
            setPassbookOpen(true);
          }}
        />
      )}
      {!inInterior && passbookOpen && <Passbook onClose={() => setPassbookOpen(false)} />}
      {!inInterior && walletOpen && <WalletHistory onClose={() => setWalletOpen(false)} />}
      {!inInterior && optionsOpen && (
        <OptionsMenu
          onClose={() => setOptionsOpen(false)}
          onOpenMap={() => {
            setOptionsOpen(false);
            setMapOpen(true);
          }}
        />
      )}
      {/* The scam text (bank chapter 9) arrives out here, never indoors. */}
      {!inInterior && worldReady && makeCharacter === false && askTrack === false && <ScamText />}
      {!inInterior && truckOut && worldReady && makeCharacter === false && askTrack === false && (
        <Suspense fallback={null}>
          <TruckStreet />
        </Suspense>
      )}
      <Toaster />
      <Celebration />
      {!inInterior && <ControlsHint />}
      {/* The map: small in the corner while you walk, large when clicked. Out
          of the way of any other panel, and gone indoors. */}
      {!inInterior &&
        worldReady &&
        askTrack === false &&
        makeCharacter === false &&
        (!panelOpen || mapOpen) && (
          <Minimap
            open={mapOpen}
            showMini={showMinimap}
            onOpen={() => setMapOpen(true)}
            onClose={() => setMapOpen(false)}
          />
        )}

      {nearVenue && !panelOpen && (
        <div className="pointer-events-none absolute bottom-10 left-1/2 z-10 -translate-x-1/2 animate-slide-up">
          <button
            onClick={() => enterVenue(nearVenue)}
            className="pointer-events-auto rounded-full border border-gold/60 bg-surface/90 px-5 py-2.5 text-sm text-text shadow-lg backdrop-blur"
          >
            Enter <span className="font-semibold text-gold">{nearVenue.displayName}</span>
            <span className="ml-2 rounded bg-line/50 px-1.5 py-0.5 text-xs text-muted">E</span>
          </button>
        </div>
      )}

      {inInterior && interior && (
        <BuildingGate manifest={interior} onExit={() => setOpenVenue(null)} />
      )}

      {!inInterior && openVenue && !playing && openVenue.kind === "competency" && (
        <ActivityListPanel
          venue={openVenue}
          onClose={() => setOpenVenue(null)}
          onPlay={(a) => setPlaying(a)}
        />
      )}
      {!inInterior && openVenue && !playing && openVenue.kind === "trophy" && (
        <TrophyHall onClose={() => setOpenVenue(null)} />
      )}
      {/* The bank is where the money is, not another level list. */}
      {!inInterior && openVenue && !playing && openVenue.kind === "bank" && (
        <WalletHistory onClose={() => setOpenVenue(null)} />
      )}
      {/* A scenario venue owns its own panel — a storyline, not a level list —
          until it registers an interior, at which point the room replaces it. */}
      {!inInterior && openVenue && !playing && openVenue.kind === "scenario" && (
        <MaisonPanel
          venue={openVenue}
          onClose={() => setOpenVenue(null)}
          onPlay={(a) => setPlaying(a)}
        />
      )}
      {/* The Shop's till: cash or the Meridian debit card. */}
      {!inInterior && openVenue && !playing && openVenue.kind === "shop" && (
        <ShopTill onClose={() => setOpenVenue(null)} />
      )}
      {!inInterior && openVenue && !playing && !PANELLED_KINDS.has(openVenue.kind) && (
        <InfoPanel venue={openVenue} onClose={() => setOpenVenue(null)} />
      )}

      {playing && openVenue && (
        <PlayerShell
          activity={playing}
          venueName={openVenue.displayName}
          onClose={() => setPlaying(null)}
        />
      )}

      {worldPanel === "billboard" && <BillboardPanel onClose={() => setWorldPanel(null)} />}
      {worldPanel === "plaque" && <FoundersPanel onClose={() => setWorldPanel(null)} />}
    </div>
  );
}

/** Boot screen with real asset-load progress (PRD §12.3 asks for it, and the
 * splash otherwise sits blank through the whole load). */
function CityLoader({ pct }: { pct: number }) {
  const shown = Math.round(Math.min(1, Math.max(0, pct)) * 100);
  return (
    <div className="absolute inset-0 z-20 grid place-items-center bg-ink">
      <div className="w-[min(20rem,80vw)] text-center">
        <h1 className="font-display text-3xl font-semibold tracking-wide text-gold">CEO CITY</h1>
        <p className="mt-2 text-sm text-muted">
          {shown < 100 ? "Laying out the streets…" : "Opening the gates…"}
        </p>
        <div
          className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-surface-2"
          role="progressbar"
          aria-valuenow={shown}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Loading the city"
        >
          <div
            className="h-full rounded-full bg-gold transition-[width] duration-200 ease-out"
            style={{ width: `${shown}%` }}
          />
        </div>
        <p className="mt-2 text-xs tabular-nums text-muted">{shown}%</p>
      </div>
    </div>
  );
}

// City billboard headlines — half flavor, half genuinely useful training tips.
const CITY_TIPS = [
  "DOWNTOWN GAZETTE: Dollar balances are server-verified. No funny business, ever.",
  "TRANSIT NOTICE: Crosswalks lead to venue doors. Follow the gold markers.",
  "MARKET WATCH: Needs before wants — the Bank's first lesson is free.",
  "CITY WIRE: Trophy Hall shelves polished daily. Bring badges.",
  "CLASSIFIEDS: Ice cream cart seeks apprentice who can price a scoop profitably.",
  "WEATHER: Clouds drifting northeast. The pigeons remain unbothered.",
  "TECH PARK BULLETIN: The rooftop pool is strictly for cooling servers. Sure.",
  "COMMUNITY: Try wishing at the civic fountain. Five wishes tell a story.",
];

function BillboardPanel({ onClose }: { onClose: () => void }) {
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * CITY_TIPS.length));
  return (
    <Modal onClose={onClose} width="sm" className="text-center">
      <p className="text-xs uppercase tracking-widest text-muted">City Billboard</p>
      <h2 className="mt-2 font-display text-xl font-semibold text-gold">Today's headline</h2>
      <p className="mt-4 min-h-[3.5rem] text-sm text-text">{CITY_TIPS[idx]}</p>
      <div className="mt-5 flex justify-center gap-2">
        <button
          onClick={() => setIdx((i) => (i + 1) % CITY_TIPS.length)}
          className="rounded-lg border border-line bg-surface-2 px-4 py-2 text-sm text-text hover:brightness-110"
        >
          Next headline
        </button>
        <button
          onClick={onClose}
          className="rounded-lg bg-gold px-4 py-2 text-sm font-medium text-ink hover:brightness-110"
        >
          Back to the street
        </button>
      </div>
    </Modal>
  );
}

function FoundersPanel({ onClose }: { onClose: () => void }) {
  const found = useEggStore((s) => s.found);
  return (
    <Modal onClose={onClose} width="sm" className="text-center">
      <p className="text-xs uppercase tracking-widest text-muted">Founders' Plaque</p>
      <h2 className="mt-2 font-display text-2xl font-semibold text-gold">CEO CITY — EST. 2026</h2>
      <p className="mt-4 text-sm text-muted">
        Raised brick by brick for CEO City, so learning a competency feels like walking into a
        building, not opening a form.
      </p>
      <p className="mt-3 text-xs text-muted">
        Sprite art from the wonderful CC0 isometric packs by Kenney (kenney.nl) — thank you.
      </p>
      <p className="mt-4 text-xs text-gold/80">
        Secrets discovered: {found.length}/{EGG_COUNT} — keep exploring.
      </p>
      <button
        onClick={onClose}
        className="mt-5 rounded-lg bg-gold px-5 py-2 font-medium text-ink hover:brightness-110"
      >
        Tip your hat
      </button>
    </Modal>
  );
}

function InfoPanel({ venue, onClose }: { venue: CityBuilding; onClose: () => void }) {
  const copy: Record<string, { title: string; body: string }> = {
    shop: {
      title: "The Shop",
      body: "Racks of hats, jackets and questionable sunglasses for your future self. The till opens once the economy endpoints land — window shopping is free.",
    },
    trophy: {
      title: "Trophy Hall",
      body: "Your earned badges will stand on these shelves. Coming in a later phase.",
    },
    locked: {
      title: "Custom venue",
      body: "Paper over the windows, permits on the door. A client-configurable venue — ships disabled until a client is set up.",
    },
    // No `cafe` entry: the Café is a registered building now and opens its own
    // walkable interior instead of a panel (framework/building/registry.ts).
  };
  const c = copy[venue.kind] ?? { title: venue.displayName, body: "Coming soon." };
  return (
    <Modal onClose={onClose} width="sm" className="text-center">
      <h2 className="font-display text-2xl font-semibold text-gold">{c.title}</h2>
      <p className="mt-3 text-sm text-muted">{c.body}</p>
      <button
        onClick={onClose}
        className="mt-5 rounded-lg bg-gold px-5 py-2 font-medium text-ink hover:brightness-110"
      >
        Got it
      </button>
    </Modal>
  );
}

function ControlsHint() {
  return (
    // Bottom-right: the bottom-left corner is the map's.
    <div className="pointer-events-none absolute bottom-4 right-4 z-10 rounded-lg border border-line/60 bg-surface/70 px-3 py-2 text-xs text-muted backdrop-blur">
      <span className="text-text">WASD</span> / <span className="text-text">click</span> to move ·{" "}
      <span className="text-text">E</span> to enter · <span className="text-text">M</span> map
    </div>
  );
}
