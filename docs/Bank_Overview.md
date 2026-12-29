# Meridian Bank — the complete overview

_The City · Building 02 · Downtown · as built on 2026-12-21_
_One document for the whole bank: what it is, how it plays from start to end, the script, the people, the room, the code behind it, and what is left. The full word-for-word script is in [Bank_Journey_Script.md](Bank_Journey_Script.md); the original design is in [PRD_Building_Bank.md](PRD_Building_Bank.md)._

---

## 1. What the bank is

Meridian Bank is the second building in CEO City. The player arrives with the money they earned at the café and leaves knowing how everyday banking works, **by doing it with their own game money**: opening an account, paying in, writing and checking cheques, using an ATM, sending money, saving, borrowing, spotting a scam, and finally explaining it all to the branch manager.

It is built as **ten chapters**, a prologue and an epilogue. Each chapter is spent with one member of staff, ends with a short **quick check**, and the last chapter is a typed **review with Mr Hale** that earns the **Banking Basics** badge.

**What makes it different from a quiz:** the money is real inside the game. Every deposit, cheque, deposit and loan moves the player's own dollars, the server works out every number, and the passbook records every line.

---

## 2. Project details

|                           |                                                                                                                                                    |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Game (frontend)**       | React + TypeScript + Vite, drawn with Pixi v8. Bank code in `city/src/buildings/bank` (about 55 files) and `city/src/framework/bank`               |
| **Server (backend)**      | Go, module `ceo-city-backend`. Bank rules in `academy-backend/internal/bank`, bank services in `academy-backend/internal/services/bank_*.go`       |
| **Data**                  | Firestore (Firebase project `ceocity-humanfirst`). The account, statement, cheques, deposits, loans and reviews live on the server                 |
| **Chapter progress**      | Saved in the player's bank session on the server, so it follows them between devices                                                               |
| **"Tried it" tour marks** | Saved on the device only (they only decide which hint to show)                                                                                     |
| **AI**                    | Mr Hale's review is graded by the café's AI grader (Gemini) when one is set up, and by built-in rules otherwise. Nothing else in the bank needs AI |
| **Levels**                | Level A (helper text, auto-totals) and Level B (you add up the slip yourself; you guess the calculator result first; an extra bad cheque)          |
| **Live site**             | https://ceocity.humanfirstbykk.com (server on Cloud Run `ceo-city-backend`)                                                                        |
| **Status**                | All ten chapters built and tested locally. **Nothing from the latest rounds is committed or deployed yet**                                         |

### The five rules every line follows

1. **The bank explains; it never advises.** Staff say how things work and what they cost, never "you should". Choices are never marked right or wrong.
2. **The bank never charges a fee.** No account fees, minimum balances, penalties or bounce fees. Loans charge interest, because that is the lesson.
3. **The money is real in the game.** The server calculates every figure.
4. **Game rates, real ideas.** Rates are much higher than a real bank's so results show quickly. **Months pass when a chapter is finished, never by real time** (12 in all: chapter 4 one, 5 one, 6 two, 7 three, 8 three, 9 two). A "3 months later…" card shows what they did. After the review, a **Close the month** button carries on for as long as a deposit or loan is running.
5. **Dollars, and ideas found in most countries.** No country-specific systems.

Two safety rules sit on top: **the game never asks for a PIN outside the bank's own keypad**, and the scam text has **no box to type anything into**.

---

## 3. The journey, start to end

