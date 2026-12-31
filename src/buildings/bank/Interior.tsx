// Meridian Bank's interior — the DOM half. Owns the full-bleed layer, the
// prompts, the panels (talking to staff, the rates board, the leaflets), the
// queue, the live region and the keyboard, and hosts <BankCanvas> for the room.
// Default-exported because the framework mounts it through `lazy()`.
import { useEffect, useRef, useState } from "react";
import type { InteriorProps } from "@/framework/building/manifest";
import { audio } from "@/framework/audio/audioManager";
import { setMusicScore } from "@/framework/audio/musicController";
import { startBankAmbience } from "./ambience";
import { Icon } from "@/ui/Icon";
import { Modal } from "@/ui/Modal";
import { Portrait } from "@/ui/Portrait";
import { BankCanvas } from "./BankCanvas";
import { stationById, zoneAt } from "./room";
import { bankNextStep, markExplored, useExplored } from "./nextStep";
import { useCountUp } from "./money";
import { BankMapPanel, BankMinimap } from "./BankMap";
import { STAFF_ASKS, staffById, type StaffId } from "./cast";
import {
  actHere,
  openPlace,
  resetRoomState,
  tickQueue,
  ticketLabel,
  type TicketService,
  useRoomStore,
  type Panel,
} from "./roomStore";
import { LEAFLETS, RATES } from "./content";
import { AccountOpening } from "./AccountOpening";
import { CloseAccount, Passbook } from "./Passbook";
import { PassbookPrinter, Slip, TicketMachine } from "./Counter";
import { Atm } from "./Atm";
import { CashACheque, ChequeBookRequest, PayInCheque, SpotTheCheque } from "./ChequeDesk";
import { MyDeposits, OpenDeposit, SavingsCalculator } from "./FarahDesk";
import { SalarySetting, TransferMoney } from "./Payments";
import { BorrowMoney, CreditReport, MyLoan } from "./SofiaDesk";
import {
  bankFinished,
  cardBlocked,
  hasDeposited,
  closeMonth,
  loadBank,
  passStages,
  somethingRunning,
  nextClearing,
  usableCard,
  useBankStore,
} from "@/framework/bank/bankStore";
import { ChangeAccountType, LostCard, ReportScam } from "./AccountCare";
import { dueMoment, markSeen, useSeenMoments } from "./moments";
import { MomentCard } from "./MomentCard";
import { BEN_IGNORED, scamToReport } from "./scam";
import { hydrateSession } from "@/framework/session/sync";
import {
  BANK_BUILDING_ID,
  chapterById,
  chaptersDoneNow,
  type ChapterId,
  checkDue,
  introDue,
  recordIntro,
  forgetAccountProgress,
  loadBankProgress,
  recordChapters,
  useBankProgress,
  withoutAccount,
} from "./chapters";
import { QuickCheck, QuickCheckOffer } from "./QuickCheck";
import { Roadmap } from "./Roadmap";
import { WaitingSeat } from "./WaitingSeat";
import { WalkingTour } from "./WalkingTour";
import { PlaceCard } from "./PlaceCard";
import { placeAt } from "./places";
import { StageCompleteCard } from "@/ui/StageCompleteCard";
import { TimePassedCard } from "./TimePassedCard";
import { stagesDue } from "./bankTime";
import { bankCalendar } from "@/framework/city/calendar";
import { STATION_OPENS, stageTasks, stationOpen, type TaskInput } from "./stages";
import { BankStageIntro } from "./BankStageIntro";
import { HaleReview, QueryTransaction, SummaryCard, YearInMoneyPanel } from "./HaleOffice";
import { reviewMissing, reviewOpen } from "./hale";
import { skipTour, startTour, TOUR } from "./tour";
import { WorkButton, WorkingLine } from "@/ui/Working";

/** How often the queue moves while you hold a ticket. */
const QUEUE_STEP_MS = 3000;
/** How long a station's note stays on screen. */
const NOTE_MS = 6500;
/** A line of news under the Next card. The room behind it can be light or dark. */
const STATUS_PILL =
  "mt-2 w-fit rounded-full border border-line/70 bg-surface/90 px-3 py-1.5 text-xs text-text shadow-sm backdrop-blur";
/**
 * The bank's sound while you are inside: its own music in place of the
 * street's, and the hall's chimes, announcements and counting machine.
 */
function useBankSound(): void {
  useEffect(() => {
    setMusicScore("bank");
    const stop = startBankAmbience();
    return () => {
      stop();
      setMusicScore("city");
    };
  }, []);
}

