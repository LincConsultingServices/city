# Meridian Bank — the journey script

_The City · Building 02 · Downtown · Script v1 · 2026-12-16_
_Builds on [PRD_Building_Bank.md](PRD_Building_Bank.md) (Part 1 design) and what is already in the game. Every number in this script is the game's real rule, taken from the server (`academy-backend/internal/bank`)._

---

## How to read this script

The journey runs from the moment the player walks in with their café pay to the moment the manager hands them the **Banking Basics** badge. It has a prologue, **ten chapters** and an epilogue. Each chapter teaches one part of everyday banking by **doing it with the player's own money**.

Every chapter has the same parts:

| Part             | What it is                                                                       |
| ---------------- | -------------------------------------------------------------------------------- |
| **You'll learn** | The ideas the player should leave the chapter with                               |
| **Where / Who**  | The desk or machine, and the person there                                        |
| **Scene**        | What the characters say (in quotes) and what the player does (**▶ Do it**)       |
| **What happens** | What the game does with the money, and how a mistake is caught                   |
| **Quick check**  | 2–3 multiple-choice questions. ✓ marks the right answer; the explanation follows |
| **Status**       | ✅ in the game today · 🟡 partly built · ⬜ still to build                       |

**The rules every line follows:**

1. **The bank explains; it never advises.** Staff say how something works and what it costs. They never say "you should". The player chooses, and choices are never marked right or wrong.
2. **The bank never charges a fee.** No account fees, no minimum balance, no penalties, no bounce fees. Loans charge **interest**, because that is the lesson; nothing else ever costs money.
3. **The money is real in the game.** Every deposit, cheque, deposit and loan moves the player's own dollars, and the server works out every number.
4. **Game rates, real ideas.** Rates are far higher than a real bank's, so the player can see results within the story. **Months pass when a chapter is finished, never by real time**: going away changes nothing.
5. **Dollars, and ideas found in most countries.** No country-specific systems.

**Level A / Level B.** Where a chapter is easier on Level A (helper text, auto-totals, fewer errors to find), the difference is noted under the chapter.

---

## The journey at a glance

| #   | Chapter                            | Where                        | Who          | You'll learn                                            | Badge             | Status |
| --- | ---------------------------------- | ---------------------------- | ------------ | ------------------------------------------------------- | ----------------- | ------ |
| —   | Prologue: money with nowhere to go | The street                   | City guide   | Why you need a bank                                     | —                 | ✅     |
| 1   | Welcome to Meridian                | Welcome desk, ticket machine | Rosa         | What a bank is for; tickets and windows                 | —                 | ✅     |
| 2   | Your first account                 | New Accounts                 | Daniel       | ID check, account types, account number, signature, PIN | First Account     | ✅     |
| 3   | Cash in, cash out                  | Window 1, passbook printer   | Mei          | Deposit and withdrawal slips; reading a statement       | Money in the Bank | ✅     |
| 4   | The ATM and your card              | The ATMs, the shop           | Ben          | PIN safety, ATM limits, debit card                      | —                 | ✅     |
| 5   | Cheques                            | Window 2, drop box           | Omar, Marcus | Paying in, clearing, writing, spotting a bad cheque     | Cleared!          | ✅     |
| 6   | Moving money                       | New Accounts                 | Daniel       | Transfers, checking the payee, salary into the account  | —                 | ✅     |
| 7   | Making money grow                  | Savings & Deposits           | Farah        | Interest, compound interest, FD, RD, the trade-off      | Saver             | ✅     |
| 8   | Borrowing                          | Loans                        | Sofia        | Credit score, loan cost, instalments, good and bad debt | Debt-Free         | ✅     |
| 9   | Staying safe                       | Your phone, the guard        | Ben, Daniel  | Spotting and reporting a scam                           | Scam Spotter      | ✅     |
| 10  | The manager's review               | The manager's office         | Mr Hale      | Putting it all together                                 | Banking Basics    | ✅     |
| —   | Epilogue: the bank is yours        | Everywhere                   | Everyone     | —                                                       | —                 | ✅     |

The chapters come in this order, and each desk opens with its chapter. Chapter 9 arrives on the phone, out in the city, once chapter 8 is done. Chapter 10 opens once chapters 2–8 are done.

**Time.** The café is the first year (each level, up to its review, is four months). The bank is the second. Finishing a chapter moves the calendar on, and a "3 months later…" card shows what the bank did in those months:

| Chapter finished | 1–3 | 4   | 5   | 6   | 7   | 8   | 9   |
| ---------------- | --- | --- | --- | --- | --- | --- | --- |
| Months that pass | 0   | 1   | 1   | 2   | 3   | 3   | 2   |