| #   | Chapter               | Where                        | Who                  | The player does                                                                                | It counts as done when…                                                            | Badge                                  |
| --- | --------------------- | ---------------------------- | -------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------- |
| —   | Prologue              | The street                   | City guide           | Walks to the bank with café pay                                                                | —                                                                                  | —                                      |
| 1   | Welcome to Meridian   | Welcome desk, ticket machine | Rosa                 | Walks round the bank with Rosa, or skips the tour                                              | The tour is finished, ended or skipped                                             | —                                      |
| 2   | Your first account    | New Accounts                 | Daniel               | Shows the right ID, fills in the form, picks savings or current, sets a PIN, collects the card | The card is issued                                                                 | First Account                          |
| 3   | Cash in, cash out     | Window 1, passbook printer   | Mei                  | Fills in a deposit slip, pays in, takes some out, prints the passbook                          | A deposit **and** a printed passbook                                               | Money in the Bank                      |
| 4   | The ATM and your card | The ATMs                     | Ben                  | Card, PIN (keypad covered), balance, cash out                                                  | Cash has been taken out                                                            | —                                      |
| 5   | Cheques               | Window 2, drop box           | Omar, Marcus, Daniel | Pays in Marcus's $150 cheque, writes a cheque, spots the bad ones                              | A cheque has cleared **and** Omar's "spot the bad cheque" is done                  | Cleared!                               |
| 6   | Moving money          | New Accounts                 | Daniel               | Sends a transfer (with the name check), or turns on salary into the account                    | A transfer, or salary to the account                                               | —                                      |
| 7   | Making money grow     | Savings & Deposits           | Farah                | Uses the calculator with their own numbers; may open a fixed or recurring deposit              | A deposit of their own, **or** the calculator used with their own amount or length | Saver (when a deposit runs to the end) |
| 8   | Borrowing             | Loans                        | Sofia                | Reads their credit score, sees what a loan would cost; may borrow                              | A loan of their own, **or** the score **and** a loan's full cost seen              | Debt-Free (when a loan is repaid)      |
| 9   | Staying safe          | Their phone, in the city     | Ben, Daniel          | Gets the scam text; replies, ignores or reports it                                             | They have dealt with the text, whatever they chose                                 | Scam Spotter (if reported)             |
| 10  | The manager's review  | The manager's office         | Mr Hale              | Answers four questions in their own words                                                      | Mr Hale grades the answers                                                         | Banking Basics (Solid or Sharp)        |
| —   | Epilogue              | Everywhere                   | Everyone             | Interest, deposits and loans keep running                                                      | —                                                                                  | —                                      |

**Order.** Chapters 1–3 come first. The "Next" card then leads through 4 → 5 → 6 → 7 → 8, then a heads-up that the phone will buzz, then Mr Hale. Mr Hale's review opens once **chapters 2–8** are done.

**When the scam text arrives.** The next time the player is out on the street after finishing chapter 8.

**Nobody has to save or borrow.** Chapters 7 and 8 can be finished just by understanding the product (the calculator, the loan cost). Opening a deposit or taking a loan is always the player's choice.

### How the player is guided

- **The "Next" card** (top left) always says the one next thing to do and lights an orange marker on that desk and on the bank map (M). Special cases jump the queue: a cheque in your pocket, a card waiting, a blocked card, a scam text to report.
- **The roadmap**: a button at the right of the screen slides it up from the bottom. Ten stops on a winding road, each with its name and one short line: done ones are dark with a tick, the current one is lit in orange, the ones ahead are pale with a lock. Your own face stands on the stop you are at. After each chapter it comes up by itself for a few seconds and you move on to the next stop. Done chapters have their quick check there. Walking, Esc or a click anywhere else puts it away.
- **Quick checks**: after each chapter, its staff member offers 2–3 questions ("Take the quick check" or "Later"). Only the first result is kept; no money depends on it.
- **Desk introductions**: walking up to a desk shows who sits there and what they do; pressing E opens their options.
- **Rosa's tour** is optional. "Skip the tour" is on the first card, at her desk, and "End the tour" is there all the way round. Skipping it finishes chapter 1 and opens Daniel's desk; "Show me around" gives it again on any visit. It has five stops: by the door, the left wall, the back of the hall, the counters and the desks. Each stop shows a picture and one line for every place there.
- **The spotlight**: when a new task starts, the hall goes dark except for the place the task happens, and the camera looks over at it and back. The hall stays dimmed while you walk there (an arrow at the edge of the screen points the way when it is out of view), goes properly dark again after 20 seconds, and is back to normal once you stand in the light. It follows the orange marker, on Rosa's tour too, and stays off under cards. For players who ask their device for less motion, the camera stays put.
- **First time here**: the first time a player uses a place, its picture card opens before the place does, with its parts numbered. Each of the 14 cards shows once and is kept in the player's save. Rosa's own waits until the tour is taken or skipped.

---

## 4. The script in short

The full script, with every line and every quick-check question, is in **Bank_Journey_Script.md**. The heart of each chapter:

- **Prologue.** _City guide:_ "Your café earnings are in your wallet. Visit Meridian Bank downtown, open an account and deposit your money." The street music fades; the bank's slower music fades in.
- **1 · Rosa.** Why bother with a bank (safe, recorded, it can earn interest); tickets **A** (cash, window 1) and **B** (cheques and passbooks, window 2); the tour; and the one honest note: "the interest rates in this city are game rates."
- **2 · Daniel.** Three cards in your pocket: an **expired licence**, a **library card**, and the **City ID** that works. The form (name, address, phone, signature, optional nominee), savings vs current, the passbook and account number, then a PIN (`1111`, `1234`, `0000` refused). "Nobody at this bank will ever ask you for it."
- **3 · Mei.** The deposit slip, note by note, in words and figures. A wrong slip comes back with Mei's pen marks; nothing is lost. Coins fly from **Your wallet** to **Your account**; the receipt says **Fee: $0**. Then a withdrawal, and the passbook printer.
- **4 · Omar and Marcus.** Marcus walks in to pay you back for the pastries: a **$150 cheque**. Clearing ("ready about 3:40 pm"), writing a cheque (date, "or bearer", crossing, "only"), spotting bad cheques (words ≠ figures, unsigned, stale, one that is fine, and on Level B one post-dated with "or bearer" left in), and Daniel on **bounced** cheques.
- **5 · Ben.** Cover the keypad; three wrong PINs lock the card for a few minutes; $10 notes, up to $500. Daniel explains **debit vs credit** if asked.
- **6 · Daniel.** Transfers to city businesses (City Utilities, City Library Fund) with the **payee name check** ("If it isn't who you meant, stop."), and salary paid straight into the account.
- **7 · Farah.** Simple vs compound interest; "on $40, 1% is 40 cents, and the bank rounds down"; the calculator with a growth chart; fixed vs recurring deposits and the lock-in trade-off; "some people keep a bit aside for emergencies first. How much is up to you."
- **8 · Sofia.** The credit score (300–900) with every reason shown; the quote before signing ("$546 in all. $46 of that is interest."); good and bad debt ("Only you know which this is."); what a missed instalment does.
- **9 · The scam text.** From "MERIDIAN SECURE": _"URGENT: your account has been FROZEN… Reply within 1 hour with your card number and PIN…"_ Reply, ignore or report. Daniel names the three signs: **it rushes you, it frightens you, it asks for your PIN.**
- **10 · Mr Hale.** "A bank runs on trust." Four typed questions (savings vs current; where to keep $1,000 when you may need $300; what to ask before a no-questions loan; what to do with the frozen-account text). Bands: **Getting there · Solid · Sharp**. Then the summary card, "My year in money", and "Query a transaction".
- **Epilogue.** Interest lands, deposits mature, loans are paid down. _Rosa:_ "Welcome back! You know your way around by now."

---

## 5. The people

| Character          | Role             | Where                         | Chapter | Personality and what they teach                                                                                          |
| ------------------ | ---------------- | ----------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------ |
| **Rosa Calder**    | Welcome desk     | By the door                   | 1       | Warm, first face you see. Explains what a bank is for and gives the tour                                                 |
| **Daniel Osei**    | Accounts officer | New Accounts                  | 2, 6, 9 | Friendly and careful. ID checks, the form, PIN safety, transfers, salary, scams, lost cards                              |
| **Mei Lin**        | Teller           | Window 1 (cash)               | 3       | Quick and practical. Slips, deposits, withdrawals, "copy it from your passbook"                                          |
| **Omar Yusuf**     | Teller           | Window 2 (cheques, passbooks) | 3, 4    | Dry and exact. Cheques, clearing, spotting a bad one, reading the passbook                                               |
| **Farah Siddiqui** | Savings officer  | Savings & Deposits            | 7       | Calm and patient. Interest, compounding, fixed and recurring deposits                                                    |
| **Sofia Reyes**    | Loans officer    | Loans                         | 8       | Straight-talking. Credit score, loan cost, instalments, good and bad debt                                                |
| **Gregory Hale**   | Branch manager   | The glass office              | 10      | Steady, "a bank runs on trust". The review, the summary card, your year in money                                         |
| **Ben Carter**     | Security guard   | The entrance                  | 5, 9    | Has seen every trick. PIN safety, the ATM, a word if you ignored the scam                                                |
| **Marcus Ofori**   | The café regular | Walks in                      | 5       | Brings the $150 cheque for the pastries: the link back to the café                                                       |
| **Customers**      | —                | All over the hall             | —       | Three who stay put (one at an ATM, two waiting) and others who walk in, take a ticket, wait, go to the counter and leave |

The staff are the same art style as the café's people, in Meridian's blue uniform. Each has a portrait, a few spoken lines when you walk up, and their own desk options.

---

## 6. The room

A blue-and-sand banking hall, seen from above at an angle, with its own slower music and sounds (ticket chime, printer, ATM, coins).

