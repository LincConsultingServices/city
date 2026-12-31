// The Café interior — the DOM half. Owns the contextual prompts, the hotspot
// panel, the station list, the live region and the keyboard, and hosts
// <CafeCanvas> for the room itself. Default-exported because the framework
// mounts it through `lazy()` (framework/building/BuildingGate.tsx).
//
// The prompts here deliberately read like the city's "Enter <venue>" pill — same
// shape, same key badge — so stepping indoors doesn't change the vocabulary.
import { useCallback, useEffect, useRef, useState } from "react";
import type { InteriorProps } from "@/framework/building/manifest";
import { audio } from "@/framework/audio/audioManager";
import { setMusicScore } from "@/framework/audio/musicController";
import { Icon } from "@/ui/Icon";
import { CafeCanvas } from "./CafeCanvas";
import { armBeacon, hydrateSession, setSessionTrack } from "@/framework/session/sync";
import { trackOrDefault } from "@/framework/city/track";
import {
  acceptStage,
  takeYourPlace,
  awaitsHost,
  briefStage,
  invitationFor,
  invite,
  needsBriefing,
  readyAtStation,
  resetRoomState,
  speakTo,
  stopSpeaking,
  toggleFlap,
  useRoomStore,
  writeWorld,
} from "./roomStore";
import { GATES, STATIONS, guideFor, zoneAt } from "./room";
import { atAnchors, castById, castFor, guideWithCast, speakerFor, type CastId } from "./cast";
import { Sheet } from "./Sheet";
import { START_STAGE, outranks, type Role } from "./journey";
import { currentIdentity, useIdentity } from "@/framework/player/identity";
import { HostReading } from "./HostReading";
import { PromotionCard } from "./PromotionCard";
import { cafeCalendar } from "@/framework/city/calendar";
import { MonthReview, type MonthReviewData } from "./MonthReview";
import { WelcomeBack } from "./WelcomeBack";
import { lookAt, readingFor, type LookId } from "./lookSpots";
import {
  promotionFor,
  readingLines,
  recapFor,
  leftTrail,
  type Promotion,
  type Recap,
} from "./moments";
import { Decision } from "./Decision";
import { ArgumentSheet } from "./ArgumentSheet";
import { disputeNote, openTalk, placesFor, promptFor, talkAt, useDispute } from "./dispute";
import { PhaseHistory } from "./PhaseHistory";
import { StageChip } from "./StageChip";
import { QA } from "./QA";
import { Gate } from "./Gate";
import { Report } from "./Report";
import { Waiting } from "@/ui/Waiting";
import { speakerOf, walkInCast, walkInNow } from "./counterShift";
import { Errand, Pitch } from "./TruckTalk";
import { CANDIDATES_HERE } from "./candidates";
import { PRIYA_FROM, indoorNote, nearPriya } from "./truckLevel";
import { stepWith, useTruck } from "@/framework/city/foodTruck";
import {
  backInside,
  closeStage,
  currentUnit,
  currentStage,
  disputeIsOn,
  goToNextStage,
  leave as flushJourneyNow,
  pitchIsDue,
  resumeJourney,
  retryUnsent,
  stageIsDone,
  truckNow,
  useJourneyStore,
} from "./journeyStore";
import { BUILDING_ID } from "./journeySession";
import { WorkingLine } from "@/ui/Working";

/** Within a step of a station's cell. */
function atStationOf(cell: { x: number; y: number }, stationId: string): boolean {
  const st = STATIONS.find((s) => s.id === stationId);
  return !!st && Math.abs(cell.x - st.cell.x) + Math.abs(cell.y - st.cell.y) <= 1;
}

/** True when the current stage is waiting for its host and `cell` is at its place. */
function waitingHostAt(cell: { x: number; y: number }, acceptedStageId: string | null): boolean {
  const { stageId } = useJourneyStore.getState();
  const stage = currentStage();
  return (
    awaitsHost(stageId, acceptedStageId) &&
    stage.hostNpc !== null &&
    atStationOf(cell, stage.station)
  );
}

/** True when a briefed shift is waiting and `cell` is at its station: E starts it. */
function startableAt(
  cell: { x: number; y: number },
  acceptedStageId: string | null,
  briefedStageId: string | null,
): boolean {
  const { stageId } = useJourneyStore.getState();
  return (
    readyAtStation(stageId, acceptedStageId, briefedStageId) &&
    atStationOf(cell, currentStage().station)
  );
}