So a 3-month deposit opened in chapter 7 matures in the same sitting. Each chapter counts once. After Mr Hale's review, a **Close the month** button moves time on for as long as a deposit or a loan is still running.

---

## Prologue — Money with nowhere to go

**You'll learn:** cash in your pocket can be lost and never grows.
**Where:** the street, outside Meridian Bank. **Status:** ✅ (the city guide box and the first mission).

**Scene**

> **City guide:** "Your café earnings are in your wallet. Visit Meridian Bank downtown, open an account and deposit your money."

▶ **Do it:** walk to the bank and step through the doors.

**What happens:** the street music fades out and the bank's own, slower music fades in. The "Next" card in the corner takes over from the city guide.

---

## Chapter 1 — Welcome to Meridian

**You'll learn:** what a bank is for; how the ticket queue and the windows work; that the rates are game rates.
**Where:** the welcome desk and the ticket machine by the door. **Who:** Rosa Calder, welcome desk.
**Status:** ✅ Rosa, the ticket machine, the queue, the optional walking tour ("Show me around" or "Skip the tour" at her desk) and the quick check are built.

**Scene**

> **Rosa:** "Welcome to Meridian Bank! I'm Rosa. First time? Then you start with me."
>
> **Rosa:** "Why bother with a bank? Cash in your pocket can be lost or stolen, and it never grows. Money in an account is kept safe, every dollar is written down, and it can earn interest."
>
> **Rosa:** "Here's how we work. Take a ticket from the machine by the door. **A** is for cash, at window 1. **B** is for cheques and passbooks, at window 2. When the screen over the counter shows your number, go to that window."
>
> **Rosa (the tour, which can be skipped; the camera pans to each place as she names it):** "Daniel opens accounts, at the desk on the right. Mei at window 1 takes money in and pays it out. Omar at window 2 does cheques and passbooks. Farah helps your money grow, and Sofia handles loans. The ATMs, the passbook printer and the cheque drop box are along the left wall. They need no ticket. Mr Hale, the manager, is in the glass office."
>
> **Rosa:** "One more thing. The interest rates in this city are game rates, much faster than a real bank's, so you can watch money grow in days instead of years. The ideas are real; the numbers are for play."

▶ **Do it:** take an **A** ticket from the machine. The screen chimes as the queue moves.

**Quick check**

| Question                                                          | Options                                                                                                  | Explanation                                                               |
| ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| Which is a reason to keep money in a bank instead of your pocket? | ✓ It's kept safe and recorded · It doubles every week · You never have to count it again                 | A bank keeps your money safe and writes down every change.                |
| What does "interest" mean on a savings account?                   | ✓ Money the bank pays you for keeping your money there · A fee for opening an account · The bank's hours | Interest is the bank paying you for using your money while it sits there. |

---

## Chapter 2 — Your first account

**You'll learn:**

- **Identity check:** a bank must confirm who you are before it opens an account.
- **Savings vs current account.**
- **Account number** and **passbook:** what they are and why you keep them handy.
- **Signature:** how the bank checks that slips and cheques are really yours.
- **Nominee:** who receives the money if something happens to you.
- **Debit card and PIN:** what makes a PIN safe.

**Where:** New Accounts. **Who:** Daniel Osei, accounts officer. **Status:** ✅

**Scene**

> **Daniel:** "Hello! Daniel Osei, New Accounts. This is where every customer's story with the bank begins."
>
> **Daniel:** "An account is your own space in the bank. Your money is kept safe, and every dollar in or out is written down for you."

▶ **Do it — show your ID.** The player's pocket holds three cards: a **driving licence** (expired), a **City ID card** (valid) and a **City Library** card. They pick one to show.

> **Daniel (expired licence):** "This licence has expired, and the address on it is an old one. The bank can only accept ID that is still in date."
>
> **Daniel (library card):** "A library card says you can borrow books. It doesn't prove who you are: there's no photo and no expiry date."
>
> **Daniel (City ID):** "That's the one. Banks must check who you are before opening an account. It's called an **identity check**, and it stops anyone opening an account in your name."

▶ **Do it — fill in the form:** name and address (must match the ID), phone number, signature, nominee (optional), and the account type.

> **Daniel (on the signature):** "Sign the same way every time. Your signature is how we check that cheques and slips really come from you."
>
> **Daniel (on the nominee):** "A nominee is who receives your money if something happens to you. It's optional here."
>
> **Daniel (on account types):** "A **savings** account is for keeping and growing your own money. It pays interest: 1% a month here, and it compounds. A **current** account is for businesses that pay and get paid all day. It pays no interest."

