// The "Next stage" card for each chapter (StageIntroCard): what the player is
// about to do, in three steps, and one tip.
//
// Same rules as every other line in the bank: it explains, it never advises.
// The steps say what the chapter is about and where to go, never what to do
// with the money, and chapters 7 and 8 say outright that saving or borrowing
// is the player's own choice.
import type { StageIconName } from "@/ui/stageIcons";
import type { ChapterId } from "./chapters";

export interface StageIntro {
  /** The big picture at the top of the card: what the chapter is about. */
  hero: StageIconName;
  /** One or two sentences: why this chapter, now. */
  blurb: string;
  steps: readonly { icon: StageIconName; text: string }[];
  tip: string;
}

export const STAGE_INTROS: Readonly<Record<ChapterId, StageIntro>> = {
  1: {
    hero: "welcome",
    blurb: "This is Meridian Bank. Rosa can show you round first. It takes five short stops.",
    steps: [
      { icon: "welcome", text: "Talk to Rosa at the welcome desk by the door." },
      { icon: "map", text: "Walk with her round the hall: step onto each orange marker." },
      {
        icon: "search",
        text: "See what each part of the bank is for. You'll get a closer look the first time you use it.",
      },
    ],
    tip: "The tour is optional. Skip it now, and you can still ask Rosa for it on any visit.",
  },
  2: {
    hero: "card",
    blurb:
      "Daniel at New Accounts opens your account and gives you your debit card. The desk is on the right, with an orange marker.",
    steps: [
      { icon: "id", text: "Show a valid ID and fill in the application form." },
      { icon: "lock", text: "Choose a PIN nobody could guess." },
      { icon: "card", text: "Collect your debit card, and keep the PIN to yourself." },
    ],
    tip: "Nobody at the bank will ever ask you for your PIN.",
  },
  3: {
    hero: "cash",
    blurb:
      "Your account is ready. Now put money into it, so it's kept safe, written down, and earning.",
    steps: [
      { icon: "ticket", text: "Take an A ticket and fill in a deposit slip." },
      { icon: "cash", text: "Pay in your cash at window 1 with Mei." },
      { icon: "passbook", text: "Print your passbook and see the new balance." },
    ],
    tip: "A deposit adds money to your account, and it starts earning interest from today.",
  },
  4: {
    hero: "atm",
    blurb:
      "Your money is in. Now take some back out yourself at the ATM by the wall, with your card and PIN. The machine shows you each step the first time.",
    steps: [
      { icon: "card", text: "Put your card in and type your PIN." },
      { icon: "atm", text: "Choose Withdraw cash and pick an amount." },
      { icon: "cash", text: "Take your card first, then your cash and receipt." },
    ],
    tip: "Cover the keypad with your other hand while you type your PIN.",
  },
  5: {
    hero: "cheque",
    blurb: "A cheque is a written order to a bank to pay someone. Marcus has just given you one.",
    steps: [
      { icon: "cheque", text: "Pay in Marcus's cheque at the drop box or window 2." },
      { icon: "clock", text: "Wait a little while for it to clear." },
      { icon: "search", text: "Let Omar show you how to spot a bad cheque." },
    ],
    tip: "The words and the figures on a cheque must say the same amount.",
  },
  6: {
    hero: "send",
    blurb: "Money can go from your account straight into someone else's, with no cash or cheque.",
    steps: [
      { icon: "send", text: "Ask Daniel to send money to someone." },
      { icon: "check", text: "Check the name the bank shows before anything moves." },
      { icon: "salary", text: "Or have your café pay go straight into your account." },
    ],
    tip: "Money sent to the wrong account is very hard to get back.",
  },
  7: {
    hero: "grow",
    blurb: "Money left in the bank earns interest, and that interest earns interest of its own.",
    steps: [
      { icon: "chat", text: "Visit Farah at Savings & Deposits." },
      { icon: "calculator", text: "Try her calculator with an amount of your own." },
      { icon: "grow", text: "See how fixed and recurring deposits grow." },
    ],
    tip: "Opening a deposit is up to you. This chapter is about seeing how they work.",
  },
  8: {
    hero: "loan",
    blurb: "A loan is money you pay back over time, with interest on top. That's its price.",
    steps: [
      { icon: "score", text: "See your credit score with Sofia at Loans." },
      { icon: "loan", text: "Ask what a loan would cost you." },
      { icon: "receipt", text: "See the total you'd pay back, before signing anything." },
    ],
    tip: "You don't have to borrow. Seeing what a loan really costs is the lesson.",
  },
  9: {
    hero: "shield",
    blurb: "Scammers pretend to be your bank. Knowing their signs is what keeps your money safe.",
    steps: [
      { icon: "phone", text: "Keep an eye on your phone when you're out in the city." },
      { icon: "search", text: "Read anything that says it's from the bank carefully." },
      { icon: "shield", text: "Bring anything suspicious to Daniel at New Accounts." },
    ],
    tip: "A real bank never asks for your PIN. Not by text, not on the phone, not ever.",
  },
  10: {
    hero: "star",
    blurb:
      "You've done most of what this bank does. Mr Hale would like to hear it in your own words.",
    steps: [
      { icon: "chat", text: "Go to Mr Hale's office at the back of the hall." },
      { icon: "pen", text: "Answer four questions in your own words." },
      { icon: "star", text: "Pass, and earn the Banking Basics badge." },
    ],
    tip: "There are no trick questions. Mr Hale is listening for your reasons, not one right answer.",
  },
};