export default function BankInterior({ manifest, onExit }: InteriorProps) {
  const [ready, setReady] = useState(false);
  const panel = useRoomStore((s) => s.panel);
  const charCell = useRoomStore((s) => s.charCell);
  const nearExit = useRoomStore((s) => s.nearExit);
  const nearStationId = useRoomStore((s) => s.nearStationId);
  const announcement = useRoomStore((s) => s.announcement);
  const note = useRoomStore((s) => s.note);
  const queue = useRoomStore((s) => s.queue);
  const tour = useRoomStore((s) => s.tour);
  const roadmap = useRoomStore((s) => s.roadmap);
  /** The roadmap, up by itself after a chapter: the next card waits for it. */
  const peeking = roadmap?.kind === "peek";

  useEffect(() => {
    resetRoomState();
    // Read the account on the way in. That also pays in any cheque that cleared
    // while the player was away, so the passbook is up to date before they ask.
    loadBank().catch(() =>
      useRoomStore
        .getState()
        .say("The bank's systems are slow today. Your account will show up in a moment."),
    );
  }, []);

  useBankSound();

  // Your chapters (chapters.ts): this browser's copy at once, then the
  // server's, so they follow you from another device.
  const [progressIn, setProgressIn] = useState(false);
  useEffect(() => {
    let live = true;
    loadBankProgress();
    void hydrateSession(BANK_BUILDING_ID).finally(() => {
      if (!live) return;
      loadBankProgress();
      setProgressIn(true);
    });
    return () => {
      live = false;
    };
  }, []);
  const later = useRoomStore((s) => s.checksLater);

  const account = useBankStore((s) => s.account);
  const statement = useBankStore((s) => s.statement);
  const bankLoaded = useBankStore((s) => s.loaded);
  const cheques = useBankStore((s) => s.cheques);
  const heldCheque = account
    ? cheques.find((c) => c.direction === "in" && c.status === "held")
    : undefined;
  const clearsAt = nextClearing(cheques);
  const seated = useRoomStore((s) => s.seated);
  const deposits = useBankStore((s) => s.deposits);
  const rules = useBankStore((s) => s.rules);
  const loans = useBankStore((s) => s.loans);
  const bankBusy = useBankStore((s) => s.busy);
  const explored = useExplored();
  const seenMoments = useSeenMoments();
  const saved = useBankProgress();
  const progress = bankLoaded && account === null ? withoutAccount(saved) : saved;
  // A scripted scene (chapter 5): played once, when nothing else is open.
  const moment =
    ready && bankLoaded
      ? dueMoment(
          { hasAccount: account !== null, cheques, atmDone: progress.chapters.has(4) },
          seenMoments,
        )
      : null;
  const reviewIsOpen = reviewOpen(progress);
  const passedReview = bankFinished(account);
  const guide = bankLoaded
    ? bankNextStep({
        hasAccount: account !== null,
        deposited: hasDeposited(statement),
        hasCard: usableCard(account) !== null,
        cardBlocked: cardBlocked(account),
        scamToReport: account?.scam === "flagged",
        heldCheque: heldCheque !== undefined,
        chequeClearing:
          clearsAt !== null && !cheques.some((c) => c.direction === "in" && c.status === "cleared"),
        printed: Boolean(account?.printedThrough),
        hasDeposits: deposits.length > 0,
        hasLoans: loans.length > 0,
        movedMoney:
          Boolean(account?.salaryToAccount) || statement.some((l) => l.kind === "transfer"),
        scamComing: Boolean(account?.cardIssuedAt) && !account?.scam,
        reviewReady: reviewIsOpen && !passedReview,
        reviewRetry: (account?.reviews.length ?? 0) > 0 && !passedReview,
        ticket:
          queue.ticket !== null && queue.service !== null
            ? {
                label: ticketLabel(queue.ticket, queue.service),
                service: queue.service,
                called: queue.calledTo !== null,
              }
            : null,
        // Cash out of the ATM counts however it was noticed, as it does for the
        // chapter: the card must not send you back to a stage you finished.
        explored: progress.chapters.has(4) ? new Set([...explored, "atmcash" as const]) : explored,
      })
    : null;

  // What the stage task lists look at.
  const tried = new Set(explored);
  if (account?.printedThrough) tried.add("printer");
  const taskInput: TaskInput = {
    account,
    statement,
    cheques,
    explored: tried,
    deposits: deposits.length,
    loans: loans.length,
    touring: tour !== null,
    reviewPassed: passedReview,
  };

  // A chapter is done once its main task is; it is never undone. A chapter
  // finished while you're here gets its "Stage complete" card; ones found done
  // on the way in (from another visit or device) don't. The card waits until
  // whatever you're using is closed: it never covers the ATM or a form.
  const primed = useRef(false);
  const doneCard = useRoomStore((s) => s.doneCard);
  useEffect(() => {
    if (!progressIn || !bankLoaded) return;
    if (account === null) forgetAccountProgress();
    const before = useBankProgress.getState().chapters;
    const now = chaptersDoneNow({
      account,
      statement,
      cheques,
      explored: tried,
      deposits: deposits.length,
      loans: loans.length,
    });
    const fresh = now.filter((c) => !before.has(c));
    // The card is queued before the chapter is recorded, so no render ever
    // sees the chapter done without its card waiting.
    if (primed.current && fresh.length > 0) {
      useRoomStore.setState({ doneCard: Math.max(...fresh) as ChapterId });
    }
    recordChapters(now);
    primed.current = true;
  }, [progressIn, bankLoaded, account, statement, cheques, explored, deposits, loans]); // eslint-disable-line react-hooks/exhaustive-deps
  // Not before both have answered: until then this may be an old game's list.
  const due = progressIn && bankLoaded ? checkDue(progress, later) : null;

  // The "Next stage" card: once per chapter, when the Next card first leads to
  // a chapter you haven't started, and only when nothing else is on screen.
  // Counted as seen the moment it opens, so however it is closed it stays gone.
  // The quick check for the stage just finished comes first, then this.
  // Chapters finished this moment but not recorded yet: hold every card
  // until the Stage complete card has had its turn.
  const unrecorded =
    progressIn &&
    bankLoaded &&
    chaptersDoneNow({
      account,
      statement,
      cheques,
      explored: tried,
      deposits: deposits.length,
      loans: loans.length,
    }).some((c) => !progress.chapters.has(c));
  const showDone = doneCard !== null && !panel && !tour;

  // Finishing a chapter moves the calendar on (bankTime.ts). It happens after
  // the Stage complete card, and every other card waits for it. If the bank
  // can't be reached it is left for the next visit: nothing is lost by waiting.
  const [timeStuck, setTimeStuck] = useState(false);
  const timeDue =
    progressIn && bankLoaded && !timeStuck ? stagesDue(account, rules, progress.chapters) : null;
  const passTimeNow =
    timeDue !== null && ready && doneCard === null && !unrecorded && !panel && !tour && !peeking;
  // Held from the asking until the card is up. The bank is read again before the
  // card opens, and without this the next stage's card would slip in between
  // and be counted as seen.
  const [passing, setPassing] = useState(false);
  useEffect(() => {
    if (!passTimeNow || !timeDue || passing) return;
    setPassing(true);
    passStages(timeDue)
      .then((passed) => {
        if (passed.months > 0) useRoomStore.getState().setPanel({ kind: "time_passed", passed });
      })
      .catch(() => setTimeStuck(true))
      .finally(() => setPassing(false));
  }, [passTimeNow]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!showDone || doneCard === null) return;
    useRoomStore.setState({ panel: { kind: "stage_done", chapter: doneCard }, doneCard: null });
  }, [showDone, doneCard]);
  // The order, when several are due at once: Stage complete, then the roadmap
  // moving you on to the next stop, then the months
  // that pass, then the scene (Marcus), then the quick check, then the next stage's card.
  const doneWaiting = doneCard !== null || unrecorded || timeDue !== null || passing || peeking;
  const offer = due !== null && !moment && !panel && !tour && !doneWaiting ? due : null;
  const introFor =
    progressIn &&
    ready &&
    !moment &&
    !panel &&
    !tour &&
    !doneWaiting &&
    (offer === null || offer === 10)
      ? introDue(progress, guide?.chapter ?? null)
      : null;
  useEffect(() => {
    if (introFor === null) return;
    recordIntro(introFor);
    useRoomStore.getState().setPanel({ kind: "stage_intro", chapter: introFor });
  }, [introFor]);

  // The room and the map light up whatever the card points at.
  useEffect(() => {
    if (tour) return; // the tour puts the marker on its own stops
    useRoomStore.getState().setGuideStation(guide?.station ?? null, `chapter ${guide?.chapter}`);
  }, [guide?.station, guide?.chapter, tour === null]); // eslint-disable-line react-hooks/exhaustive-deps
  // The one thing that changes the account on its own is a cheque clearing.
  // When it is due, read the bank again, so the money shows up without the
  // player having to leave and come back.
  useEffect(() => {
    if (!clearsAt) return;
    const wait = Math.max(1000, clearsAt.getTime() - Date.now() + 1500);
    const t = window.setTimeout(() => {
      const before = useBankStore.getState().statement[0]?.id;
      void loadBank()
        .then(() => {
          const latest = useBankStore.getState().statement[0];
          if (latest && latest.id !== before)
            useRoomStore.getState().say(`Your account: ${latest.note || latest.kind}.`);
        })
        .catch(() => undefined);
    }, wait);
    return () => window.clearTimeout(t);
  }, [clearsAt?.getTime()]); // eslint-disable-line react-hooks/exhaustive-deps

  // A panel over the room freezes the room.
  const tourCard = tour?.card ?? false;
  useEffect(() => {
    // "Show me around" at Rosa's desk starts her walking tour.
    if (panel?.kind === "tour") {
      startTour();
      return;
    }
    if (panel?.kind === "skip_tour") {
      skipTour();
      return;
    }
    useRoomStore.getState().setInputLocked(panel !== null || tourCard);
    // Trying something counts towards the "Next" card's tour.
    if (panel) markExplored(panel);
  }, [panel, tourCard]);

  // The queue moves while you hold a ticket that has not been called.
  const waiting = queue.ticket !== null && queue.calledTo === null;
  useEffect(() => {
    if (!waiting) return;
    const t = window.setInterval(tickQueue, QUEUE_STEP_MS);
    return () => window.clearInterval(t);
  }, [waiting]);

  // The cheque you sat down to wait for has landed: up you get.
  const clearing = clearsAt?.getTime() ?? null;
  const waitedFor = useRef<number | null>(null);
  useEffect(() => {
    const was = waitedFor.current;
    waitedFor.current = clearing;
    if (was !== null && was !== clearing && was <= Date.now())
      useRoomStore.getState().setSeated(false);
  }, [clearing]);

  // A station's note fades after a few seconds.
  const [shownNote, setShownNote] = useState<string | null>(null);
  useEffect(() => {
    if (!note.text) return;
    setShownNote(note.text);
    const t = window.setTimeout(() => setShownNote(null), NOTE_MS);
    return () => window.clearTimeout(t);
  }, [note]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        if (useRoomStore.getState().inputLocked) return;
        // Esc puts the roadmap away first; again, and you leave.
        if (useRoomStore.getState().roadmap) {
          audio.play("ui_close");
          useRoomStore.getState().setRoadmap(null);
          return;
        }
        leave();
        return;
      }
      // M opens the bank's own map — the city's has no business in here.
      if ((e.key === "m" || e.key === "M") && !e.repeat) {
        const st = useRoomStore.getState();
        if (st.panel?.kind === "map") {
          audio.play("ui_close");
          st.setPanel(null);
        } else if (!st.inputLocked) {
          audio.play("ui_open");
          st.setPanel({ kind: "map" });
        }
        return;
      }
      if (e.key !== "e" && e.key !== "E" && e.key !== "Enter") return;
      if (e.key === "Enter" && document.activeElement instanceof HTMLButtonElement) return;
      if (useRoomStore.getState().inputLocked) return;
      if (useRoomStore.getState().nearExit) leave();
      else actHere();
    }
    function leave() {
      audio.play("ui_close");
      onExit();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onExit]);

  const station = nearStationId ? stationById(nearStationId) : undefined;
  // A place for a later stage says so, instead of offering E.
  const locked =
    !nearExit &&
    station !== undefined &&
    station !== null &&
    !stationOpen(station.id, progress.chapters);
  const prompt = nearExit
    ? "leave the bank"
    : station
      ? locked
        ? `Opens in chapter ${STATION_OPENS[station.id]}`
        : station.prompt
      : null;
  const intro = nearExit ? null : (station?.intro ?? null);
  const close = () => {
    audio.play("ui_close");
    useRoomStore.getState().setPanel(null);
  };

  return (
    <div className="theme-bank pointer-events-none absolute inset-0 z-20 animate-fade-in">
      <BankCanvas onReady={() => setReady(true)} />

      {!ready && (
        <div className="absolute inset-0 grid place-items-center bg-ink">
          <WorkingLine>The heavy doors swing open…</WorkingLine>
        </div>
      )}

      <div className="pointer-events-none absolute left-5 top-5 z-10">
        <div className="inline-block rounded-xl bg-surface/90 px-3 py-1.5 shadow-sm backdrop-blur">
          <p className="font-display text-lg font-semibold leading-tight text-gold">
            {manifest.displayName}
          </p>
          <p className="text-xs uppercase tracking-widest text-muted">{zoneAt(charCell).label}</p>
          {account?.stageTime && (
            <p className="mt-0.5 text-xs tabular-nums text-muted">
              {bankCalendar(account.monthsSettled)}
            </p>
          )}
        </div>
        {guide && !tour && (
          <div
            key={guide.station}
            className="mt-2 max-w-[19rem] animate-slide-up rounded-xl border-l-4 border-[#f08c00] bg-surface/90 px-3 py-2 shadow-md backdrop-blur"
          >
            <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-[#b86200]">
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#f08c00]" />
              {guide.heading}
              <StageCount chapter={guide.chapter} input={taskInput} />
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-text">
              {guide.station === "st_dropbox" && heldCheque
                ? `A cheque for $${heldCheque.amount} from ${heldCheque.from}. Pay it in at the drop box by the wall, or take a B ticket for window 2.`
                : guide.line}
            </p>
            {!(nearStationId === guide.station) && (
              <p className="mt-1 text-[10px] text-muted">
                Follow the orange marker, or{" "}
                <button
                  onClick={() => {
                    const to = stationById(guide.station);
                    if (to) useRoomStore.getState().setWalkTo(to.cell);
                  }}
                  className="pointer-events-auto font-semibold text-[#b86200] underline underline-offset-2 hover:brightness-110"
                >
                  walk me there
                </button>
                .
              </p>
            )}
          </div>
        )}
        {clearsAt && (
          <p className={STATUS_PILL}>
            Cheque clearing · ready about{" "}
            {clearsAt.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
          </p>
        )}
        {offer !== null && offer !== 10 && (
          <QuickCheckOffer
            chapter={offer}
            onTake={() => useRoomStore.getState().setPanel({ kind: "quick_check", chapter: offer })}
            onLater={() =>
              useRoomStore.getState().putOffChecks(Math.max(offer, ...progress.chapters))
            }
          />
        )}
        {account && <PassbookPill balance={account.balance} />}
        {account && passedReview && somethingRunning(deposits, loans) && rules?.stageMonths && (
          <WorkButton
            working="Moving to next month…"
            disabled={bankBusy}
            title="Let a month pass, so your deposits and your loan move on"
            onClick={() => {
              audio.play("ui_click");
              return closeMonth(account)
                .then((passed) => {
                  if (passed.months > 0)
                    useRoomStore.getState().setPanel({ kind: "time_passed", passed });
                })
                .catch(() =>
                  useRoomStore.getState().say("The bank couldn't close the month. Try again."),
                );
            }}
            className="pointer-events-auto mt-2 block rounded-full border border-line/70 bg-surface/90 px-3 py-1.5 text-xs text-text shadow-sm backdrop-blur hover:border-gold/60 disabled:opacity-60"
          >
            Close the month
          </WorkButton>
        )}
        {queue.ticket !== null && (
          <p className={`${STATUS_PILL} tabular-nums`}>
            Your ticket {ticketLabel(queue.ticket, queue.service)}
            <span className="text-muted">
              {queue.calledTo !== null
                ? ` · go to window ${queue.calledTo}`
                : ` · now serving ${ticketLabel(queue.serving, queue.service)}`}
            </span>
          </p>
        )}
      </div>

      <button
        onClick={() => {
          audio.play("ui_close");
          onExit();
        }}
        className="pointer-events-auto absolute right-5 top-5 z-10 flex items-center gap-2 rounded-full border border-line/70 bg-surface/80 px-4 py-2 text-sm text-text backdrop-blur hover:brightness-110"
      >
        <Icon name="home" className="h-4 w-4" />
        Back to the street
        <span className="rounded bg-line/50 px-1.5 py-0.5 text-xs text-muted">Esc</span>
      </button>

      {shownNote && !panel && !roadmap && (
        <div
          className={`pointer-events-none absolute left-1/2 z-10 w-[min(36rem,calc(100vw-2rem))] -translate-x-1/2 animate-slide-up ${
            // Clear of the waiting-area card while you are sitting down, and of
            // the card for the place you are standing at.
            seated || (prompt && intro) ? "bottom-72" : "bottom-40"
          }`}
        >
          <p className="rounded-2xl border border-line/70 bg-surface/90 px-4 py-3 text-sm leading-relaxed text-text shadow-lg backdrop-blur">
            {shownNote}
          </p>
        </div>
      )}

      {seated && !panel && !tour && !roadmap && (
        <WaitingSeat queue={queue} clearsAt={clearsAt} onStand={() => void actHere()} />
      )}

      {prompt && !panel && !tour && !seated && !roadmap && (
        <div
          key={nearStationId ?? "exit"}
          className="pointer-events-none absolute bottom-24 left-1/2 z-10 -translate-x-1/2 animate-slide-up"
        >
          <button
            onClick={() => {
              if (!nearExit) return void actHere();
              audio.play("ui_close");
              onExit();
            }}
            className={`pointer-events-auto block max-w-[min(26rem,calc(100vw-2rem))] border border-gold/60 bg-surface/95 text-text shadow-lg backdrop-blur ${
              intro ? "rounded-2xl px-5 py-3 text-left" : "rounded-full px-5 py-2.5 text-sm"
            }`}
          >
            {intro && (
              <>
                <span className="block font-display text-base font-semibold text-text">
                  {intro.title}
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-muted">
                  {intro.blurb}
                </span>
              </>
            )}
            <span className={intro ? "mt-2 flex items-center gap-2 text-sm" : ""}>
              {locked ? (
                <Icon name="locked" className="h-4 w-4 text-muted" />
              ) : (
                <span className="rounded bg-gold px-1.5 py-0.5 text-xs font-semibold text-ink">
                  E
                </span>
              )}
              <span
                className={`font-semibold ${locked ? "text-muted" : "text-gold"} ${intro ? "" : "ml-2"}`}
              >
                {prompt}
              </span>
            </span>
          </button>
        </div>
      )}

      {!panel && (
        <BankMinimap
          highlight={tour ? TOUR[tour.stop].station : (guide?.station ?? null)}
          onOpen={() => {
            audio.play("ui_open");
            useRoomStore.getState().setPanel({ kind: "map" });
          }}
        />
      )}

      <p className="pointer-events-none absolute bottom-4 right-5 z-10 text-xs text-muted">
        WASD or click to move · E to use · M map
      </p>

      {!panel && !doneWaiting && moment && (
        <div className="pointer-events-auto">
          <MomentCard key={moment.id} moment={moment} onDone={() => markSeen(moment.id)} />
        </div>
      )}

      {panel && (
        <div className="pointer-events-auto">
          {panel.kind === "place" && (
            <PlaceCard
              place={placeAt(panel.station)!}
              onUse={() => void openPlace(panel.station)}
              onClose={close}
            />
          )}
          {panel.kind === "talk" && <Conversation staff={panel.staff} onClose={close} />}
          {panel.kind === "rates" && <RatesBoard onClose={close} />}
          {panel.kind === "leaflets" && <Leaflets onClose={close} />}
          {panel.kind === "map" && <BankMapPanel onClose={close} />}
          {panel.kind === "open_account" && <AccountOpening onClose={close} />}
          {panel.kind === "passbook" && <Passbook onClose={close} />}
          {panel.kind === "close_account" && <CloseAccount onClose={close} />}
          {panel.kind === "ticket" && <TicketMachine onClose={close} />}
          {panel.kind === "slip" && <Slip kind={panel.slip} onClose={close} />}
          {panel.kind === "printer" && <PassbookPrinter onClose={close} />}
          {panel.kind === "window2" && <PassbookPrinter atWindow onClose={close} />}
          {panel.kind === "atm" && <Atm coach={!progress.chapters.has(4)} onClose={close} />}
          {panel.kind === "payin" && <PayInCheque dropBox={panel.dropBox} onClose={close} />}
          {panel.kind === "cash_cheque" && <CashACheque onClose={close} />}
          {panel.kind === "chequebook" && <ChequeBookRequest onClose={close} />}
          {panel.kind === "spot" && <SpotTheCheque onClose={close} />}
          {panel.kind === "calculator" && (
            <SavingsCalculator
              onClose={close}
              onOpen={(kind) =>
                useRoomStore.getState().setPanel({ kind: "open_deposit", deposit: kind })
              }
            />
          )}
          {panel.kind === "open_deposit" && <OpenDeposit kind={panel.deposit} onClose={close} />}
          {panel.kind === "my_deposits" && <MyDeposits onClose={close} />}
          {panel.kind === "transfer" && <TransferMoney onClose={close} />}
          {panel.kind === "salary" && <SalarySetting onClose={close} />}
          {panel.kind === "credit" && <CreditReport onClose={close} />}
          {panel.kind === "borrow" && <BorrowMoney onClose={close} />}
          {panel.kind === "my_loan" && <MyLoan onClose={close} />}
          {panel.kind === "account_type" && <ChangeAccountType onClose={close} />}
          {panel.kind === "lost_card" && <LostCard onClose={close} />}
          {panel.kind === "report_scam" && <ReportScam onClose={close} />}
          {panel.kind === "stage_done" && (
            <StageCompleteCard
              eyebrow={`Chapter ${panel.chapter}`}
              title={chapterById(panel.chapter).title}
              done={stageTasks(panel.chapter, taskInput).map((t) => t.text)}
              next={
                panel.chapter < 10
                  ? `Next: chapter ${panel.chapter + 1}, ${chapterById((panel.chapter + 1) as ChapterId).title}.`
                  : undefined
              }
              onGo={() => {
                close();
                useRoomStore.getState().setRoadmap({ kind: "peek", from: panel.chapter });
              }}
            />
          )}
          {panel.kind === "time_passed" && <TimePassedCard passed={panel.passed} onGo={close} />}
          {panel.kind === "stage_intro" && (
            <BankStageIntro chapter={panel.chapter} onGo={close} onSkip={skipTour} />
          )}
          {panel.kind === "hale_review" && <HaleReview onClose={close} />}
          {panel.kind === "hale_summary" && <SummaryCard onClose={close} />}
          {panel.kind === "hale_year" && <YearInMoneyPanel onClose={close} />}
          {panel.kind === "hale_query" && <QueryTransaction onClose={close} />}
          {panel.kind === "quick_check" && (
            <QuickCheck key={panel.chapter} chapter={panel.chapter} onClose={close} />
          )}
        </div>
      )}

      {!panel && <WalkingTour />}

      <Roadmap
        progress={progress}
        leadingTo={guide?.chapter ?? null}
        hidden={
          !ready ||
          !progressIn ||
          !bankLoaded ||
          panel !== null ||
          (moment !== null && !doneWaiting) ||
          (tour?.card ?? false)
        }
        onCheck={(chapter) => useRoomStore.getState().setPanel({ kind: "quick_check", chapter })}
      />

      <p aria-live="polite" className="sr-only">
        {announcement.text}
      </p>
    </div>
  );
}

/** How far into the stage you are, on the Next card's heading: "Ch 2 · 1/2". */
function StageCount({ chapter, input }: { chapter: ChapterId; input: TaskInput }) {
  const tasks = stageTasks(chapter, input);
  const done = tasks.filter((t) => t.done).length;
  return (
    <span
      className="ml-auto pl-2 font-normal normal-case tracking-normal text-muted"
      title={`Chapter ${chapter}, ${chapterById(chapter).title}: ${done} of ${tasks.length} done`}
    >
      Ch {chapter} · {done}/{tasks.length}
    </span>
  );
}

/**
 * Your balance, always in the corner. When money comes or goes it counts to
 * the new figure, and the difference floats up beside it.
 */
function PassbookPill({ balance }: { balance: number }) {
  const shown = useCountUp(balance);
  const last = useRef(balance);
  const [delta, setDelta] = useState<{ amount: number; seq: number } | null>(null);
  useEffect(() => {
    const change = balance - last.current;
    last.current = balance;
    if (change !== 0) setDelta((d) => ({ amount: change, seq: (d?.seq ?? 0) + 1 }));
  }, [balance]);
  return (
    <button
      onClick={() => {
        audio.play("ui_open");
        useRoomStore.getState().setPanel({ kind: "passbook" });
      }}
      className="pointer-events-auto relative mt-2 flex items-center gap-2 rounded-full border border-line/70 bg-surface/90 px-3 py-1.5 text-xs text-text shadow-sm backdrop-blur hover:border-gold/60"
    >
      <span className="text-muted">Passbook</span>
      <span className="font-semibold tabular-nums text-gold">${shown}</span>
      {delta && (
        <span
          key={delta.seq}
          aria-hidden
          className={`pointer-events-none absolute -right-2 top-0 translate-x-full animate-float-up text-xs font-semibold tabular-nums ${
            delta.amount > 0 ? "text-success" : "text-danger"
          }`}
        >
          {delta.amount > 0 ? `+$${delta.amount}` : `-$${-delta.amount}`}
        </span>
      )}
    </button>
  );
}

/** Talking to someone: their portrait, and what they say, one line at a time. */
function Conversation({ staff, onClose }: { staff: StaffId; onClose: () => void }) {
  const member = staffById(staff);
  const [i, setI] = useState(0);
  // A question you asked: the answer takes the place of the line.
  const [asked, setAsked] = useState<number | null>(null);
  const account = useBankStore((s) => s.account);
  const queue = useRoomStore((s) => s.queue);
  const cheques = useBankStore((s) => s.cheques);
  const toured = useExplored().has("tour");
  const progress = useBankProgress();
  if (!member) return null;
  const { services, notice } = deskServices(staff, {
    hasAccount: account !== null,
    hasCard: usableCard(account) !== null,
    cardBlocked: cardBlocked(account),
    typeChanges: account?.typeChanges ?? 0,
    scamToReport: scamToReport(account),
    scamIgnored: account?.scam === "ignored",
    calledTo: queue.calledTo,
    waiting:
      queue.ticket !== null && queue.service !== null && queue.calledTo === null
        ? { label: ticketLabel(queue.ticket, queue.service), service: queue.service }
        : null,
    heldCheques: cheques.filter((c) => c.direction === "in" && c.status === "held").length,
    hasLoan: Boolean(account?.activeLoan),
    chequeLeaves: account?.chequeLeaves ?? 0,
    toured,
    reviewMissing: reviewMissing(progress),
    reviewed: (account?.reviews.length ?? 0) > 0,
    reviewPassed: bankFinished(account),
  });
  const asks = STAFF_ASKS[staff] ?? [];
  const last = i >= member.lines.length - 1;
  const next = () => {
    audio.play("ui_click");
    if (asked !== null) return void setAsked(null);
    if (last) onClose();
    else setI(i + 1);
  };

  return (
    <Modal onClose={onClose} width="md">
      <div className="flex gap-4">
        <Portrait look={member.look} artId={`bank_${member.id}`} className="h-36 w-auto shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-semibold text-gold">{member.name}</p>
          <p className="text-xs uppercase tracking-widest text-muted">{member.role}</p>
          {asked === null ? (
            <p key={i} className="mt-3 animate-fade-in text-sm leading-relaxed text-text">
              {member.lines[i]}
            </p>
          ) : (
            <div key={`ask${asked}`} className="mt-3 animate-fade-in">
              <p className="text-xs text-muted">You: "{asks[asked].q}"</p>
              <p className="mt-1 text-sm leading-relaxed text-text">"{asks[asked].a}"</p>
            </div>
          )}
          {asks.length > 0 && asked === null && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {asks.map((a, n) => (
                <button
                  key={a.q}
                  onClick={() => {
                    audio.play("ui_click");
                    setAsked(n);
                  }}
                  className="rounded-full border border-line/70 px-3 py-1 text-xs text-muted hover:border-gold/60 hover:text-text"
                >
                  Ask: {a.q}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
      {notice && (
        <p className="mt-4 rounded-xl border border-line/60 bg-surface-2/60 p-3 text-sm leading-relaxed text-muted">
          {notice}
        </p>
      )}
      {services.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2 border-t border-line/60 pt-4">
          {services.map((sv) => (
            <button
              key={sv.label}
              onClick={() => {
                audio.play("ui_open");
                useRoomStore.getState().setPanel(sv.open);
              }}
              className={
                sv.primary
                  ? "rounded-full bg-gold px-4 py-2 text-sm font-semibold text-ink hover:brightness-110"
                  : "rounded-full border border-line/70 px-4 py-2 text-sm text-muted hover:border-gold/60 hover:text-text"
              }
            >
              {sv.label}
            </button>
          ))}
        </div>
      )}
      <div className="mt-5 flex items-center justify-between">
        <span className="text-xs tabular-nums text-muted">
          {i + 1} / {member.lines.length}
        </span>
        <div className="flex gap-2">
          {i > 0 && asked === null && (
            <button
              onClick={() => setI(i - 1)}
              className="rounded-full border border-line/70 px-4 py-2 text-sm text-muted hover:text-text"
            >
              Back
            </button>
          )}
          <button
            autoFocus
            onClick={next}
            className="rounded-full bg-gold px-5 py-2 text-sm font-semibold text-ink hover:brightness-110"
          >
            {asked !== null ? "I see" : last ? "Thank you" : "Go on"}
          </button>
        </div>
      </div>
    </Modal>
  );
}

function RatesBoard({ onClose }: { onClose: () => void }) {
  return (
    <Modal onClose={onClose} width="md">
      <h2 className="font-display text-xl font-semibold text-gold">Today's rates</h2>
      <p className="mt-1 text-xs text-muted">
        Game rates: much higher than a real bank's, so you can watch money grow within the story.
      </p>
      <table className="mt-4 w-full text-sm">
        <thead>
          <tr className="text-left text-xs uppercase tracking-widest text-muted">
            <th className="pb-2 font-medium">Product</th>
            <th className="pb-2 font-medium">Rate</th>
            <th className="pb-2 font-medium">Good to know</th>
          </tr>
        </thead>
        <tbody>
          {RATES.map((r) => (
            <tr key={r.product} className="border-t border-line/60 align-top">
              <td className="py-2 pr-3 font-semibold text-text">{r.product}</td>
              <td className="py-2 pr-3 tabular-nums text-gold">{r.rate}</td>
              <td className="py-2 text-muted">{r.note}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-5 flex justify-end">
        <button
          autoFocus
          onClick={onClose}
          className="rounded-full bg-gold px-5 py-2 text-sm font-semibold text-ink hover:brightness-110"
        >
          Done
        </button>
      </div>
    </Modal>
  );
}

function Leaflets({ onClose }: { onClose: () => void }) {
  const [open, setOpen] = useState(0);
  const leaflet = LEAFLETS[open];
  return (
    <Modal onClose={onClose} width="md">
      <h2 className="font-display text-xl font-semibold text-gold">Leaflets</h2>
      <p className="mt-1 text-xs text-muted">Take one. They're free.</p>
      <div className="mt-4 flex flex-wrap gap-1.5">
        {LEAFLETS.map((l, i) => (
          <button
            key={l.title}
            onClick={() => setOpen(i)}
            aria-pressed={i === open}
            className={`rounded-full border px-3 py-1 text-xs ${
              i === open
                ? "border-gold bg-gold/15 text-text"
                : "border-line/70 text-muted hover:text-text"
            }`}
          >
            {l.title}
          </button>
        ))}
      </div>
      <article
        key={open}
        className="mt-4 animate-fade-in rounded-xl border border-line/60 bg-surface-2/50 p-4"
      >
        <h3 className="font-semibold text-text">{leaflet.title}</h3>
        {leaflet.body.map((p, i) => (
          <p key={i} className="mt-2 text-sm leading-relaxed text-muted">
            {p}
          </p>
        ))}
      </article>
      <div className="mt-5 flex justify-end">
        <button
          autoFocus
          onClick={onClose}
          className="rounded-full bg-gold px-5 py-2 text-sm font-semibold text-ink hover:brightness-110"
        >
          Done
        </button>
      </div>
    </Modal>
  );
}

interface DeskState {
  hasAccount: boolean;
  /** A card that works: issued and not blocked. */
  hasCard: boolean;
  /** The card was reported lost and hasn't been replaced yet. */
  cardBlocked: boolean;
  /** Switches of account type so far; one is free, and that's all. */
  typeChanges: number;
  /** The scam text is on the phone and can still be shown to Daniel. */
  scamToReport: boolean;
  /** The player deleted the scam text: Ben has a word about that. */
  scamIgnored: boolean;
  /** The window your ticket has been called to, if any. */
  calledTo: number | null;
  /** The ticket you hold that has not been called yet, as the screen shows it. */
  waiting: { label: string; service: TicketService } | null;
  /** Received cheques not paid in yet. */
  heldCheques: number;
  hasLoan: boolean;
  chequeLeaves: number;
  /** Rosa has shown you round already, or you skipped it. */
  toured: boolean;
  /** Chapters still to do before Mr Hale's review opens (2–8). */
  reviewMissing: number[];
  /** Mr Hale's review has been taken at least once. */
  reviewed: boolean;
  /** Its latest band reached Solid or Sharp. */
  reviewPassed: boolean;
}

interface Service {
  label: string;
  open: Panel;
  primary?: boolean;
}

/**
 * What a desk can do for you, depending on where you are with the bank, and a
 * line of what you need first when it can't do anything yet.
 */
function deskServices(staff: StaffId, st: DeskState): { services: Service[]; notice?: string } {
  switch (staff) {
    case "gregory": {
      if (!st.hasAccount)
        return {
          services: [],
          notice:
            "Once you're a customer, come and see me: I can go over your year in money with you, or explain any line in your passbook.",
        };
      const out: Service[] = [];
      if (st.reviewMissing.length === 0) {
        out.push({
          label: st.reviewPassed ? "Take the review again" : "The manager's review",
          open: { kind: "hale_review" },
          primary: !st.reviewPassed,
        });
        if (st.reviewed) out.push({ label: "My summary card", open: { kind: "hale_summary" } });
      }
      out.push({ label: "My year in money", open: { kind: "hale_year" } });
      out.push({ label: "Query a transaction", open: { kind: "hale_query" } });
      return {
        services: out,
        notice:
          st.reviewMissing.length > 0
            ? `My review is for customers who've seen the whole bank. Still to do: ${st.reviewMissing
                .map((c) => chapterById(c as ChapterId).title)
                .join(", ")}. Your chapters list shows where each one is.`
            : undefined,
      };
    }
    case "rosa":
      return {
        services: [
          { label: "Show me around", open: { kind: "tour" }, primary: !st.toured },
          ...(st.toured
            ? []
            : [{ label: "Skip the tour", open: { kind: "skip_tour" } } satisfies Service]),
        ],
      };
    case "daniel": {
      if (!st.hasAccount)
        return {
          services: [{ label: "Open an account", open: { kind: "open_account" }, primary: true }],
        };
      const out: Service[] = [];
      if (st.scamToReport)
        out.push({
          label: "Report a scam text",
          open: { kind: "report_scam" },
          primary: true,
        });
      if (!st.hasCard)
        out.push({
          label: st.cardBlocked ? "Get a new card" : "Collect my card",
          open: { kind: "open_account" },
          primary: !st.scamToReport,
        });
      out.push({ label: "Send money", open: { kind: "transfer" } });
      out.push({ label: "My salary", open: { kind: "salary" } });
      out.push({ label: "See my passbook", open: { kind: "passbook" } });
      if (st.hasCard) out.push({ label: "Report a lost card", open: { kind: "lost_card" } });
      if (st.typeChanges === 0)
        out.push({ label: "Change account type", open: { kind: "account_type" } });
      out.push({ label: "Close my account", open: { kind: "close_account" } });
      return { services: out };
    }
    case "mei":
      if (!st.hasAccount) {
        return {
          services: [],
          notice:
            "You'll need an account before I can pay anything in. Daniel at New Accounts will open one for you.",
        };
      }
      if (st.calledTo !== 1) {
        return {
          services: [],
          notice:
            st.waiting?.service === "cash"
              ? `You have ticket ${st.waiting.label}. Wait right here: I'll serve you as soon as the screen calls it.`
              : "Take an A ticket (cash) from the machine by the door. When the screen calls your number to window 1, I'll serve you.",
        };
      }
      return {
        services: [
          { label: "Deposit cash", open: { kind: "slip", slip: "deposit" }, primary: true },
          { label: "Withdraw cash", open: { kind: "slip", slip: "withdrawal" } },
        ],
      };
    case "sofia": {
      // Sofia's desk needs no ticket either.
      if (!st.hasAccount) {
        return {
          services: [],
          notice:
            "Loans are for customers with an account, once the bank has seen how they handle money. Daniel can open one for you.",
        };
      }
      return {
        services: [
          { label: "My credit score", open: { kind: "credit" }, primary: true },
          st.hasLoan
            ? { label: "My loan", open: { kind: "my_loan" } }
            : { label: "Borrow money", open: { kind: "borrow" } },
        ],
      };
    }
    case "farah": {
      // Farah's desk needs no ticket: you sit down and talk.
      const out: Service[] = [
        { label: "Compare my options", open: { kind: "calculator" }, primary: true },
      ];
      if (!st.hasAccount) {
        return {
          services: out,
          notice:
            "You'll need an account to open a deposit. The calculator works for anyone, though.",
        };
      }
      out.push({ label: "Open a fixed deposit", open: { kind: "open_deposit", deposit: "fd" } });
      out.push({
        label: "Start a recurring deposit",
        open: { kind: "open_deposit", deposit: "rd" },
      });
      out.push({ label: "My deposits", open: { kind: "my_deposits" } });
      return { services: out };
    }
    case "ben":
      return st.scamIgnored ? { services: [], notice: BEN_IGNORED } : { services: [] };
    case "omar": {
      // Practice is free and needs no queue: Omar has a minute between customers.
      const practise: Service = { label: "Practise: spot the bad cheque", open: { kind: "spot" } };
      if (!st.hasAccount) {
        return {
          services: [practise],
          notice:
            "Once you have an account, I'll do your cheques and keep your passbook up to date.",
        };
      }
      if (st.calledTo !== 2) {
        return {
          services: [practise],
          notice:
            st.waiting?.service === "desk"
              ? `You have ticket ${st.waiting.label}. Wait right here: I'll serve you as soon as the screen calls it.`
              : "Take a B ticket (cheques & passbooks) and I'll call you to window 2. Or use the printer or the cheque drop box by the wall: no queue.",
        };
      }
      const out: Service[] = [];
      if (st.heldCheques > 0)
        out.push({
          label: "Pay in a cheque",
          open: { kind: "payin", dropBox: false },
          primary: true,
        });
      out.push(
        st.chequeLeaves > 0
          ? { label: "Write a cheque", open: { kind: "cash_cheque" } }
          : { label: "Get a cheque book", open: { kind: "chequebook" } },
      );
      out.push({ label: "Update my passbook", open: { kind: "window2" } });
      out.push(practise);
      return { services: out };
    }
  }
  return { services: [] };
}