▶ **Do it — choose:** savings or current. Not graded. A player who picks current sees, on their statement, what savings would have paid.

> **Daniel:** "Here's your **passbook**. Every dollar in and out is recorded in it. Your **account number** is on the first page. You'll need it on every slip, so keep it handy."

▶ **Do it — collect your card and choose a PIN.** Four digits. `1111`, `1234` and `0000` are refused.

> **Daniel (obvious PIN):** "Four of the same digit is one of the first PINs anyone would try. Choose something harder to guess."
>
> **Daniel:** "Your PIN is yours alone. Nobody at this bank will ever ask you for it. Not me, not Mr Hale, not anyone who phones you."

**What happens:** the account opens with a $0 balance. The passbook and card appear in the corner. **Badge: First Account.**

**Quick check**

| Question                                     | Options                                                                                            | Explanation                                                                      |
| -------------------------------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Why did the bank ask for your ID?            | ✓ To check you are who you say you are · To set your interest rate · To choose your account number | The identity check stops anyone opening an account in someone else's name.       |
| Which account pays you interest every month? | ✓ Savings · Current · Neither                                                                      | Savings pays interest; current accounts are made for frequent business payments. |
| Which PIN is safest?                         | ✓ 4827 · 1234 · 1111                                                                               | A PIN nobody could guess from a pattern is the hardest to break.                 |

---

## Chapter 3 — Cash in, cash out

**You'll learn:**

- **Deposit** (putting money in) and **withdrawal** (taking it out), and the slips for each.
- Why you copy the **account number** from the passbook, never from memory.
- Why amounts are written in **words and figures**.
- How to **read a statement**: balance after = balance before + money in − money out.

**Where:** window 1 and the passbook printer. **Who:** Mei Lin, teller. **Status:** ✅

**Scene**

▶ **Do it:** wait for the screen. It chimes: _"Ticket A-043, please go to window 1."_

> **Mei:** "Window 1, cash! I'm Mei. Paying in? Fill in a deposit slip and count your notes into the table."

▶ **Do it — the deposit slip:** date, account number, name, the notes ($100 × ☐, $50 × ☐ … $1 × ☐), the total, the amount in words, and a signature.

**What happens if the slip is wrong:** Mei slides it back with her pen marks on the boxes that need fixing. Nothing is lost.