| Place                          | What happens there                                                                                          |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| **Welcome desk** (Rosa)        | Help, the tour, chapter 1                                                                                   |
| **Ticket machine**             | A tickets for cash, B for cheques and passbooks (from chapter 5); the screen over the counter calls numbers |
| **Window 1** (Mei)             | Deposits and withdrawals with slips                                                                         |
| **Window 2** (Omar)            | Cheques, clearing, cheque books, passbook printing, "spot the bad cheque"                                   |
| **Window 3**                   | Closed today (a sign)                                                                                       |
| **New Accounts** (Daniel)      | Open an account, card and PIN, send money, salary, change account type, lost card, report a scam            |
| **Savings & Deposits** (Farah) | Calculator, open a fixed or recurring deposit, my deposits                                                  |
| **Loans** (Sofia)              | Credit score, borrow (with a full quote first), my loan, repay                                              |
| **Manager's office** (Mr Hale) | The review, summary card, my year in money, query a transaction                                             |
| **Rates board**                | Every rate in one place                                                                                     |
| **Passbook printer**           | Print new passbook lines, no ticket                                                                         |
| **ATMs**                       | Balance and cash with card and PIN, no ticket                                                               |
| **Cheque drop box**            | Pay in a cheque without queuing                                                                             |
| **Form table**                 | Deposit and withdrawal slips                                                                                |
| **Leaflet rack**               | Free guides to interest, cheques, cards and scams                                                           |
| **Waiting area**               | Seats while your ticket is called                                                                           |
| **Security guard** (Ben)       | By the door; safety tips                                                                                    |

On screen: the bank's name and the area you're in, the **Next** card, a cheque-clearing time when one is clearing, the **quick-check offer**, the **Passbook** pill (balance), the **Roadmap** button, your ticket number (once you hold a ticket, the **Next** card and the light move from the ticket machine to its window), a **minimap** (M opens the full bank map), and **Back to the street** (Esc).

---

## 7. The components

### In the game (`city/src/buildings/bank`)

| Area                       | Files                                                                                                                 | What they do                                                                     |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| The room                   | `BankCanvas.tsx`, `room.ts`, `props.ts`, `scene.ts`, `ambience.ts`, `BankMap.tsx`                                     | Draws the hall, desks and people; the places and zones; the map; music and sound |
| The screen around the room | `Interior.tsx`, `roomStore.ts`, `feedback.tsx`, `PassbookPeek.tsx`                                                    | The overlay, desk options, which panel is open, money-moving animations          |
| People                     | `cast.ts`, `tour.ts`, `WalkingTour.tsx`, `places.ts`, `PlaceCard.tsx`, `spotlight.ts`, `moments.ts`, `MomentCard.tsx` | Staff, customers, Rosa's tour, scripted moments (Marcus walking in)              |
| Account opening            | `AccountOpening.tsx`, `accountForm.ts`, `pocket.ts`                                                                   | ID cards, the form, card and PIN                                                 |
| Cash                       | `Counter.tsx`, `slip.ts`, `words.ts`, `money.ts`                                                                      | The slips, words-and-figures checks, deposits and withdrawals                    |
| Passbook                   | `Passbook.tsx`                                                                                                        | The passbook and printer                                                         |
| Cheques                    | `ChequeDesk.tsx`, `cheques.ts`                                                                                        | Paying in, writing, spotting bad cheques                                         |
| ATM                        | `Atm.tsx`                                                                                                             | Card, PIN, balance, cash                                                         |
| Moving money               | `Payments.tsx`, `usePayees.ts`                                                                                        | Transfers with the payee check, salary into the account                          |
| Saving                     | `FarahDesk.tsx`                                                                                                       | Calculator and chart, open a deposit, my deposits                                |
| Borrowing                  | `SofiaDesk.tsx`                                                                                                       | Credit score, loan quote, borrow, my loan                                        |
| Account care and safety    | `AccountCare.tsx`, `scam.ts`, `ScamText.tsx`                                                                          | Account type, lost card, the scam text on the street, reporting it               |
| Mr Hale                    | `HaleOffice.tsx`, `hale.ts`                                                                                           | Review, summary card, year in money, query a transaction                         |
| The journey                | `chapters.ts`, `nextStep.ts`, `quickChecks.ts`, `QuickCheck.tsx`, `road.ts`, `Roadmap.tsx`                            | Chapter rules and progress, the Next card, the quick checks                      |
| Shared bank state          | `framework/bank/bankStore.ts`, `framework/bank/firstVisit.ts`                                                         | Talks to the server; the first-visit steps shared with the city's guide          |

