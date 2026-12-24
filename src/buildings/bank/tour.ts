// Rosa's walking tour (chapter 1), as data.
//
// You walk round the bank with Rosa. At each stop an orange marker lights up on
// the floor; Rosa walks over and waits beside it, and when you step onto it a
// picture card opens: a drawing of the place with its parts numbered, what it
// is, when people use it, and when you will use it on your own journey here.
// WalkingTour.tsx runs it; TourPictures.tsx draws the pictures.
//
// The stops go round the hall in walking order, door to door, so you are never
// sent back across the room. Every line explains; none advises.
//
// Nobody has to take it. It can be skipped before it starts (skipTour) or ended
// at any stop, and Rosa will give it again whenever she is asked.
import { recordChapters, useBankProgress } from "./chapters";
import { markTried } from "./nextStep";
import { useRoomStore } from "./roomStore";

export interface TourPart {
  label: string;
  text: string;
}

export interface TourStop {
  /** The station you walk to (room.ts). Its marker is where you stand. */
  station: string;
  /** The card's title: the place's name. */
  title: string;
  /** Who works here, if anyone. */
  who?: string;
  /** What Rosa says while you walk over. */
  walk: string;
  /** What it is, in a sentence or two. */
  what: string;
  /** Its parts, numbered as on the picture. */
  parts: readonly TourPart[];
  /** When people use it. */
  when: string;
  /** When you will use it, here. */
  journey: string;
}

