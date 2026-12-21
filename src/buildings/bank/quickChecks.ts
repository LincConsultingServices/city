// The quick checks: two or three questions at the end of chapters 1–9, word
// for word from docs/Bank_Journey_Script.md. The script lists the right answer
// first; here it moves around, so the first button is never a giveaway.
import type { ChapterId } from "./chapters";

export interface Question {
  q: string;
  options: readonly string[];
  /** Index of the right option. */
  answer: number;
  /** Shown after answering, right or wrong. */
  why: string;
}

export const QUICK_CHECKS: Readonly<Record<Exclude<ChapterId, 10>, readonly Question[]>> = {
  1: [
    {
      q: "Which is a reason to keep money in a bank instead of your pocket?",
      options: [
        "It doubles every week",
        "It's kept safe and recorded",
        "You never have to count it again",
      ],
      answer: 1,
      why: "A bank keeps your money safe and writes down every change.",
    },
    {
      q: 'What does "interest" mean on a savings account?',
      options: [
        "A fee for opening an account",
        "The bank's hours",
        "Money the bank pays you for keeping your money there",
      ],
      answer: 2,
      why: "Interest is the bank paying you for using your money while it sits there.",
    },
  ],
  2: [
    {
      q: "Why did the bank ask for your ID?",
      options: [
        "To check you are who you say you are",
        "To set your interest rate",
        "To choose your account number",
      ],
      answer: 0,
      why: "The identity check stops anyone opening an account in someone else's name.",
    },
    {
      q: "Which account pays you interest every month?",
      options: ["Current", "Savings", "Neither"],
      answer: 1,
      why: "Savings pays interest; current accounts are made for frequent business payments.",
    },
    {
      q: "Which PIN is safest?",
      options: ["1234", "1111", "4827"],
      answer: 2,
      why: "A PIN nobody could guess from a pattern is the hardest to break.",
    },
  ],
  3: [
    {
      q: "Where should you copy your account number from?",
      options: ["From memory", "Your passbook or card", "From a slip someone left on the counter"],
      answer: 1,
      why: "Copy it from something the bank gave you. A wrong digit sends money astray.",
    },
    {
      q: "Why do slips ask for the amount in words and in figures?",
      options: [
        "So it's harder to change or misread",
        "The bank likes paperwork",
        "For decoration",
      ],
      answer: 0,
      why: "Writing it both ways protects you from mistakes and tampering.",
    },
    {
      q: 'Your passbook shows a deposit of $420 and "balance after: $520". What was the balance before?',
      options: ["$420", "$940", "$100"],
      answer: 2,
      why: "Balance after = before + deposit. $520 − $420 = $100.",
    },
  ],
  4: [
    {
      q: "Someone phones saying they're from your bank and asks for your PIN. What do you do?",
      options: [
        "Give it, they're from the bank",
        "Refuse and hang up",
        "Give only the first two digits",
      ],
      answer: 1,
      why: "A real bank never asks for your PIN. Anyone who does is not your bank.",
    },
    {
      q: "What does a debit card spend?",
      options: ["Money the bank lends you", "Your cash", "Money already in your account"],
      answer: 2,
      why: "Debit cards take the money straight from your account.",
    },
    {
      q: "You ask the ATM for $255. What happens?",
      options: ["It asks for a multiple of $10", "It pays $255", "It pays $260"],
      answer: 0,
      why: "This ATM only has $10 notes.",
    },
  ],
  5: [
    {
      q: 'The words say "fifty dollars", the figures say $500. What happens?',
      options: ["The bank pays $500", "The bank won't pay it as written", "The bank pays $550"],
      answer: 1,
      why: "Words and figures must match, or the cheque is refused.",
    },
    {
      q: 'Why cross out "or bearer"?',
      options: [
        "To make it clear faster",
        "It's decoration",
        "So only the named person can cash it",
      ],
      answer: 2,
      why: 'Without "or bearer", whoever finds a lost cheque can\'t cash it.',
    },
    {
      q: 'A cheque "bounces". What does that mean?',
      options: [
        "There wasn't enough money to pay it",
        "It was paid twice",
        "It was lost in the post",
      ],
      answer: 0,
      why: "A bounced cheque is refused for lack of funds, so nobody gets paid.",
    },
  ],
  6: [
    {
      q: "You type an account number and the bank shows a name you don't recognise. What do you do?",
      options: [
        "Send anyway, the number is right",
        "Stop and check the number",
        "Send half to test it",
      ],
      answer: 1,
      why: "The name check is there to catch a wrong number before money moves.",
    },
    {
      q: "Why might someone have their salary paid into their account?",
      options: [
        "It's paid twice",
        "There are no taxes",
        "It's safe, recorded and starts earning interest",
      ],
      answer: 2,
      why: "Money in the account is safe, written down, and earning.",
    },
  ],
  7: [
    {
      q: "$100 earns 10% compound interest a year. After two years you have…",
      options: ["$120", "$121", "$110"],
      answer: 1,
      why: "Year 1: $110. Year 2: 10% of $110 is $11, so $121. Interest earns interest.",
    },
    {
      q: "What do you give up for a fixed deposit's higher rate?",
      options: ["Using the money until it matures", "Your account number", "Nothing"],
      answer: 0,
      why: "The higher rate is the reward for locking the money away.",
    },
    {
      q: "A recurring deposit is best described as…",
      options: ["One big deposit locked away", "A loan", "Saving a fixed amount every month"],
      answer: 2,
      why: "An RD builds a saving habit, month by month.",
    },
  ],
  8: [
    {
      q: "You borrow $500 and pay back $546 in total. What is the $46?",
      options: ["A fee", "Interest, the cost of borrowing", "Money the bank owes you"],
      answer: 1,
      why: "Interest is the price of borrowing. The longer and bigger the loan, the more it costs.",
    },
    {
      q: "Which of these raises a credit score?",
      options: [
        "Applying for many loans",
        "Writing cheques that bounce",
        "Paying loan instalments on time",
      ],
      answer: 2,
      why: "On-time payments show the bank you can be trusted to borrow.",
    },
    {
      q: "What happens when you miss an instalment at Meridian?",
      options: [
        "The interest is added to what you owe and your score drops",
        "A $50 fine",
        "Nothing",
      ],
      answer: 0,
      why: "No fees here, but missing costs more interest and lowers your score.",
    },
  ],
  9: [
    {
      q: "Which is a warning sign of a scam?",
      options: ["It's polite", "It rushes you and asks for your PIN", "It uses your name"],
      answer: 1,
      why: "Urgency plus a request for secrets is the classic scam.",
    },
    {
      q: 'What should you do with a suspicious message "from your bank"?',
      options: [
        "Reply to check",
        "Click its link",
        "Report it to the bank using its real number or branch",
      ],
      answer: 2,
      why: "Contact the bank yourself, never through the message.",
    },
  ],
};