Every piece of logic has tests next to it (`*.test.ts`).

### On the server (`academy-backend`)

| File                                                           | What it does                                                                                       |
| -------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `internal/bank/rules.go`                                       | Rates, limits, terms, the credit score rules                                                       |
| `internal/bank/deposits.go`, `loans.go`, `payees.go`           | How deposits and loans grow month by month; the city's payee directory                             |
| `services/bank_service.go`                                     | Accounts, deposits, withdrawals, statements, cheque clearing                                       |
| `services/bank_time.go`                                        | Which chapter passes how many months, and what each month does (interest, maturities, instalments) |
| `services/bank_card.go`, `bank_safety.go`                      | Card and PIN, ATM, lost card, the scam answers                                                     |
| `services/bank_cheque.go`                                      | Marcus's cheque, cheque books, writing, clearing (about 2 minutes)                                 |
| `services/bank_deposit.go`, `bank_loan.go`, `bank_payments.go` | Fixed and recurring deposits, loans, transfers and salary                                          |
| `services/bank_review.go`                                      | Mr Hale's review, graded by AI or by rules                                                         |
| `services/bank_badges.go`                                      | The seven bank badges                                                                              |
| `handlers/bank_handler.go`                                     | The bank's web routes (about 28: `/api/v1/bank/...`)                                               |

---

## 8. Numbers and rules

| Product               | Rule                                                                                            |
| --------------------- | ----------------------------------------------------------------------------------------------- |
| **Savings account**   | 1% a month, compounding, paid at the end of each month. No minimum                              |
| **Current account**   | No interest. One free switch of account type                                                    |
| **Fixed deposit**     | 3 months 1.5% · 6 months 2% · 12 months 2.5% a month. From $100. Break early: savings rate only |
| **Recurring deposit** | 2% a month, $20–$200 a month for 6 or 12 months. A short month is skipped, no charge            |
| **Loans**             | 3, 6 or 12 months, from $100. Opens once the account is one month old                           |
| **ATM**               | $10 notes, up to $500 at a time. Three wrong PINs lock the card for a few minutes               |
| **Cheques**           | Clear in about 2 minutes. Stale after about 6 months                                            |

**Credit score (300–900).** Starts at 600. +5 per month banked (up to +60), +15 per on-time instalment (up to +150), +40 per loan repaid (up to +120), −40 per missed instalment (up to −240), −30 per bounced cheque (up to −150), −10 per loan application in the last 6 months (up to −40).

| Band      | Score     | Most you can borrow | Interest a month |
| --------- | --------- | ------------------- | ---------------- |
| Excellent | 750+      | $3,000              | 1.5%             |
| Good      | 650–749   | $1,500              | 2%               |
| Fair      | 550–649   | $500                | 2.5%             |
| Building  | 500–549   | $200                | 3%               |
| Poor      | under 500 | No loan             | —                |

---

## 9. Badges and rewards

| Badge             | Earned when                                  | Chapter |
| ----------------- | -------------------------------------------- | ------- |
| First Account     | The account opens                            | 2       |
| Money in the Bank | The first deposit                            | 3       |
| Cleared!          | A paid-in cheque clears                      | 5       |
| Saver             | A fixed or recurring deposit runs to the end | 7       |
| Debt-Free         | A loan is repaid in full                     | 8       |
| Scam Spotter      | The scam text is reported to the bank        | 9       |
| Banking Basics    | Mr Hale's review is passed (Solid or Sharp)  | 10      |

Each bank badge also pays **$25** into the player's cash.

---

## 10. What's left

| Item                 | Why it matters                                                                                                                                         | Status                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------- |
| **Test with Gemini** | Mr Hale's review has only been graded by the built-in rules so far                                                                                     | 🟡 To do                                    |
| **Ship**             | The newest work (review, guidance to the end, chapters 7–8 rules, scam timing, fixes) is only on this computer                                         | 🟡 Commit, deploy the server, then the game |
| **Parked ideas**     | Bank clock, leaving summary, passbook milestone notes, badge pop-up covering Mr Hale's card                                                            | 🟡 Your call                                |
| **Script v2**        | A personal goal from chapter 1, real-life money moments (payday, a bill, an emergency), mistakes you recover from, more scam types, fees and inflation | 💡 Proposed                                 |