> **Mei (wrong account number):** "One wrong digit and your money goes to someone else's account, or nowhere. Always copy it from your passbook."
>
> **Mei (words don't match the figures):** "Words are harder to change than numbers. That's why slips and cheques ask for both, and they have to agree."

**What happens when it's right:** the coins fly from **Your wallet** to **Your account**, both figures count to their new amounts, and a receipt prints showing **Fee: $0**.

> **Mei:** "That's paid in. It'll be in your passbook next time you print it, and it starts earning interest from today."

**Badge: Money in the Bank.**

▶ **Do it — take some out:** a withdrawal slip for a small amount.

> **Mei:** "Here you are, counted out. Just remember: money you take out stops earning interest. Keep what you need in your pocket and leave the rest working."

▶ **Do it — print the passbook** at the printer by the wall (no ticket), or with a **B** ticket at window 2. The new lines print one at a time.

> **Omar (at window 2):** "Each line shows what came in or went out, and the balance after it. Check every line. If you see something you don't recognise, tell the bank straight away."

**Level A:** the slip adds up the notes for you. **Level B:** you write the total, and Mei checks it.

**Quick check**

| Question                                                                                      | Options                                                                           | Explanation                                                                 |
| --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| Where should you copy your account number from?                                               | ✓ Your passbook or card · From memory · From a slip someone left on the counter   | Copy it from something the bank gave you. A wrong digit sends money astray. |
| Why do slips ask for the amount in words and in figures?                                      | ✓ So it's harder to change or misread · The bank likes paperwork · For decoration | Writing it both ways protects you from mistakes and tampering.              |
| Your passbook shows a deposit of $420 and "balance after: $520". What was the balance before? | ✓ $100 · $420 · $940                                                              | Balance after = before + deposit. $520 − $420 = $100.                       |

---

## Chapter 4 — The ATM and your card

**You'll learn:**

- Using an **ATM**: card in, **PIN**, choose, take your cash **and your card**.
- **Cover the keypad.** Three wrong PINs in a row and the card is locked for a few minutes.
- ATM limits: **$10 notes, up to $500 at a time**.
- A **debit card** spends money that is already in your account.

**Where:** the ATMs on the left wall; the shop in the city. **Who:** Ben (security). **Status:** ✅ (Daniel's debit-vs-credit line is an "Ask" button in his conversation).

**Scene**

> **Ben:** "Morning. Ben. I keep an eye on the place. Two things I tell everyone. Keep your PIN to yourself: cover the keypad at the ATM. And nobody from a real bank will ever phone you asking for your password or PIN."

▶ **Do it:** insert the card, type the PIN with the keypad covered, **check the balance**, then **withdraw cash**. Take the cash, the receipt **and the card**.

> **ATM screen (asking for $255, or for $600):** "MULTIPLES OF $10, UP TO $500"
>
> **ATM screen (asking for more than the balance):** "INSUFFICIENT FUNDS · AVAILABLE $X"
>
> **ATM screen (third wrong PIN in a row):** "TOO MANY INCORRECT PINS. For your safety your card is locked for a few minutes. Nothing is charged."

▶ **Do it — pay by card:** at the shop, pay with the card instead of cash. The passbook shows a "Card payment" line.

> **Daniel (if asked about cards):** "A **debit** card spends money that's already in your account. A **credit** card is the bank lending you money to pay back later, with interest if you don't pay it all back in time. Meridian only issues debit cards."

**Quick check**

| Question                                                                            | Options                                                                                | Explanation                                                            |
| ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Someone phones saying they're from your bank and asks for your PIN. What do you do? | ✓ Refuse and hang up · Give it, they're from the bank · Give only the first two digits | A real bank never asks for your PIN. Anyone who does is not your bank. |
| What does a debit card spend?                                                       | ✓ Money already in your account · Money the bank lends you · Your cash                 | Debit cards take the money straight from your account.                 |
| You ask the ATM for $255. What happens?                                             | ✓ It asks for a multiple of $10 · It pays $255 · It pays $260                          | This ATM only has $10 notes.                                           |

---

## Chapter 5 — Cheques

**You'll learn:**

- What a **cheque** is: a written order to your bank to pay someone from your account.
- **Paying in** a cheque, and **clearing**: why it takes a while to arrive.
- The parts of a cheque: payee, words, figures, date, signature, **"or bearer"**, **crossing**.
- **Post-dated** and **stale** cheques.
- What it means when a cheque **bounces**.

**Where:** window 2 and the cheque drop box. **Who:** Omar (window 2), Marcus (the café regular), Daniel.
**Status:** ✅ Everything in this chapter is built. Marcus walks in with his cheque on your first visit while it is still in your pocket; Daniel explains bouncing after you write your first cheque.

**Scene — receive**

> **Marcus (walking in, waving):** "There you are! I still owe you for the pastries you covered back in your café days. Here: a cheque for $150. Don't spend it all on espresso."

▶ **Do it — pay it in:** take a **B** ticket for window 2, or drop it in the **drop box** by the wall (no queue).

> **Omar:** "Window 2. Omar. Cheques and passbooks. A cheque is a written order to a bank to pay someone. The amount is on it twice, in words and in figures, so it's hard to change."
>
> **Omar:** "Cheques take a little while to **clear**. Our bank asks Marcus's bank whether the money is really there before it lands in your account."

**What happens:** the corner shows _"Cheque clearing · ready about 3:40 pm"_. When it clears, **+$150** arrives in the account and the passbook gets a new line. **Badge: Cleared!**

**Scene — write one**

▶ **Do it:** ask Omar for a **cheque book**, then write a cheque to a business in the city (for example **Harbour Row Hardware**) for an amount you choose.

> **Omar (on the date):** "Today's date. A date in the future is **post-dated**: it can't be paid until that day comes. A cheque older than about six months is **stale**, and banks refuse it."
>
> **Omar (on "or bearer"):** "Cross out 'or bearer' and only the person you named can cash it. If it's lost, a stranger can't use it."
>
> **Omar (on crossing):** "Two lines across the corner make it a **crossed** cheque. It can only be paid into a bank account, never handed over as cash. Safer for large amounts."
>
> **Omar (on the words):** "End the words with 'only', so nobody can squeeze extra words on the end. And write the figures right up against the $, so nobody can add a digit in front."

**Scene — spot the bad cheque**

▶ **Do it:** Omar slides over today's pile. For each one, the player accepts it or marks what's wrong.

| Cheque      | What's wrong                                                     |
| ----------- | ---------------------------------------------------------------- |
| A           | The words say "Two hundred dollars", the figures say $250        |
| B           | Not signed                                                       |
| C           | Dated eight months ago: **stale**                                |
| D           | Nothing: accept it (so players don't flag everything)            |
| E (Level B) | Post-dated next month **and** "or bearer" left in on a large sum |

**Scene — bounced**

> **Daniel (waving the player over):** "One of today's cheques had no money behind it. When someone writes a cheque without enough in their account to cover it, it **bounces**: the bank refuses to pay it, and the person who was meant to be paid isn't. Write a cheque only when the money is already there."
>
> **Daniel:** "We never charge a fee for it. But a bounced cheque goes on your record, and that matters when you want to borrow."

**Quick check**

| Question                                                           | Options                                                                             | Explanation                                                         |
| ------------------------------------------------------------------ | ----------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| The words say "fifty dollars", the figures say $500. What happens? | ✓ The bank won't pay it as written · The bank pays $500 · The bank pays $550        | Words and figures must match, or the cheque is refused.             |
| Why cross out "or bearer"?                                         | ✓ So only the named person can cash it · To make it clear faster · It's decoration  | Without "or bearer", whoever finds a lost cheque can't cash it.     |
| A cheque "bounces". What does that mean?                           | ✓ There wasn't enough money to pay it · It was paid twice · It was lost in the post | A bounced cheque is refused for lack of funds, so nobody gets paid. |

---

## Chapter 6 — Moving money

**You'll learn:**

- **Bank transfers:** paying someone straight from your account to theirs.
- **Checking the payee:** the bank shows whose account a number belongs to before any money moves.
- **Salary into the account:** pay arrives in the bank automatically, not as cash.

**Where:** New Accounts. **Who:** Daniel. **Status:** ✅

**Scene**

> **Daniel:** "Paying someone doesn't need cash or a cheque. A **transfer** moves money from your account straight into theirs."

▶ **Do it:** send money to a business in the city's directory, for example **City Utilities** or the **City Library Fund**.

> **Daniel (as the player types an account number):** "Before anything moves, the bank shows you whose account that number belongs to. Check the name. If it isn't who you meant, stop. Money sent to the wrong account is very hard to get back."

▶ **Do it — salary:** turn on **"Pay my salary into my account"**.

> **Daniel:** "From now on, your pay goes straight into your account. It's safer than carrying it, it starts earning interest the day it lands, and you'll see every payment in your passbook."

**Quick check**

| Question                                                                                  | Options                                                                                  | Explanation                                                         |
| ----------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| You type an account number and the bank shows a name you don't recognise. What do you do? | ✓ Stop and check the number · Send anyway, the number is right · Send half to test it    | The name check is there to catch a wrong number before money moves. |
| Why might someone have their salary paid into their account?                              | ✓ It's safe, recorded and starts earning interest · It's paid twice · There are no taxes | Money in the account is safe, written down, and earning.            |

---

## Chapter 7 — Making money grow

**You'll learn:**

- **Interest**, and **compound interest**: interest on your interest.
- **Fixed deposit (FD):** a lump sum locked away for a set time at a higher rate.
- **Recurring deposit (RD):** the same amount saved every month.
- The **trade-off:** a higher rate in exchange for not being able to use the money.
- Small balances earn little, because interest is rounded down.

**Where:** Savings & Deposits. **Who:** Farah Siddiqui, savings officer. **Status:** ✅

**The game's rates**

| Product           | Rate (per month)                             | Rules                                                                                                                                                         |
| ----------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Savings account   | 1%                                           | Paid at the end of each month on the balance. No minimum.                                                                                                     |
| Current account   | 0%                                           | For many payments.                                                                                                                                            |
| Fixed deposit     | 3 months 1.5% · 6 months 2% · 12 months 2.5% | Minimum $100. Compounded monthly, paid at the end. Break it early and you get only the savings rate (1%).                                                     |
| Recurring deposit | 2%                                           | $20–$200 a month for 6 or 12 months, taken from the account. A month the balance is short is **skipped**, with no charge, and the payout is a little smaller. |

**Scene**

> **Farah:** "Farah Siddiqui, Savings & Deposits. Pull up a chair."
>
> **Farah:** "Money in a savings account earns interest: the bank pays you a little for keeping it here. **Simple** interest is paid only on what you put in. **Compound** interest is paid on what you put in _and_ on the interest you've already earned. Leave it alone, and it grows a little faster every month."
>
> **Farah (on a small balance):** "On $40, 1% is 40 cents, and the bank rounds down. Interest needs something to work on."

▶ **Do it — the calculator.** Type any amount and see it over 3, 6 or 12 months in savings, an FD and an RD, side by side, with a chart.
**Level B:** guess the result first, then see it.

> **Farah (example: $1,000 for 6 months):** "In savings at 1% it becomes about $1,061. In a six-month fixed deposit at 2% it becomes about $1,124. The difference is the reward for locking it away."
>
> **Farah:** "A **fixed deposit** locks money away for a set time at a higher rate. Take it out early and you lose most of the extra: you get only the savings rate."
>
> **Farah:** "A **recurring deposit** is a habit: the same amount every month, taken from your account automatically. If your balance is short one month, that month is skipped. No charge, just a smaller payout."
>
> **Farah:** "Whatever you lock away, you can't spend at the shop until it's back. Some people keep a bit aside for emergencies first. How much is up to you. What would you like to do?"

▶ **Do it — the real choice** (not graded): open an FD, start an RD, do both, or keep everything in savings.

**What happens:** day by day, the passbook fills with interest lines (highlighted: _"★ +$X interest — your money earned this"_), RD instalments, and finally the payout. **Badge: Saver** when an FD or RD runs to the end.

**Quick check**

| Question                                                           | Options                                                                    | Explanation                                                                 |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| $100 earns 10% compound interest a year. After two years you have… | ✓ $121 · $120 · $110                                                       | Year 1: $110. Year 2: 10% of $110 is $11, so $121. Interest earns interest. |
| What do you give up for a fixed deposit's higher rate?             | ✓ Using the money until it matures · Your account number · Nothing         | The higher rate is the reward for locking the money away.                   |
| A recurring deposit is best described as…                          | ✓ Saving a fixed amount every month · One big deposit locked away · A loan | An RD builds a saving habit, month by month.                                |

---

## Chapter 8 — Borrowing

**You'll learn:**

- A **loan** is money you pay back over time, **with interest**: the price of borrowing.
- **Credit score:** how a bank judges how you've handled money, and what moves it.
- **Instalments:** the fixed monthly payment, and the **total cost** of a loan.
- What happens if you **miss** an instalment.
- **Good debt and bad debt.**

**Where:** Loans. **Who:** Sofia Reyes, loans officer. **Status:** ✅
**Opens:** once the account is at least one month old, which finishing chapter 4 always sees to.

**The credit score (300–900)**

| Starts at 600 for a new customer, then…    | Points           |
| ------------------------------------------ | ---------------- |
| Each month you've banked with Meridian     | +5 (up to +60)   |
| Each loan instalment paid on time          | +15 (up to +150) |
| Each loan repaid in full                   | +40 (up to +120) |
| Each instalment missed                     | −40 (up to −240) |
| Each cheque that bounced                   | −30 (up to −150) |
| Each loan application in the last 6 months | −10 (up to −40)  |

| Band      | Score     | Most you can borrow   | Interest a month |
| --------- | --------- | --------------------- | ---------------- |
| Excellent | 750+      | $3,000                | 1.5%             |
| Good      | 650–749   | $1,500                | 2%               |
| Fair      | 550–649   | $500                  | 2.5%             |
| Building  | 500–549   | $200                  | 3%               |
| Poor      | under 500 | The bank doesn't lend | —                |

Loans run for 3, 6 or 12 months, from $100.

**Scene**

> **Sofia:** "Sofia Reyes, Loans. A loan is money the bank lends you, which you pay back over time with interest on top. The interest is the price of borrowing."
>
> **Sofia:** "Before lending, a bank looks at how you've handled money. That's your **credit score**. Here's yours, and here's every reason it is what it is."

▶ **Do it — read your score.** A new customer one month in sees **605 · Fair**: 600 to start, +5 for one month with the bank.

> **Sofia:** "Paying on time raises it. Missing a payment, or a bounced cheque, lowers it. And every time you apply for a loan, it dips a little for a while, so apply when you mean it."
>
> **Sofia:** "A better score means you can borrow more, and it costs you less."

▶ **Do it — get a quote.** Before anything is signed, Sofia shows exactly what it would cost.

> **Sofia (example: $500 over 6 months at 2.5% a month):** "That's about $91 a month for six months: $546 in all. $46 of that is interest. That's what the loan costs you."
>
> **Sofia (on good and bad debt):** "People often talk about **good debt**, borrowing for something that earns or lasts longer than the loan, and **bad debt**, borrowing for something that's gone before you've paid for it. Only you know which this is."

▶ **Do it — borrow or don't** (not graded). If they borrow, the money lands in the account, and an instalment is taken each month.

> **Sofia (on missing a payment):** "If your balance is short when an instalment is due, it's missed. We never charge a fee. But that month's interest is added to what you owe, and your score drops."

**What happens:** each instalment appears in the passbook. Repay in full: **Badge: Debt-Free**, and +40 on the score.

**Quick check**

| Question                                                     | Options                                                                                   | Explanation                                                                            |
| ------------------------------------------------------------ | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| You borrow $500 and pay back $546 in total. What is the $46? | ✓ Interest, the cost of borrowing · A fee · Money the bank owes you                       | Interest is the price of borrowing. The longer and bigger the loan, the more it costs. |
| Which of these raises a credit score?                        | ✓ Paying loan instalments on time · Applying for many loans · Writing cheques that bounce | On-time payments show the bank you can be trusted to borrow.                           |
| What happens when you miss an instalment at Meridian?        | ✓ The interest is added to what you owe and your score drops · A $50 fine · Nothing       | No fees here, but missing costs more interest and lowers your score.                   |

---

## Chapter 9 — Staying safe ✅

**You'll learn:**

- What a **scam** message looks like: urgency, a threat, and a request for your PIN, password or card number.
- The bank **never** asks for your PIN or password.
- **Report it**; don't answer it.

**Where:** a message arrives on the player's phone in the city once chapter 8 is done. **Who:** Ben and Daniel.
**Status:** ✅ Built. The text arrives the next time you are on the street after chapter 8. Report it and show Daniel: **Scam Spotter**. Ignore it: Ben has a word at the door, and you can still report it. Reply: the game sends nothing (there is no box to type in), Meridian blocks the sender and your card, and Daniel gives you a new card with a new number. Also built: blocking a lost card, and switching account type once for free, both at Daniel's desk.

**Scene**

▶ A message pops up on the street:

> **Message from "MERIDIAN SECURE":** "URGENT: your account has been FROZEN due to suspicious activity. Reply within 1 hour with your card number and PIN to unlock it, or your money will be lost."

▶ **Do it — choose:** **Reply** · **Ignore** · **Report it to the bank**.

> **If they report it (Daniel):** "Thank you for bringing this in. That's a scam. Look at it: it rushes you, it frightens you, and it asks for your PIN. A real bank never does any of those. Your account is fine, and we've blocked that sender." **Badge: Scam Spotter.**
>
> **If they ignore it (Ben, next visit):** "Ignoring it was safe. Next time, bring it to the bank, and we can warn everyone else too."
>
> **If they reply (Daniel, gently, no money lost):** "In real life, that message could have emptied your account. Here, no harm's done: Meridian blocked it. Remember the signs: hurry, a threat, and a question about your PIN."

**Quick check**

| Question                                                       | Options                                                                                   | Explanation                                             |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------- |
| Which is a warning sign of a scam?                             | ✓ It rushes you and asks for your PIN · It's polite · It uses your name                   | Urgency plus a request for secrets is the classic scam. |
| What should you do with a suspicious message "from your bank"? | ✓ Report it to the bank using its real number or branch · Reply to check · Click its link | Contact the bank yourself, never through the message.   |

---

## Chapter 10 — The manager's review ✅

**You'll learn:** to explain the ideas in your own words, not just pick answers.

**Where:** the manager's office. **Who:** Gregory Hale, branch manager (Daniel sits in).
**Opens:** when chapters 2–8 are done. **Status:** ✅ Graded by the café's AI grader when there is one, and otherwise by rules that look for the ideas each question lists. Solid or Sharp earns Banking Basics. Mr Hale also offers "My year in money" and "Query a transaction" (explain any passbook line) to every customer.

**Scene**

> **Mr Hale:** "Ah, come in. Gregory Hale, branch manager. A bank runs on trust. You trust us with your money; we keep it safe and keep an honest record of every dollar. Every rule out there in the hall exists to protect that trust."
>
> **Mr Hale:** "You've done most of what this bank does. Before I hand you this, tell me in your own words…"

**Questions** (typed answers; graded on **reasoning**, never on a single "right" product):

1. _"A friend says a savings account and a current account are the same thing. What would you tell them?"_
   Looks for: savings pays interest; current is for frequent payments.
2. _"You have $1,000, and you might need $300 of it next month. How would you think about where to keep it?"_
   Looks for: keeping some money available; the FD lock-in; the trade-off between rate and access.
3. _"Someone offers you a loan today with no questions asked. What would you want to know before saying yes?"_
   Looks for: the interest, the monthly instalment, the total cost, whether they can afford it, and what missing a payment does.
4. _"You get a message saying your account is frozen and asking for your PIN. What do you do, and why?"_
   Looks for: don't reply; the bank never asks for a PIN; report it to the bank.

Results use friendly bands: **Getting there · Solid · Sharp**. No money depends on the review.

> **Mr Hale:** "That's banking. Your money's safe, it's working, you know a good cheque from a bad one, what a loan really costs, and a scam when you see one. This is yours." **Badge: Banking Basics.**

**Summary card:** bank balance · deposits running · interest earned so far · credit score · badges earned · lessons learned.

---

## Epilogue — The bank is yours

The guided journey ends, but the bank keeps working:

- Interest lands at the end of every month, highlighted in the passbook. "Close the month" lets a running deposit or loan be seen through.
- FDs and RDs mature, loans are paid down, and the credit score moves with every on-time payment.
- The "Next" card goes quiet. The player comes back whenever they need cash, a cheque, a loan or a better rate.

> **Rosa (on any later visit):** "Welcome back! You know your way around by now."

---

## Appendix A — Everything the player learns

| Lesson                | Chapter | In one line                                                     |
| --------------------- | ------- | --------------------------------------------------------------- |
| What a bank is for    | 1       | Safe, recorded, and it can earn interest.                       |
| Identity check        | 2       | A bank must confirm who you are before opening an account.      |
| Savings vs current    | 2       | Savings pays interest; current is for many payments.            |
| Account number        | 2, 3    | Copy it from your passbook. One wrong digit sends money astray. |
| Signature             | 2       | How the bank checks a slip or cheque is really yours.           |
| Nominee               | 2       | Who receives your money if something happens to you.            |
| Safe PIN              | 2, 4    | No patterns, never shared, keypad covered.                      |
| Deposit / withdrawal  | 3       | Money in, money out, each with a slip.                          |
| Words and figures     | 3, 5    | Writing an amount both ways makes it hard to change.            |
| Reading a statement   | 3       | Balance after = balance before + in − out.                      |
| Cheque                | 5       | A written order to your bank to pay someone.                    |
| Clearing              | 5       | A cheque's money arrives once the other bank confirms it.       |
| "Or bearer", crossing | 5       | Ways to make a cheque safe if it's lost.                        |
| Post-dated, stale     | 5       | Too early or too old to be paid.                                |
| Bounced cheque        | 5       | Refused for lack of money; it hurts your record.                |
| ATM                   | 4       | Card, PIN, cash in $10 notes, up to $500; take your card.       |
| Debit vs credit card  | 4       | Debit spends your money; credit borrows the bank's.             |
| Transfer, payee check | 6       | Pay account to account; check the name before money moves.      |
| Salary to account     | 6       | Pay that lands in the bank is safe and starts earning.          |
| Compound interest     | 7       | Interest earns interest.                                        |
| Fixed deposit         | 7       | A higher rate in exchange for locking money away.               |
| Recurring deposit     | 7       | The same amount saved every month.                              |
| Loan and interest     | 8       | Borrowing costs money; the quote shows how much.                |
| Credit score          | 8       | Your record with money, as a number. On time raises it.         |
| Good vs bad debt      | 8       | Borrowing for what lasts vs for what's gone.                    |
| Scams                 | 9       | Hurry + threat + a request for your PIN = a scam. Report it.    |

## Appendix B — Badges

| Badge             | Earned when                            | Chapter |
| ----------------- | -------------------------------------- | ------- |
| First Account     | The account opens                      | 2       |
| Money in the Bank | The first deposit                      | 3       |
| Cleared!          | A paid-in cheque clears                | 5       |
| Saver             | An FD or RD runs to the end            | 7       |
| Debt-Free         | A loan is repaid in full               | 8       |
| Scam Spotter      | A scam message is reported to the bank | 9       |
| Banking Basics    | Mr Hale's review is passed             | 10      |

## Appendix C — What still needs building

| Piece                                                                                         | Chapter | Size    |
| --------------------------------------------------------------------------------------------- | ------- | ------- |
| Quick checks after each chapter (shared component, 2–3 questions each)                        | 1–9     | ✅ Done |
| Rosa's guided tour, with the camera panning to each desk                                      | 1       | Small   |
| Marcus walking in with his cheque                                                             | 5       | ✅ Done |
| Daniel's "bounced cheque" moment                                                              | 5       | ✅ Done |
| The scam message, the three choices, and the Scam Spotter award                               | 9       | ✅ Done |
| Mr Hale's typed review, grading and the summary card                                          | 10      | Medium  |
| Chapter tracking (which chapters are done), so the "Next" card can follow this script exactly | All     | ✅ Done |