/** The conversation of the argument you could start from here, on live state. */
function disputeTalkAt(cell: { x: number; y: number }, acceptedStageId: string | null) {
  const { stageId } = useJourneyStore.getState();
  if (awaitsHost(stageId, acceptedStageId) || !disputeIsOn()) return null;
  return talkAt(useDispute.getState(), cell);
}

/** Priya is the next step of the food truck level, on live state. */
function priyaIsDue(acceptedStageId: string | null): boolean {
  const s = useJourneyStore.getState();
  return (
    !awaitsHost(s.stageId, acceptedStageId) &&
    truckNow() !== null &&
    s.consequence === null &&
    stepWith(s) === "priya"
  );
}

/** True when the host should open with their invitation or briefing, not small talk. */
function hostInvites(
  stageId: string,
  acceptedStageId: string | null,
  briefedStageId: string | null,
) {
  return (
    awaitsHost(stageId, acceptedStageId) &&
    !readyAtStation(stageId, acceptedStageId, briefedStageId)
  );
}

/** The career last opened since the page loaded: nobody needs a recap of it twice. */
let lastRun: string | null | undefined;

export default function CafeInterior({ manifest, onExit }: InteriorProps) {
  const [ready, setReady] = useState(false);
  // The Café has its own music while you are inside; the street's comes back
  // on the way out.
  useEffect(() => {
    setMusicScore("cafe");
    return () => setMusicScore("city");
  }, []);
  const charCell = useRoomStore((s) => s.charCell);
  const nearExit = useRoomStore((s) => s.nearExit);
  const nearGateId = useRoomStore((s) => s.nearGateId);
  const nearCastId = useRoomStore((s) => s.nearCastId);
  const speakingToId = useRoomStore((s) => s.speakingToId);
  const spokenLine = useRoomStore((s) => s.spokenLine);
  const flapOpen = useRoomStore((s) => s.flapOpen);
  const announcement = useRoomStore((s) => s.announcement);
  const acceptedStageId = useRoomStore((s) => s.acceptedStageId);
  const briefedStageId = useRoomStore((s) => s.briefedStageId);
  const customerAtTill = useRoomStore((s) => s.customerAtTill);

  const role = useJourneyStore((s) => s.role);
  const stageId = useJourneyStore((s) => s.stageId);
  const index = useJourneyStore((s) => s.index);
  const journeyWorld = useJourneyStore((s) => s.world);
  const consequence = useJourneyStore((s) => s.consequence);
  const sceneBeat = useJourneyStore((s) => s.sceneBeat);
  const thinking = useJourneyStore((s) => s.thinking);
  const closing = useJourneyStore((s) => s.closing);
  const [reportOpen, setReportOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  /** The in-between moments: coming back, a promotion, four months on. */
  const [recap, setRecap] = useState<Recap | null>(null);
  const [promotion, setPromotion] = useState<Promotion | null>(null);
  const [monthReview, setMonthReview] = useState<MonthReviewData | null>(null);
  /** The menu or the noticeboard, being read. */
  const [reading, setReading] = useState<LookId | null>(null);
  const playerName = (useIdentity((s) => s.identity) ?? currentIdentity()).name;
  /** One of those is up: the room's own panels wait underneath until it closes. */
  const momentOpen = recap !== null || promotion !== null || monthReview !== null;
  const finishedPhases = useJourneyStore((s) => s.history.length);

  // Every visit starts at the door with the flap down, which keeps the store and
  // the canvas's own gate set in step (the canvas boots with no gates open).
  //
  // Priya used to ask the level question here, before the first mission. The
  // city asks it at the gate now (ADR-006 §11.1) — one choice for the whole
  // city, and the room is already the right room by the time the door opens.
  //
  // The sitting is pulled down first. It is the one await on this path, and it
  // happens behind the door-opening line the room already shows, so a player who
  // walked out on question six on another device sits back down on question six.
  const [seasonIn, setSeasonIn] = useState(false);
  useEffect(() => {
    let live = true;
    setSessionTrack(BUILDING_ID, trackOrDefault());
    void hydrateSession(BUILDING_ID).finally(() => {
      if (!live) return;
      // The career is whatever was left behind; the room always restarts at the
      // door with the flap down, because the canvas boots with no gates open.
      const saved = resumeJourney();
      resetRoomState(saved.world);
      useTruck.setState({ open: null });
      // The food truck level goes in and out of the door. Coming back in is
      // carrying on, not starting the stage over with Tomas.
      if (saved.truck) {
        useRoomStore.getState().briefStage(saved.stageId);
        useRoomStore.getState().acceptStage(saved.stageId);
        backInside();
        // Nothing left to do at the truck: the next person comes to your table.
        if (truckNow() === null) takeYourPlace(saved.stageId);
      }
      // Somebody walking back into a career left part-way is told where they
      // got to. A first visit has the room's own opening instead.
      if (!(saved.truck && lastRun === saved.runId)) setRecap(recapFor(saved));
      lastRun = saved.runId;
      setSeasonIn(true);
      // Sittings that never reached the server are owed a score and the coins
      // that come with it. The door opening is when a connection is most likely
      // to be back.
      void retryUnsent();
    });
    return () => {
      live = false;
    };
  }, []);

  // The room reflects the career: a decision writes world state into the
  // journey, and the room is what draws it.
  useEffect(() => {
    if (!seasonIn) return;
    writeWorld(journeyWorld);
  }, [seasonIn, journeyWorld]);

  /**
   * A stage that has run out of things to ask closes itself.
   *
   * Deliberately automatic. A "finish" button implies something is being
   * computed and invites the player to wonder what; they have already made every
   * decision there was to make, and the grading, the revenue reveal and the
   * per-competency settle are the server's business rather than theirs.
   *
   * Gates are excluded because a gate *is* the pause — it shows three roads and
   * waits. The exit closes to bank the revenue, and then the report opens.
   */
  const stageKind = currentStage().kind;
  const stageHost = currentStage().hostNpc;
  /**
   * A stage somebody runs waits for you to go to them. Walking in is for
   * looking round; the interview starts when you tell Owen you are ready, a
   * shift when you go to Priya at the counter, a review when you sit back down
   * at Owen's table. Until then nothing is on screen and the room is yours to
   * walk, with a marker over the person you are wanted by (CafeCanvas).
   */
  const waitingForHost = awaitsHost(stageId, acceptedStageId);
  /**
   * On a shift at the till, each scene is a customer, and it opens when they
   * have walked up to you — not before (counterShift.ts, walkInView.ts).
   */
  const dueAtTill =
    !waitingForHost && consequence === null && sceneBeat === null && !thinking
      ? walkInNow(currentStage(), currentUnit())
      : null;
  /** The interviews you give start once all three are standing at the table. */
  const candidatesComing =
    seasonIn &&
    stageKind === "succession" &&
    !waitingForHost &&
    !stageIsDone() &&
    customerAtTill !== CANDIDATES_HERE;
  const customerComing =
    candidatesComing || (dueAtTill !== null && customerAtTill !== dueAtTill.key);
  /**
   * The argument is the one scene that is not brought to you: the room stays
   * yours to walk, and only a conversation you have started holds it still.
   */
  const dispute = useDispute();
  const disputing = seasonIn && !waitingForHost && disputeIsOn();
  /** The food truck: its step, when that step is not a question on screen here. */
  const truck = useJourneyStore((s) => s.truck);
  const taken = useJourneyStore((s) => s.taken);
  const truckTalk = useTruck((s) => s.open);
  const truckSaved = { truck, taken, world: journeyWorld };
  const truckStepNow = truckNow();
  const away =
    seasonIn &&
    !waitingForHost &&
    truckStepNow !== null &&
    consequence === null &&
    sceneBeat === null &&
    !thinking;
  /** Priya has the coffees, or something to say about the truck. */
  const priyaDue = away && stepWith(truckSaved) === "priya";
  const readyToClose = seasonIn && stageIsDone() && consequence === null && !thinking;
  useEffect(() => {
    if (!readyToClose || stageKind === "gate") return;
    let live = true;
    const closingStage = currentStage();
    void closeStage().then((outcome) => {
      if (!live) return;
      if (stageKind === "exit") {
        setReportOpen(true);
        return;
      }
      // The end of a level is four months gone, and the one place their
      // money is shown (ADR-007 §11). The career moves on underneath at
      // once — a review that waited to move it would close the stage twice if
      // the player left with it open.
      if (stageKind === "scenarios") {
        const s = useJourneyStore.getState();
        setMonthReview({
          stage: closingStage,
          books: outcome?.books ?? null,
          payslip: outcome?.payslip ?? null,
          trail: leftTrail(s.history),
          world: s.world,
        });
      }
      goToNextStage();
    });
    return () => {
      live = false;
    };
  }, [readyToClose, stageKind, stageId, index]);

  /**
   * A promotion stops the room for a breath. Only a move *up* — the posting is
   * a high-water mark — and only once the visit is under way, so loading a save
   * that is already further along is not a promotion.
   */
  const seenRole = useRef<Role | null>(null);
  useEffect(() => {
    if (!seasonIn) return;
    const prev = seenRole.current;
    seenRole.current = role;
    if (!prev || !outranks(role, prev)) return;
    const p = promotionFor(role);
    if (!p) return;
    setPromotion(p);
    audio.play("cafe_promo", { volume: 0.8 });
  }, [seasonIn, role]);

  /**
   * The room stops taking input while a panel is up.
   *
   * Every consumer already checked `inputLocked` — this file's own key handler
   * below, and the canvas's click-to-path and WASD paths — and `setInputLocked`
   * has existed on the room store all along. Nothing in the Café ever called
   * it, so the guard was built and never armed: a player could walk to Owen and
   * press E with a decision sheet open, and his speech bubble would stack
   * underneath it. `Enter` was the same bug in one keystroke, because the
   * textarea's handler stops the default but not the window listener.
   *
   * `fashion_brand/Interior.tsx` does this correctly and is the pattern copied
   * here. Locking during `closing` matters too: the stage-close await is the
   * one stretch with nothing on screen to click past.
   */
  const panelOpen =
    reportOpen ||
    historyOpen ||
    closing ||
    recap !== null ||
    promotion !== null ||
    monthReview !== null ||
    reading !== null ||
    (ready &&
      seasonIn &&
      !waitingForHost &&
      (disputing
        ? dispute.talk !== null
        : away
          ? truckTalk !== null
          : thinking ||
            consequence !== null ||
            sceneBeat !== null ||
            stageKind === "gate" ||
            !stageIsDone()));
  useEffect(() => {
    useRoomStore.getState().setInputLocked(panelOpen);
  }, [panelOpen]);

  /** The exit stage has nothing to ask, so it closes the moment you reach it. */
  useEffect(() => {
    if (seasonIn && stageKind === "exit" && !reportOpen) setReportOpen(true);
  }, [seasonIn, stageKind, reportOpen]);

  const gate = nearGateId ? (GATES.find((g) => g.id === nearGateId) ?? null) : null;
  const person = nearCastId ? castById(nearCastId) : null;
  const speaking = speakingToId ? castById(speakingToId) : null;
  const hostMember = stageHost ? castById(stageHost as never) : null;
  /** Where the waiting stage happens, in the room's words: "the counter". */
  const hostPlace = STATIONS.find((s) => s.id === currentStage().station)?.label ?? null;
  /**
   * Standing at the waiting stage's place counts as going to its host. Priya
   * works behind the counter and walks its length, so "go to the counter" has
   * to be enough on its own — waiting for her to drift within earshot is not a
   * way to start a shift.
   */
  const atStagePlace = waitingForHost && atStationOf(charCell, currentStage().station);
  /**
   * A shift you have been briefed on starts at its station, on your say-so —
   * "Start your shift" at the counter rather than another word with Priya.
   */
  const shiftReady = readyAtStation(stageId, acceptedStageId, briefedStageId);
  const atShiftStart = shiftReady && atStagePlace;
  /** This conversation is the host asking whether you are ready to start. */
  const inviting =
    speaking !== null &&
    speaking.id === stageHost &&
    hostInvites(stageId, acceptedStageId, briefedStageId);
  /** …or, for a shift, telling you what it is before you go and start it. */
  const briefing = inviting && needsBriefing(stageId, briefedStageId);

  // The list is rebuilt from where people are standing, so walking to Priya
  // means walking to Priya rather than to the spot she left. Anchors are the
  // fallback for the frame or two before the canvas has reported in.
  // One destination and two people. It used to carry six stations and four
  // noticeboards, which read as a to-do list rather than as a way of crossing
  // the room without a mouse.
  // Regulars who walk up to the till on a shift are not at their usual places.
  const walkingIn = walkInCast(currentStage());
  // While the argument is on, the list is the people to go to and the room; the
  // rest of the cast are not who you are here for, and the row stays short.
  const nav = disputing
    ? [
        ...placesFor(dispute).map((p) => ({
          id: `dispute_${p.talk}`,
          label: p.label,
          cell: p.cell,
        })),
        ...guideFor(role),
      ]
    : [
        ...(priyaDue ? [{ id: "truck_priya", label: "Priya", cell: PRIYA_FROM }] : []),
        ...guideWithCast(
          atAnchors(
            castFor(role).filter((id) => !walkingIn.has(id) && !(priyaDue && id === "priya")),
          ),
          guideFor(role),
        ),
      ];

  /**
   * The entry in that list the marker is pointing at, so somebody crossing the
   * room by the list is shown the same next place as somebody looking at it.
   */
  const wantedAt = panelOpen
    ? null
    : disputing
      ? `dispute_${placesFor(dispute)[0]?.talk}`
      : away
        ? priyaDue
          ? "truck_priya"
          : "st_door"
        : waitingForHost
          ? shiftReady
            ? currentStage().station
            : stageHost
          : null;

  /**
   * Leaving flushes the season first. "Leaving the building" and "closing the
   * laptop" have to have the same consequence, so the same flush is wired to
   * pagehide and to the tab going hidden — those are the paths where nothing
   * else is going to run.
   */
  const leaveNow = useCallback(() => {
    flushJourneyNow();
    onExit();
  }, [onExit]);

  /**
   * One prompt slot, three things competing for it. The door wins when you are
   * standing in it — leaving must never be harder than anything else in the room.
   * Then the flap, which has to beat the person behind it: Priya works at the
   * machine one cell from the hinge, and if she won there you could never lower
   * the flap from the staff side. Then people — which, in this room, means Owen,
   * and speaking to Owen is the interview.
   *
   * Reads live state rather than closing over props, so the keyboard and the
   * button can share it.
   */
  const act = useCallback(() => {
    const s = useRoomStore.getState();
    if (s.nearExit) {
      audio.play("ui_close");
      leaveNow();
    } else if (s.nearGateId) {
      toggleFlap();
    } else if (disputeTalkAt(s.charCell, s.acceptedStageId)) {
      audio.play("ui_open");
      openTalk(disputeTalkAt(s.charCell, s.acceptedStageId)!);
    } else if (nearPriya(s.charCell) && priyaIsDue(s.acceptedStageId)) {
      audio.play("ui_open");
      useTruck.setState({ open: "beat" });
    } else if (startableAt(s.charCell, s.acceptedStageId, s.briefedStageId)) {
      // Briefed, and at the shift's station: clock on.
      const { stageId: id } = useJourneyStore.getState();
      acceptStage(id);
      // Onto the spot itself: close enough to start is not always clear of
      // where the people coming to you will stand.
      takeYourPlace(id);
    } else if (
      waitingHostAt(s.charCell, s.acceptedStageId) &&
      hostInvites(useJourneyStore.getState().stageId, s.acceptedStageId, s.briefedStageId)
    ) {
      // At the waiting stage's place: its host asks whether you are ready.
      const { stageId: id } = useJourneyStore.getState();
      invite(currentStage().hostNpc as CastId, id);
    } else if (s.nearCastId) {
      // The host of a stage that is waiting on you asks whether you are ready,
      // rather than making small talk.
      const { stageId: id } = useJourneyStore.getState();
      if (
        hostInvites(id, s.acceptedStageId, s.briefedStageId) &&
        currentStage().hostNpc === s.nearCastId
      ) {
        invite(s.nearCastId, id);
      } else {
        speakTo(s.nearCastId, useJourneyStore.getState().role === "candidate");
      }
    } else {
      // Nobody to talk to: something to read, if you are standing at it.
      const spot = lookAt(s.charCell);
      if (spot) {
        audio.play("ui_open");
        setReading(spot.id);
      }
    }
  }, [leaveNow]);

  useEffect(() => {
    const flush = () => flushJourneyNow();
    window.addEventListener("pagehide", flush);
    const onHidden = () => {
      if (document.visibilityState === "hidden") flush();
    };
    document.addEventListener("visibilitychange", onHidden);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", onHidden);
      // Unmounting is also leaving — the framework can take the interior away
      // without going through the door.
      flush();
    };
  }, []);

  // The beacon token is minted while the player is still in the room. Minting it
  // on the way out would put a round trip on the one path that must not have one,
  // and it expires in five minutes, so a long interview re-arms as it goes.
  useEffect(() => {
    if (!seasonIn) return;
    void armBeacon(BUILDING_ID);
  }, [seasonIn, stageId]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        // A panel closes first; only then does Escape mean "leave".
        //
        // Escape is owned HERE and not by each panel, because two listeners on
        // `window` cannot reliably stop one another: `stopPropagation` does
        // nothing between siblings on the same target, and the panel's listener
        // registers second so the room's would run first anyway. Pressing
        // Escape in the history panel used to walk the player out of the café.
        const s = useRoomStore.getState();
        if (recap) setRecap(null);
        else if (promotion) setPromotion(null);
        else if (monthReview) setMonthReview(null);
        else if (reading) setReading(null);
        else if (historyOpen) setHistoryOpen(false);
        else if (s.speakingToId) stopSpeaking();
        else if (useDispute.getState().talk) useDispute.setState({ talk: null });
        else if (useTruck.getState().open) useTruck.setState({ open: null });
        else leave();
        return;
      }
      if (e.key !== "e" && e.key !== "E" && e.key !== "Enter") return;
      // A held key is one press, not many. The E that opened the door from the
      // street keeps auto-repeating as the room mounts, and must not land on
      // whatever is in reach the moment it does — at the door, that is leaving.
      if (e.repeat) return;
      // Nothing to act on until the room is standing.
      if (!ready || !seasonIn) return;
      if (useRoomStore.getState().inputLocked) return;
      act();
    }
    function leave() {
      audio.play("ui_close");
      leaveNow();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [leaveNow, act, historyOpen, recap, promotion, monthReview, reading, ready, seasonIn]);

  const lookSpot = lookAt(charCell);
  const disputeTalk = disputing ? talkAt(dispute, charCell) : null;
  const prompt = nearExit
    ? "leave the café"
    : gate
      ? flapOpen
        ? gate.closePrompt
        : gate.openPrompt
      : disputeTalk
        ? promptFor(disputeTalk)
        : priyaDue && nearPriya(charCell)
          ? "talk to Priya"
          : atShiftStart
            ? invitationFor(stageId).accept
            : atStagePlace && hostMember && !shiftReady
              ? `talk to ${hostMember.name}`
              : person
                ? waitingForHost && !shiftReady && person.id === stageHost
                  ? `talk to ${person.name}`
                  : person.name
                : lookSpot
                  ? lookSpot.prompt
                  : null;

  return (
    // Transparent, and click-through by default. The room is drawn into the
    // city's own canvas underneath this layer, so an opaque background would
    // hide it and a solid hit area would swallow every click meant for it.
    // Interactive children opt back in with `pointer-events-auto`.
    <div className="theme-cafe pointer-events-none absolute inset-0 z-20 animate-fade-in text-text">
      {/* If the room cannot be built there is nothing to stand in, so we go back
          to the street rather than hold the door-opening line forever. The canvas
          has already given the city back by the time this fires. */}
      <CafeCanvas onReady={() => setReady(true)} onError={onExit} />

      {ready &&
        seasonIn &&
        !momentOpen &&
        !waitingForHost &&
        !customerComing &&
        (disputing ? (
          <ArgumentSheet />
        ) : away ? (
          truckTalk === null ? null : truckStepNow === "tray" ? (
            <Errand task="tray" onDone={() => useTruck.setState({ open: null })} />
          ) : (
            <Decision speaker={speakerOf("priya")} />
          )
        ) : pitchIsDue() ? (
          <Pitch />
        ) : (
          <Decision />
        ))}
      {ready && seasonIn && customerComing && (
        <div className="pointer-events-none absolute bottom-24 left-1/2 z-10 -translate-x-1/2 animate-slide-up rounded-full border border-gold/50 bg-surface/90 px-5 py-2 text-sm text-text shadow-lg backdrop-blur">
          <span className="text-gold">●</span>{" "}
          {candidatesComing
            ? "The three candidates are coming in…"
            : dueAtTill?.who
              ? `${dueAtTill?.speaker.name} is coming over…`
              : "A customer is coming up to the till…"}
        </div>
      )}
      {ready &&
        seasonIn &&
        !momentOpen &&
        stageKind === "qa" &&
        consequence === null &&
        !waitingForHost && <QA />}
      {ready && seasonIn && !momentOpen && stageKind === "gate" && <Gate />}
      {reportOpen && <Report onClose={leaveNow} />}
      {historyOpen && <PhaseHistory onClose={() => setHistoryOpen(false)} />}

      {/* The stage-close window. The question card has unmounted and the gate
          has not mounted yet, and the grader may take tens of seconds — before
          this, the room showed nothing at all for that whole stretch. */}
      {ready && seasonIn && closing && !reportOpen && <SettlingView />}

      {/* The in-between moments, over everything else in the room. */}
      {ready && seasonIn && monthReview && (
        <MonthReview data={monthReview} onClose={() => setMonthReview(null)} />
      )}
      {ready && seasonIn && promotion && (
        <PromotionCard promotion={promotion} onClose={() => setPromotion(null)} />
      )}
      {ready && seasonIn && recap && (
        <WelcomeBack name={playerName} recap={recap} onClose={() => setRecap(null)} />
      )}

      {(!ready || !seasonIn) && (
        <div className="absolute inset-0 grid place-items-center bg-surface-2">
          <WorkingLine>Pushing the door open…</WorkingLine>
        </div>
      )}

      {/* Where you are, in the room's own words, and what you are doing here.
          On its own panel: the camera is close, so the lit floor runs
          behind it. */}
      <div className="pointer-events-none absolute left-3 top-3 z-10 max-w-[17.5rem] rounded-2xl border border-line/80 bg-surface/95 px-3.5 py-3 shadow-lg shadow-text/15">
        <p className="font-display text-lg font-semibold text-gold">{manifest.displayName}</p>
        <p className="text-xs uppercase tracking-widest text-muted">{zoneAt(charCell).label}</p>
        {ready && seasonIn && (
          <p className="mt-0.5 text-xs tabular-nums text-muted">{cafeCalendar(stageId, role)}</p>
        )}
        {/* While a stage waits, one quiet line under its title says who it is
          waiting with and where — enough to find them, not enough to feel like
          a queue. */}
        {ready && seasonIn && (
          <StageChip
            note={
              disputing
                ? disputeNote(dispute)
                : away
                  ? indoorNote(truckSaved)
                  : waitingForHost && shiftReady && !hostMember
                    ? `Go to ${hostPlace ?? "your station"} when you're ready.`
                    : waitingForHost && hostMember
                      ? stageId === START_STAGE
                        ? `${hostMember.name} is ready for you whenever you are. Look around first — read the menu, or have a word with the staff.`
                        : shiftReady
                          ? `Go to ${hostPlace ?? "your station"} and start when you're ready.`
                          : needsBriefing(stageId, briefedStageId)
                            ? `${hostMember.name} wants a word before you start.`
                            : `Go to ${hostMember.name}${hostPlace ? ` at ${hostPlace}` : ""} when you're ready to start.`
                      : null
            }
          />
        )}
      </div>

      {/* The door is never blocked — you can always go, from anywhere. */}
      <button
        onClick={() => {
          audio.play("ui_close");
          leaveNow();
        }}
        className="pointer-events-auto absolute right-5 top-5 z-10 flex items-center gap-2 rounded-full border border-line/70 bg-surface/95 shadow-md shadow-text/15 px-4 py-2 text-sm text-text backdrop-blur hover:brightness-110"
      >
        <Icon name="home" className="h-4 w-4" />
        Back to the street
        <span className="rounded bg-line/50 px-1.5 py-0.5 text-xs text-muted">Esc</span>
      </button>

      {/*
        Looking back at a finished phase. Hidden until there is one, because a
        button that opens an empty panel teaches a player to stop pressing it.
        Placed under the door rather than beside a question: this is something
        you go and look up, not part of answering.
      */}
      {ready && seasonIn && finishedPhases > 0 && !reportOpen && (
        <button
          onClick={() => {
            audio.play("ui_open");
            setHistoryOpen(true);
          }}
          className="pointer-events-auto absolute right-5 top-[4.25rem] z-10 flex items-center gap-2 rounded-full border border-line/70 bg-surface/95 shadow-md shadow-text/15 px-4 py-1.5 text-xs text-muted backdrop-blur transition hover:border-gold/40 hover:text-text"
        >
          What I have answered
        </button>
      )}

      {prompt && !speaking && !customerComing && dispute.talk === null && !panelOpen && (
        <div className="pointer-events-none absolute bottom-24 left-1/2 z-10 -translate-x-1/2 animate-slide-up">
          <button
            onClick={act}
            className="pointer-events-auto rounded-full border border-gold bg-surface/95 px-5 py-2.5 text-sm text-text shadow-lg backdrop-blur"
          >
            <span className="font-semibold text-gold">{prompt}</span>
            <span className="ml-2 rounded-md bg-gold px-2 py-0.5 text-xs font-bold text-ink">
              E
            </span>
          </button>
        </div>
      )}

      {/* Guided navigation (PRD §14.2): cross the room without steering. The
          room's own words, never "object_04". */}
      <nav
        aria-label="Places in the café"
        className="pointer-events-none absolute bottom-4 left-5 right-5 z-10 flex flex-wrap items-center gap-1.5 md:right-64"
      >
        <span className="rounded-full bg-surface/95 px-2.5 py-1 text-xs uppercase tracking-widest text-muted">
          go to
        </span>
        {nav.map((s) => (
          <button
            key={s.id}
            onClick={() => useRoomStore.getState().setWalkTo(s.cell)}
            aria-current={s.id === wantedAt ? "step" : undefined}
            className={`pointer-events-auto rounded-full border px-2.5 py-1 text-xs hover:border-gold ${
              s.id === wantedAt
                ? "border-gold bg-gold font-medium text-ink"
                : "border-line/70 bg-surface/95 text-muted hover:text-text"
            }`}
          >
            {s.label}
          </button>
        ))}
      </nav>

      <p className="pointer-events-none absolute bottom-4 right-5 z-10 hidden rounded-full bg-surface/95 px-2.5 py-1 text-xs text-muted md:block">
        WASD or click to move · E to interact
      </p>

      {/* Somebody talking to you, in the same box as everything else people
          say here: their portrait behind it, their name on it, the line typed
          out. A host with a stage waiting asks whether you are ready instead. */}
      {speaking && (
        <Sheet
          label={`${speaking.name} is speaking`}
          speaker={speakerFor(speaking.id)}
          line={spokenLine}
        >
          {inviting ? (
            <div className="flex flex-wrap items-center gap-2">
              <button
                autoFocus
                onClick={() => (briefing ? briefStage(stageId) : acceptStage(stageId))}
                className="rounded-lg bg-gold px-5 py-2 text-sm font-medium text-ink transition hover:brightness-110"
              >
                {briefing
                  ? (invitationFor(stageId).brief?.ok ?? "Got it")
                  : invitationFor(stageId).accept}
              </button>
              <button
                onClick={stopSpeaking}
                className="rounded-lg border border-line/70 px-5 py-2 text-sm text-muted hover:border-gold/60 hover:text-text"
              >
                Not yet
                <span className="ml-2 rounded bg-line/50 px-1.5 py-0.5 text-[10px]">Esc</span>
              </button>
            </div>
          ) : (
            <button
              autoFocus
              onClick={stopSpeaking}
              className="rounded-lg bg-gold px-6 py-2 text-sm font-medium text-ink transition hover:brightness-110"
            >
              Okay
              <span className="ml-2 rounded bg-ink/15 px-1.5 py-0.5 text-[10px]">Esc</span>
            </button>
          )}
        </Sheet>
      )}

      {/* Something on the wall, read in the room's own box. */}
      {reading && <ReadingSheet id={reading} onClose={() => setReading(null)} />}

      {/* A change a sighted player sees must reach everyone else too. The city has
          no live region of its own yet, so the Café carries one. */}
      <p aria-live="polite" className="sr-only">
        {announcement.text}
      </p>
    </div>
  );
}

