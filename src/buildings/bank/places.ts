// The bank's places up close: a picture card for each, with its parts numbered,
// what it is and when people use it.
//
// A card opens the first time you use a place, before the place itself does, so
// the explanation comes when it is useful. Rosa's tour (tour.ts) only points the
// places out; whoever skips it still gets every card. PlaceCard.tsx shows one;
// TourPictures.tsx draws the pictures.
//
// Every line explains; none advises.
import { PLACES_BEFORE, placeSeenKey, type BankProgress } from "./chapters";
import { STATION_OPENS } from "./stages";

export interface PlacePart {
  label: string;
  text: string;
}

export interface Place {
  /** The station it is (room.ts). */
  station: string;
  /** The card's title: the place's name. */
  title: string;
  /** Who works here, if anyone. */
  who?: string;
  /** What it is, in a sentence or two. */
  what: string;
  /** Its parts, numbered as on the picture. */
  parts: readonly PlacePart[];
  /** When people use it. */
  when: string;
}

export const PLACES: readonly Place[] = [
  {
    station: "st_welcome",
    title: "Welcome desk",
    who: "Rosa Calder",
    what: "The first stop for anyone who walks in. If you don't know where to go, ask here, and Rosa points you to the right counter.",
    parts: [
      { label: "Rosa", text: "Greets everyone and answers questions." },
      { label: "Help sign", text: "Look for it when you're not sure where to go." },
      { label: "Today's notices", text: "Opening hours and anything new at the bank." },
    ],
    when: "Any time you're unsure who to see.",
  },
  {
    station: "st_token",
    title: "Ticket machine",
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
  },
  {
    station: "st_forms",
    title: "Form table",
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
  },
  {
    station: "st_dropbox",
    title: "Cheque drop box",
    what: "A locked box for paying in cheques without queueing. The bank collects them, and the money is added once each cheque clears.",
    parts: [
      { label: "Slot", text: "Your cheque goes in here." },
      { label: "Envelope", text: "Write your account number on it, with the cheque inside." },
      { label: "\u201cCheques only\u201d", text: "Never put cash in a drop box." },
    ],
    when: "When you have a cheque and don't want to wait in the queue.",
  },
  {
    station: "st_atm",
    title: "ATMs",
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
  },
  {
    station: "st_printer",
    title: "Passbook printer",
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
  },
  {
    station: "st_rates",
    title: "Rates board",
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
  },
  {
    station: "st_manager",
    title: "Manager's office",
    who: "Mr Gregory Hale",
    what: "Mr Hale runs the branch. People come here for things the counters can't settle, like a payment they don't recognise.",
    parts: [
      { label: "Mr Hale", text: "The branch manager." },
      { label: "His desk", text: "Where your account's summary is kept." },
      { label: "Review sheet", text: "Four questions about what you've learned here." },
    ],
    when: "For a big question, or a problem with your account.",
  },
  {
    station: "st_window1",
    title: "Window 1 · Cash",
    who: "Mei Lin",
    what: "The cash counter. Hand over your slip and money to pay in, or a withdrawal slip to take money out. You get a receipt each time.",
    parts: [
      { label: "Mei", text: "The teller who handles cash." },
      { label: "Window sign", text: "\u201c1 · Cash\u201d: the A tickets come here." },
      { label: "Slip tray", text: "Your slip and your money go through here." },
      { label: "Receipt", text: "Proof of what was paid in or out." },
    ],
    when: "When your A ticket is called.",
  },
  {
    station: "st_window2",
    title: "Window 2 · Cheques and passbooks",
    who: "Omar Yusuf",
    what: "Omar pays in cheques, gives out chequebooks and updates passbooks. Window 3, beside it, is closed today.",
    parts: [
      { label: "Omar", text: "The teller for cheques and passbooks." },
      { label: "A cheque", text: "A written order to a bank to pay someone." },
      { label: "A passbook", text: "He can print it here too, if you're at the window." },
    ],
    when: "When your B ticket is called.",
  },
  {
    station: "st_accounts",
    title: "New Accounts",
    who: "Daniel Osei",
    what: "Where accounts are opened. Daniel checks your ID, helps with the application form and gives you your debit card. He also sends money for you, and helps if a card is lost.",
    parts: [
      { label: "ID card", text: "Proof of who you are. It must be valid." },
      { label: "Application form", text: "Name, address, phone, and your signature." },
      { label: "Debit card", text: "For the ATMs. It's linked to your account." },
      { label: "PIN pad", text: "You choose a secret 4-digit PIN here." },
    ],
    when: "To open an account, collect a card, send money, or report a problem.",
  },
  {
    station: "st_savings",
    title: "Savings & Deposits",
    who: "Farah Siddiqui",
    what: "Farah explains how savings earn interest, and sets up deposits that keep money for a fixed time at a higher rate.",
    parts: [
      { label: "Calculator", text: "Try an amount and a length of time." },
      { label: "Growth chart", text: "How the money builds, month by month." },
      { label: "Fixed deposit", text: "One sum, kept for a set time." },
      { label: "Recurring deposit", text: "The same amount paid in every month." },
    ],
    when: "When you want to see how money can grow.",
  },
  {
    station: "st_loans",
    title: "Loans",
    who: "Sofia Reyes",
    what: "Sofia handles borrowing. Before any loan she shows your credit score and the full cost, interest included, so you know what you'd pay back.",
    parts: [
      { label: "Credit score dial", text: "From 300 to 900: how reliable your record looks." },
      { label: "Loan quote", text: "What you borrow, and what you pay back in all." },
      { label: "Instalments", text: "The same payment, each month, until it's repaid." },
    ],
    when: "When someone is thinking about borrowing.",
  },
  {
    station: "st_guard",
    title: "Security",
    who: "Ben Carter",
    what: "Ben keeps the bank safe, and knows the tricks people use to steal money, like fake messages asking for your PIN.",
    parts: [
      { label: "Ben", text: "Ask him if anything looks wrong." },
      { label: "Covered keypad", text: "Hide your PIN with your other hand as you type." },
      { label: "Your PIN is yours", text: "Nobody from the bank will ever ask for it." },
    ],
    when: "If something looks wrong, or someone asks for your details.",
  },
];

export const placeAt = (station: string): Place | undefined =>
  PLACES.find((p) => p.station === station);

/**
 * The card to show before this place is used, or null if there is none to show.
 *
 * Rosa's own waits until her tour is behind you, taken or skipped: on a first
 * visit she is one step from pointing her desk out herself. A save from before
 * the cards came in has used the places of the chapters it has done, so it only
 * gets the ones still ahead of it.
 */
export function placeDue(station: string | null, p: BankProgress): Place | null {
  const place = station ? placeAt(station) : undefined;
  if (!place || p.seen?.has(placeSeenKey(place.station))) return null;
  if (place.station === "st_welcome" && !p.chapters.has(1)) return null;
  if (p.seen?.has(PLACES_BEFORE) && p.chapters.has(STATION_OPENS[place.station] ?? 1)) return null;
  return place;
}