export const TOUR: readonly TourStop[] = [
  {
    station: "st_welcome",
    title: "Welcome desk",
    who: "Rosa Calder",
    walk: "Step onto the orange marker by my desk, and we'll begin.",
    what: "The first stop for anyone who walks in. If you don't know where to go, ask here, and Rosa points you to the right counter.",
    parts: [
      { label: "Rosa", text: "Greets everyone and answers questions." },
      { label: "Help sign", text: "Look for it when you're not sure where to go." },
      { label: "Today's notices", text: "Opening hours and anything new at the bank." },
    ],
    when: "Any time you're unsure who to see.",
    journey: "You're here now. Rosa walks you round every part of the bank, one stop at a time.",
  },
  {
    station: "st_token",
    title: "Ticket machine",
    walk: "First, the ticket machine, just along from my desk.",
    what: "Banks serve people in turn. Press a button, take a ticket, and wait until the screen above the counters shows your number.",
    parts: [
      { label: "Button A", text: "Cash in and cash out, at window 1." },
      { label: "Button B", text: "Cheques and passbooks, at window 2." },
      { label: "Ticket slot", text: "Your numbered ticket comes out here, like A-045." },
      {
        label: "\u201cNow serving\u201d screen",
        text: "Shows the number being called, and which window to go to.",
      },
    ],
    when: "Before you go to window 1 or window 2.",
    journey: "Chapter 3: you take an A ticket to pay your money in.",
  },
  {
    station: "st_forms",
    title: "Form table",
    walk: "Now the table with the forms.",
    what: "Paper slips for paying money in and taking it out. Fill one in here, then hand it over at the counter.",
    parts: [
      { label: "Deposit slip", text: "For putting money into your account." },
      { label: "Withdrawal slip", text: "For taking money out." },
      { label: "Amount in figures", text: "The number, like $40." },
      {
        label: "Amount in words",
        text: "The same amount written out: \u201cforty dollars only\u201d.",
      },
      { label: "Signature", text: "Your name, signed, so the bank knows it's you." },
    ],
    when: "Every time you use window 1.",
    journey: "Chapter 3: you fill in your first deposit slip.",
  },
  {
    station: "st_dropbox",
    title: "Cheque drop box",
    walk: "Over to the left wall. First, the cheque drop box.",
    what: "A locked box for paying in cheques without queueing. The bank collects them, and the money is added once each cheque clears.",
    parts: [
      { label: "Slot", text: "Your cheque goes in here." },
      { label: "Envelope", text: "Write your account number on it, with the cheque inside." },
      { label: "\u201cCheques only\u201d", text: "Never put cash in a drop box." },
    ],
    when: "When you have a cheque and don't want to wait in the queue.",
    journey: "Chapter 5: someone gives you a cheque to pay in.",
  },
  {
    station: "st_atm",
    title: "ATMs",
    walk: "Next along the wall: the ATMs.",
    what: "Cash machines you use yourself, with your debit card and PIN. They work even when the counters are closed.",
    parts: [
      { label: "Screen", text: "Tells you what to do, step by step." },
      { label: "Side keys", text: "Choose what's written beside them on the screen." },
      { label: "Card slot", text: "Your card goes in here, and comes back out." },
      { label: "Keypad", text: "Type your PIN and amounts. Cover it with your other hand." },
      { label: "Cash tray", text: "Your notes come out here." },
      { label: "Receipt slot", text: "A paper slip showing what you took and your balance." },
    ],
    when: "When you need cash, or want to check your balance.",
    journey: "Chapter 4: the machine shows you each step the first time.",
  },
  {
    station: "st_printer",
    title: "Passbook printer",
    walk: "Beside them, the passbook printer.",
    what: "Your passbook is your account's record on paper. Put it in, and every new payment in or out is printed onto the next lines.",
    parts: [
      { label: "Passbook slot", text: "Open your passbook at the last page and slide it in." },
      { label: "Screen", text: "Says when it's printing, and when it's done." },
      {
        label: "A printed line",
        text: "Date, what it was, money in, money out, and your balance after it.",
      },
    ],
    when: "Whenever you want your passbook up to date. No ticket needed.",
    journey: "Chapter 3: right after your first deposit.",
  },
  {
    station: "st_rates",
    title: "Rates board",
    walk: "Up the wall, the rates board.",
    what: "What the bank pays you on savings, and what it charges on loans, as a percentage. Meridian shows its rates per month. The leaflet rack nearby explains each service in plain words.",
    parts: [
      { label: "Savings rate", text: "What your savings account earns each month." },
      {
        label: "Fixed deposit rates",
        text: "Higher, for money locked away for 3, 6 or 12 months.",
      },
      { label: "Loan rates", text: "What borrowing costs each month, by credit score." },
      { label: "Leaflets", text: "Free guides to interest, cheques, cards and scams." },
    ],
    when: "Before choosing a savings plan or a loan, to compare.",
    journey: "Chapters 7 and 8: Farah and Sofia use these numbers with you.",
  },
  {
    station: "st_manager",
    title: "Manager's office",
    who: "Mr Gregory Hale",
    walk: "Now to the glass office at the back.",
    what: "Mr Hale runs the branch. People come here for things the counters can't settle, like a payment they don't recognise.",
    parts: [
      { label: "Mr Hale", text: "The branch manager." },
      { label: "His desk", text: "Where your account's summary is kept." },
      { label: "Review sheet", text: "Four questions about what you've learned here." },
    ],
    when: "For a big question, or a problem with your account.",
    journey: "Chapter 10, the last one: his review of everything you've learned.",
  },
  {
    station: "st_window1",
    title: "Window 1 · Cash",
    who: "Mei Lin",
    walk: "Across to the counters. Window 1 first.",
    what: "The cash counter. Hand over your slip and money to pay in, or a withdrawal slip to take money out. You get a receipt each time.",
    parts: [
      { label: "Mei", text: "The teller who handles cash." },
      { label: "Window sign", text: "\u201c1 · Cash\u201d: the A tickets come here." },
      { label: "Slip tray", text: "Your slip and your money go through here." },
      { label: "Receipt", text: "Proof of what was paid in or out." },
    ],
    when: "When your A ticket is called.",
    journey: "Chapter 3: your first deposit.",
  },
  {
    station: "st_window2",
    title: "Window 2 · Cheques and passbooks",
    who: "Omar Yusuf",
    walk: "Next door, window 2.",
    what: "Omar pays in cheques, gives out chequebooks and updates passbooks. Window 3, beside it, is closed today.",
    parts: [
      { label: "Omar", text: "The teller for cheques and passbooks." },
      { label: "A cheque", text: "A written order to a bank to pay someone." },
      { label: "A passbook", text: "He can print it here too, if you're at the window." },
    ],
    when: "When your B ticket is called.",
    journey: "Chapter 5: cheques, and how to spot a bad one.",
  },
  {
    station: "st_accounts",
    title: "New Accounts",
    who: "Daniel Osei",
    walk: "Now the desks on the right. New Accounts first.",
    what: "Where accounts are opened. Daniel checks your ID, helps with the application form and gives you your debit card. He also sends money for you, and helps if a card is lost.",
    parts: [
      { label: "ID card", text: "Proof of who you are. It must be valid." },
      { label: "Application form", text: "Name, address, phone, and your signature." },
      { label: "Debit card", text: "For the ATMs. It's linked to your account." },
      { label: "PIN pad", text: "You choose a secret 4-digit PIN here." },
    ],
    when: "To open an account, collect a card, send money, or report a problem.",
    journey: "Chapter 2: your very next stop, after this tour.",
  },
  {
    station: "st_savings",
    title: "Savings & Deposits",
    who: "Farah Siddiqui",
    walk: "Beside Daniel, Savings & Deposits.",
    what: "Farah explains how savings earn interest, and sets up deposits that keep money for a fixed time at a higher rate.",
    parts: [
      { label: "Calculator", text: "Try an amount and a length of time." },
      { label: "Growth chart", text: "How the money builds, month by month." },
      { label: "Fixed deposit", text: "One sum, kept for a set time." },
      { label: "Recurring deposit", text: "The same amount paid in every month." },
    ],
    when: "When you want to see how money can grow.",
    journey: "Chapter 7.",
  },
  {
    station: "st_loans",
    title: "Loans",
    who: "Sofia Reyes",
    walk: "And next to Farah, Loans.",
    what: "Sofia handles borrowing. Before any loan she shows your credit score and the full cost, interest included, so you know what you'd pay back.",
    parts: [
      { label: "Credit score dial", text: "From 300 to 900: how reliable your record looks." },
      { label: "Loan quote", text: "What you borrow, and what you pay back in all." },
      { label: "Instalments", text: "The same payment, each month, until it's repaid." },
    ],
    when: "When someone is thinking about borrowing.",
    journey: "Chapter 8.",
  },
  {
    station: "st_guard",
    title: "Security",
    who: "Ben Carter",
    walk: "Last one: Ben, by the door.",
    what: "Ben keeps the bank safe, and knows the tricks people use to steal money, like fake messages asking for your PIN.",
    parts: [
      { label: "Ben", text: "Ask him if anything looks wrong." },
      { label: "Covered keypad", text: "Hide your PIN with your other hand as you type." },
      { label: "Your PIN is yours", text: "Nobody from the bank will ever ask for it." },
    ],
    when: "If something looks wrong, or someone asks for your details.",
    journey: "Chapters 4 and 9: the ATM, and staying safe.",
  },
];

