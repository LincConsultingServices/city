import { useEffect, useMemo, useState } from "react";
import { useAuth } from "@/framework/auth/AuthProvider";
import { signOutUser } from "@/framework/auth/firebase";
import { useEconomyStore } from "@/framework/economy/economyStore";
import { useBankStore } from "@/framework/bank/bankStore";
import { useIdentity } from "@/framework/player/identity";
import { events } from "@/framework/events";
import { useWorldStore } from "@/world/worldStore";
import { VENUES } from "@/world/cityMap";
import { isBeside, venueDestination, type Destination } from "@/world/navigation";
import { currentObjective, useStory } from "@/framework/city/firstMission";
import { useTruck } from "@/framework/city/foodTruck";
import { formatHour } from "@/lib/daycycle";
import { useCountUp } from "./useCountUp";
import { audio } from "@/framework/audio/audioManager";
import { Icon } from "./Icon";

// Persistent minimal HUD (PRD §9.1). Coin balance is server-authoritative; until
// the economy endpoints land (§21 BE-1) it shows "—" — never fake data. The
// count-up tween and +N floater only ever animate between real server values.
export function Hud({
  onOptions,
  onWallet,
  onInventory,
}: { onOptions?: () => void; onWallet?: () => void; onInventory?: () => void } = {}) {
  const { user, configured } = useAuth();
  const coins = useEconomyStore((s) => s.coinBalance);
  const displayCoins = useCountUp(coins);
  const bank = useEconomyStore((s) => s.bankBalance);
  const [floater, setFloater] = useState<{ id: number; amount: number } | null>(null);
  const [soundOn, setSoundOn] = useState(audio.isEnabled());
  // A panel is open (inputLocked) while the result modal covers the screen.
  const panelOpen = useWorldStore((s) => s.inputLocked);
  // Select the hour, not the minute, so the HUD re-renders once per game hour.
  const hour = useWorldStore((s) => Math.floor(s.clockMinutes / 60));
  const clock = formatHour(hour * 60);
  // `currentObjective()` reads the saves rather than React state, so it is
  // re-read when either half of the story arrives or moves on: the Café's save,
  // fetched once on the way in, and the bank's answer. Coming back out of a
  // building mounts the HUD again, which re-reads it too.
  const storyRead = useStory((s) => s.read);
  const bankAccount = useBankStore((s) => s.account);
  const bankStatement = useBankStore((s) => s.statement);
  const bankLoaded = useBankStore((s) => s.loaded);
  const truckAt = useTruck((s) => `${s.step}:${s.with}`);
  const nearVenueId = useWorldStore((s) => s.nearVenueId);
  const objective = useMemo(
    () => currentObjective(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [storyRead, bankAccount, bankStatement, bankLoaded, truckAt],
  );
  // Point the way as soon as there is somewhere to be: a new player has no idea
  // where Market Street is, or that there is a map. Once per errand, so clearing
  // the marker clears it, and never over a marker they set themselves.
  const [way, setWay] = useState<Destination | null>(null);
  const line = objective?.line;
  const goal = objective?.venueId;
  useEffect(() => {
    const venue = VENUES.find((v) => v.id === goal);
    const to = venue ? venueDestination(venue) : null;
    setWay(to);
    const w = useWorldStore.getState();
    if (to && !w.destination && !isBeside(w.charCell, to)) w.setDestination(to);
  }, [goal, line]);

  // The name they gave their character; the account's name only before there is one.
  const characterName = useIdentity((s) => s.identity?.name);
  const shownName = characterName || user?.displayName || user?.email || "Player";
  const initial = shownName.charAt(0).toUpperCase();

  // At the door already: the "Enter" button says the rest.
  const thereAlready = nearVenueId !== null && nearVenueId === goal;

  // "+N" floater on real earnings (server's coinsEarned, not a client guess).
  useEffect(
    () =>
      // The tick is the same in every venue, silent-tier included: identical in
      // presentation at 5 and at 25, which is what §11 asks for — the number
      // differs, the fanfare never does.
      events.on("activity_completed", ({ response: r }) => {
        // Every venue's submit moves the balance, so the HUD takes it from the
        // response rather than from whichever screen happened to be open.
        useEconomyStore.getState().applyCoinBalance(r.coinBalance);
        if (typeof r.coinsEarned === "number" && r.coinsEarned > 0) {
          setFloater({ id: Date.now(), amount: r.coinsEarned });
        }
      }),
    [],
  );

  useEffect(() => audio.subscribe(setSoundOn), []);

  // Earnings arrive while the result modal is still up, so hold the floater
  // until it closes — otherwise it would animate and expire behind the panel.
  useEffect(() => {
    if (!floater || panelOpen) return;
    const { id } = floater;
    const t = window.setTimeout(() => setFloater((cur) => (cur?.id === id ? null : cur)), 1600);
    return () => window.clearTimeout(t);
  }, [floater, panelOpen]);

  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {/* Top-left: avatar chip */}
      <div className="pointer-events-auto absolute left-4 top-4 flex items-center gap-2 rounded-full border border-line/70 bg-surface/80 py-1 pl-1 pr-3 backdrop-blur">
        <div className="grid h-8 w-8 place-items-center rounded-full bg-gold font-semibold text-ink">
          {initial}
        </div>
        <span className="max-w-[140px] truncate text-sm text-text">{shownName}</span>
      </div>

      {/* The one thing the city asks of you, under the chip that says who you
          are. One line, no counter, no progress bar — it names a place and then
          it is gone. It is hidden while a panel is up, because a panel is
          already the thing you are doing. */}
      {objective && !panelOpen && (
        <div className="pointer-events-none absolute left-4 top-16 max-w-[min(22rem,60vw)]">
          <div className="rounded-2xl border border-gold/40 bg-surface/85 px-4 py-2.5 backdrop-blur">
            <p className="text-[11px] uppercase tracking-widest text-muted">{objective.label}</p>
            <p className="mt-0.5 text-sm leading-relaxed text-text">{objective.line}</p>
            {way && !thereAlready && (
              <button
                onClick={() => {
                  const w = useWorldStore.getState();
                  audio.play("ui_click");
                  w.setDestination(way);
                  w.requestWalk(true);
                }}
                className="pointer-events-auto mt-1 text-sm font-medium text-gold hover:brightness-110"
              >
                Walk me there
              </button>
            )}
          </div>
        </div>
      )}

      {/* Top-right: clock + coins + logout */}
      <div className="pointer-events-auto absolute right-4 top-4 flex items-center gap-2">
        <div
          className="rounded-full border border-line/70 bg-surface/80 px-3 py-1.5 backdrop-blur"
          title="City time"
          role="timer"
          aria-label={`City time ${clock}`}
        >
          <span className="text-sm font-semibold tabular-nums text-text">{clock}</span>
        </div>
        <div className="relative">
          <button
            key={coins ?? "empty"}
            onClick={() => onWallet?.()}
            className="flex animate-pop-in items-center gap-1.5 rounded-full border border-line/70 bg-surface/80 px-3 py-1.5 backdrop-blur transition hover:border-gold/60"
            title={
              coins === null
                ? "Your wallet isn't connected yet"
                : "Cash in your pocket: click for your wallet"
            }
            aria-label={coins === null ? "Cash unknown" : `Cash $${coins}. Open your wallet`}
          >
            {typeof bank === "number" && (
              <span className="text-[10px] uppercase tracking-widest text-muted">Cash</span>
            )}
            <span aria-hidden className="text-sm font-semibold text-coin">
              $
            </span>
            <span className="tabular-nums text-sm text-text">
              {displayCoins === null ? "—" : Math.round(displayCoins).toLocaleString("en-US")}
            </span>
          </button>
          {floater && !panelOpen && (
            <span
              key={floater.id}
              className="absolute -bottom-1 right-2 animate-float-up text-sm font-semibold text-coin"
            >
              +${floater.amount}
            </span>
          )}
        </div>
        {/* Once you have an account, what is in it — beside your cash, because
            the two together are what you have. */}
        {typeof bank === "number" && (
          <div
            key={`bank-${bank}`}
            className="flex animate-pop-in items-center gap-1.5 rounded-full border border-gold/40 bg-surface/80 px-3 py-1.5 backdrop-blur"
            title="In your Meridian Bank account"
            aria-label={`Bank balance $${bank}`}
          >
            <span className="text-[10px] uppercase tracking-widest text-muted">Bank</span>
            <span aria-hidden className="text-sm font-semibold text-gold">
              $
            </span>
            <span className="tabular-nums text-sm text-text">{bank}</span>
          </div>
        )}
        <button
          onClick={() => {
            const on = audio.toggle();
            if (on) audio.play("ui_click"); // confirm it works the moment it's on
          }}
          className="grid h-9 w-9 place-items-center rounded-full border border-line/70 bg-surface/80 text-muted backdrop-blur transition hover:text-text"
          aria-label={soundOn ? "Mute sound" : "Unmute sound"}
          aria-pressed={soundOn}
          title={soundOn ? "Sound on" : "Sound off"}
        >
          <Icon name={soundOn ? "audio-on" : "audio-off"} className="h-4 w-4" />
        </button>
        {onInventory && (
          <button
            onClick={() => {
              audio.play("ui_open");
              onInventory();
            }}
            className="flex h-9 items-center gap-1.5 rounded-full border border-line/70 bg-surface/80 px-3 text-sm text-muted backdrop-blur transition hover:border-gold/60 hover:text-text"
            aria-label="Inventory"
            title="Inventory (I)"
          >
            <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden>
              <path
                d="M6 7V6a4 4 0 0 1 8 0v1"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              />
              <rect
                x="3.5"
                y="7"
                width="13"
                height="10"
                rx="2"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
              />
            </svg>
            <span className="hidden sm:inline">Inventory</span>
          </button>
        )}
        {onOptions && (
          <button
            onClick={() => {
              audio.play("ui_open");
              onOptions();
            }}
            className="grid h-9 w-9 place-items-center rounded-full border border-line/70 bg-surface/80 text-muted backdrop-blur transition hover:text-text"
            aria-label="Options"
            title="Options"
          >
            <GearIcon />
          </button>
        )}
        {configured && (
          <button
            onClick={() => void signOutUser()}
            className="rounded-full border border-line/70 bg-surface/80 px-3 py-1.5 text-sm text-muted backdrop-blur hover:text-text"
          >
            Log out
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * A gear. Inline because the icon pack has none; drawn in currentColor so it
 * follows the button's colour exactly like the masked icons beside it.
 */
function GearIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden fill="currentColor">
      <path d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6a.5.5 0 0 0 .1-.6l-2-3.5a.5.5 0 0 0-.6-.2l-2.5 1a7.3 7.3 0 0 0-1.7-1l-.4-2.6a.5.5 0 0 0-.5-.5h-4a.5.5 0 0 0-.5.4l-.4 2.7a7.3 7.3 0 0 0-1.7 1l-2.5-1a.5.5 0 0 0-.6.2l-2 3.5a.5.5 0 0 0 .1.6L4.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6a.5.5 0 0 0-.1.6l2 3.5c.1.2.4.3.6.2l2.5-1c.5.4 1.1.7 1.7 1l.4 2.6c0 .3.2.5.5.5h4c.3 0 .5-.2.5-.4l.4-2.7c.6-.3 1.2-.6 1.7-1l2.5 1c.2.1.5 0 .6-.2l2-3.5a.5.5 0 0 0-.1-.6L19.4 13ZM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7Z" />
    </svg>
  );
}
