// The food truck level's outdoor half: what you can do at the truck, and the
// conversations there. The truck itself is drawn by the city (world/truckView).
//
// Mounted by the street whenever the truck is out, and only there, so the
// café's code is not loaded for a player who has never got this far.
import { useCallback, useEffect, useRef } from "react";
import { audio } from "@/framework/audio/audioManager";
import { events } from "@/framework/events";
import { truckPlaceNear, truckSave, useTruck, type TruckPlace } from "@/framework/city/foodTruck";
import { useWorldStore } from "@/world/worldStore";
import { Decision } from "./Decision";
import { speakerOf } from "./counterShift";
import { resumeJourney, setOutside, useJourneyStore } from "./journeyStore";
import { TruckCloseUp } from "./TruckCloseUp";
import { Errand, NoticeSheet } from "./TruckTalk";
import { QUEUE_REMARKS, RAY_SMALL_TALK, remarksDue, streetPrompt } from "./truckLevel";

const close = () => useTruck.setState({ open: null });

export default function TruckStreet() {
  const { spot, step, busy, rayOut, open, waitingSince } = useTruck();
  const cell = useWorldStore((s) => s.charCell);
  const locked = useWorldStore((s) => s.inputLocked);
  const consequence = useJourneyStore((s) => s.consequence);
  const sceneBeat = useJourneyStore((s) => s.sceneBeat);
  const thinking = useJourneyStore((s) => s.thinking);
  const said = useRef(0);

  // The career as it was left, whichever door it was left by.
  useEffect(() => {
    setOutside(true);
    resumeJourney();
    return () => {
      setOutside(false);
      close();
    };
  }, []);

  // Something to read or answer holds the street until it has been dealt with.
  const owed = thinking || consequence !== null || sceneBeat !== null;
  useEffect(() => {
    if (owed && open === null) useTruck.setState({ open: "beat" });
  }, [owed, open]);

  // The longer the coffees take, the more you hear about it out here. One at a
  // time, and only what falls due while you are on the street to hear it.
  useEffect(() => {
    if (waitingSince === null) return;
    // Been gone a while: the latest one greets you, not the whole backlog.
    let heard = Math.max(0, remarksDue(waitingSince) - 1);
    const t = window.setInterval(() => {
      const due = remarksDue(waitingSince);
      if (due <= heard || useTruck.getState().open !== null) return;
      heard = due;
      events.emit("toast", { message: QUEUE_REMARKS[due - 1], kind: "info" });
    }, 1000);
    return () => window.clearInterval(t);
  }, [waitingSince]);

  const place = locked ? null : truckPlaceNear(cell, { spot, step, busy, rayOut });

  const act = useCallback((at: TruckPlace) => {
    const { step: now } = useTruck.getState();
    if (at === "hatch" && (now === null || now === "back" || now === "tray")) {
      // Nothing to settle here at the moment: he says something and carries on.
      audio.play("ui_open");
      const line = RAY_SMALL_TALK[said.current++ % RAY_SMALL_TALK.length];
      events.emit("toast", { message: line, kind: "info" });
      return;
    }
    audio.play("ui_open");
    useTruck.setState({ open: at });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return;
      if (e.key === "Escape") {
        // What happened next has to be read; anything else can be walked away from.
        if (useTruck.getState().open !== null && !owed) {
          audio.play("ui_close");
          close();
        }
        return;
      }
      if (e.key !== "e" && e.key !== "E" && e.key !== "Enter") return;
      if (useWorldStore.getState().inputLocked) return;
      const at = truckPlaceNear(useWorldStore.getState().charCell);
      if (at) act(at);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [act, owed]);

  const atHatch = open === "hatch" || open === "menu" || (open === "beat" && !rayOut);

  return (
    <>
      {place && open === null && (
        <div className="pointer-events-none absolute bottom-10 left-1/2 z-10 -translate-x-1/2 animate-slide-up">
          <button
            onClick={() => act(place)}
            className="pointer-events-auto rounded-full border border-gold bg-surface/95 px-5 py-2.5 text-sm text-text shadow-lg backdrop-blur"
          >
            <span className="font-semibold text-gold">{streetPrompt(place, truckSave())}</span>
            <span className="ml-2 rounded-md bg-gold px-2 py-0.5 text-xs font-bold text-ink">
              E
            </span>
          </button>
        </div>
      )}
      {open !== null && (
        <div className="theme-cafe pointer-events-none absolute inset-0 z-30 text-text">
          {atHatch && <TruckCloseUp />}
          {owed ? (
            <Decision speaker={speakerOf("ray")} onLabel="Carry on" />
          ) : open === "menu" || open === "cab" ? (
            <NoticeSheet id={open} onClose={close} />
          ) : step === "order" || step === "deliver" || step === "queue" ? (
            <Errand key={step} task={step} onDone={close} />
          ) : step === "look" || step === "follow" || step === "later" ? (
            <Decision speaker={speakerOf("ray")} onLabel="Carry on" />
          ) : null}
        </div>
      )}
    </>
  );
}