/** The cell Rosa makes for at the end, back at her desk. */
export const TOUR_HOME = "st_welcome";

// ── Running it ───────────────────────────────────────────────────────────────

/** Begin the tour: Rosa sets off for the first stop. */
export function startTour(): void {
  const s = useRoomStore.getState();
  s.setPanel(null);
  s.setTour({ stop: 0, card: false });
  s.setRosaGoal(TOUR[0].station);
  s.setGuideStation(TOUR[0].station);
}

/**
 * End it: Rosa goes back to her desk, and the room is yours again. Ending it
 * part-way the first time is skipping the rest.
 */
export function endTour(finished: boolean): void {
  const s = useRoomStore.getState();
  s.setTour(null);
  s.setRosaGoal(null);
  if (finished) markTried("tour");
  else if (!useBankProgress.getState().chapters.has(1)) skipTour();
}

/**
 * Skip the tour: chapter 1 is behind you, and Daniel's desk opens.
 *
 * The chapter is recorded here and not left for the room to notice, so nobody
 * gets a "Stage complete" card for something they skipped. Its quick check
 * waits for the next visit, as it does after "Later".
 */
export function skipTour(): void {
  const s = useRoomStore.getState();
  s.setPanel(null);
  s.putOffChecks(1);
  recordChapters([1]);
  markTried("tour");
  s.say(
    "Rosa: \u201cNo problem. Daniel at New Accounts will set up your account, and I've marked his desk. If you'd like the tour later, just ask me.\u201d",
  );
}