/**
 * The wait while a stage settles: whoever ran it, reading it back or cashing
 * up, when somebody did; the cup otherwise.
 */
function SettlingView() {
  const stage = currentStage();
  const lines = readingLines(stage);
  return lines ? <HostReading stage={stage} lines={lines} /> : <Waiting />;
}

/** The menu or the noticeboard, as it reads right now. */
function ReadingSheet({ id, onClose }: { id: LookId; onClose: () => void }) {
  const world = useJourneyStore((s) => s.world);
  const r = readingFor(id, world);
  return (
    <Sheet
      label={r.title}
      head={<h2 className="font-display text-lg font-semibold text-gold">{r.title}</h2>}
    >
      <ul className="space-y-1.5">
        {r.lines.map((l) => (
          <li
            key={l.text}
            className="flex items-baseline gap-3 border-b border-dashed border-line/50 pb-1.5 text-sm"
          >
            <span className="flex-1 text-text">{l.text}</span>
            {l.detail && <span className="tabular-nums text-gold">{l.detail}</span>}
          </li>
        ))}
      </ul>
      {r.note && <p className="mt-3 text-xs italic text-muted">{r.note}</p>}
      <button
        autoFocus
        onClick={() => {
          audio.play("ui_close");
          onClose();
        }}
        className="mt-4 rounded-lg bg-gold px-6 py-2 text-sm font-medium text-ink transition hover:brightness-110"
      >
        Okay
        <span className="ml-2 rounded bg-ink/15 px-1.5 py-0.5 text-[10px]">Esc</span>
      </button>
    </Sheet>
  );
}
