// Mr Hale's office (chapter 10): his review, the summary card that follows it,
// "My year in money" and "Query a transaction" (hale.ts holds the numbers).
import { useEffect, useState } from "react";
import { Modal } from "@/ui/Modal";
import { Portrait } from "@/ui/Portrait";
import { BANK_CAST } from "@/ui/characters";
import { audio } from "@/framework/audio/audioManager";
import { events } from "@/framework/events";
import { api, type BankReview, type EarnedBadge } from "@/framework/api";
import { takeReview, useBankStore } from "@/framework/bank/bankStore";
import { useEconomyStore } from "@/framework/economy/economyStore";
import { CHAPTERS, recordChapters, useBankProgress } from "./chapters";
import { explainLine, REVIEW_QUESTIONS, yearInMoney } from "./hale";

const hale = BANK_CAST.gregory;
const errorText = (e: unknown) => (e instanceof Error ? e.message : "Something went wrong.");
const usd = (n: number) => `${n < 0 ? "−" : ""}$${Math.abs(n).toLocaleString("en-US")}`;

function HaleSays({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex gap-4">
      <Portrait look={hale.look} artId="bank_gregory" className="h-28 w-auto shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-display text-lg font-semibold text-gold">{hale.name}</p>
        <p className="text-xs uppercase tracking-widest text-muted">{hale.role}</p>
        <div className="mt-2 text-sm leading-relaxed text-text">{children}</div>
      </div>
    </div>
  );
}

const button =
  "rounded-full bg-gold px-5 py-2 text-sm font-semibold text-ink hover:brightness-110 disabled:opacity-40";
const quiet = "rounded-full border border-line/70 px-4 py-2 text-sm text-muted hover:text-text";

// ── The review ───────────────────────────────────────────────────────────────

export function HaleReview({ onClose }: { onClose: () => void }) {
  const busy = useBankStore((s) => s.busy);
  const [step, setStep] = useState(-1); // -1 intro, 0–3 questions, 4 result
  const [answers, setAnswers] = useState<string[]>(["", "", "", ""]);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BankReview | null>(null);
  const [showCard, setShowCard] = useState(false);

  const submit = async () => {
    setError(null);
    try {
      const r = await takeReview(answers);
      setResult(r.review);
      setStep(4);
      if (r.review.band !== "Getting there") recordChapters([10]);
      if (r.badge) {
        events.emit("badge_awarded", {
          id: "BADGE-BANK-BASICS",
          name: "Banking Basics",
          description: "Passed Mr Hale's banking review",
          tier: "BANK",
        });
      } else {
        audio.play("ui_confirm");
      }
    } catch (e) {
      setError(errorText(e));
      audio.play("ui_error");
    }
  };

  if (showCard) return <SummaryCard onClose={onClose} />;

  return (
    <Modal onClose={onClose} width="lg">
      {step === -1 && (
        <>
          <HaleSays>
            <p>
              "Ah, come in. A bank runs on trust. You trust us with your money; we keep it safe and
              keep an honest record of every dollar. Every rule out there in the hall exists to
              protect that trust."
            </p>
            <p className="mt-2">
              "You've done most of what this bank does. Before I hand you this, tell me in your own
              words…"
            </p>
            <p className="mt-2 text-xs text-muted">
              Four questions. There's no single right product: it's your reasoning that counts. No
              money depends on it, and you can take it again.
            </p>
          </HaleSays>
          <div className="mt-5 flex justify-end gap-2">
            <button onClick={onClose} className={quiet}>
              Not now
            </button>
            <button autoFocus onClick={() => setStep(0)} className={button}>
              I'm ready
            </button>
          </div>
        </>
      )}

      {step >= 0 && step < 4 && (
        <>
          <p className="text-[10px] font-semibold uppercase tracking-widest text-muted">
            The manager's review · {step + 1} of 4
          </p>
          <p className="mt-2 font-display text-lg leading-snug text-text">
            "{REVIEW_QUESTIONS[step]}"
          </p>
          <textarea
            key={step}
            autoFocus
            rows={5}
            value={answers[step]}
            onChange={(e) => {
              const next = [...answers];
              next[step] = e.target.value;
              setAnswers(next);
            }}
            placeholder="In your own words…"
            className="mt-3 w-full rounded-xl border border-line/70 bg-surface-2/60 p-3 text-sm text-text outline-none focus:border-gold/70"
          />
          {error && <p className="mt-2 text-sm text-[#c2410c]">{error}</p>}
          <div className="mt-4 flex justify-between gap-2">
            <button onClick={() => setStep(step - 1)} className={quiet}>
              Back
            </button>
            {step < 3 ? (
              <button
                disabled={answers[step].trim().split(/\s+/).length < 3}
                onClick={() => {
                  audio.play("ui_click");
                  setStep(step + 1);
                }}
                className={button}
              >
                Next question
              </button>
            ) : (
              <button
                disabled={busy || answers[3].trim().split(/\s+/).length < 3}
                onClick={() => void submit()}
                className={button}
              >
                {busy ? "Mr Hale is reading…" : "Hand it to Mr Hale"}
              </button>
            )}
          </div>
        </>
      )}

      {step === 4 && result && (
        <>
          <HaleSays>
            <p className="text-xs uppercase tracking-widest text-muted">Your review</p>
            <p className="font-display text-2xl font-semibold text-gold">{result.band}</p>
            <p className="mt-1">"{result.feedback}"</p>
          </HaleSays>
          <ol className="mt-4 grid gap-2">
            {REVIEW_QUESTIONS.map((q, i) => {
              const key = `q${i + 1}`;
              const n = result.scores[key] ?? 0;
              return (
                <li key={key} className="rounded-xl bg-surface-2/60 px-3 py-2 text-sm">
                  <div className="flex items-start justify-between gap-3">
                    <span className="text-text">{q}</span>
                    <span
                      className="shrink-0 tracking-widest text-gold"
                      aria-label={`${n} out of 5`}
                    >
                      {"●".repeat(n)}
                      <span className="text-line">{"●".repeat(5 - n)}</span>
                    </span>
                  </div>
                  {result.notes[key] && (
                    <p className="mt-1 text-xs text-muted">{result.notes[key]}</p>
                  )}
                </li>
              );
            })}
          </ol>
          {result.band !== "Getting there" ? (
            <p className="mt-4 text-sm leading-relaxed text-text">
              "That's banking. Your money's safe, it's working, you know a good cheque from a bad
              one, what a loan really costs, and a scam when you see one. This is yours."
            </p>
          ) : (
            <p className="mt-4 text-sm leading-relaxed text-text">
              "Have another think, and come back whenever you like. My door's open."
            </p>
          )}
          <div className="mt-5 flex justify-end gap-2">
            {result.band === "Getting there" && (
              <button
                onClick={() => {
                  setStep(0);
                  setResult(null);
                }}
                className={quiet}
              >
                Try again
              </button>
            )}
            <button autoFocus onClick={() => setShowCard(true)} className={button}>
              {result.band === "Getting there" ? "See where I stand" : "Thank you, Mr Hale"}
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}

// ── The summary card ─────────────────────────────────────────────────────────

export function SummaryCard({ onClose }: { onClose: () => void }) {
  const account = useBankStore((s) => s.account);
  const statement = useBankStore((s) => s.statement);
  const deposits = useBankStore((s) => s.deposits);
  const loans = useBankStore((s) => s.loans);
  const credit = useBankStore((s) => s.credit);
  const cash = useEconomyStore((s) => s.coinBalance) ?? 0;
  const chapters = useBankProgress((s) => s.chapters);
  const [badges, setBadges] = useState<EarnedBadge[] | null>(null);
  useEffect(() => {
    api
      .getBadges()
      .then((r) => setBadges(r.badges.filter((b) => b.tier === "BANK")))
      .catch(() => setBadges([]));
  }, []);
  if (!account) return null;
  const y = yearInMoney({ statement, deposits, loans, cash, balance: account.balance });
  const running = deposits.filter((d) => d.status === "active");
  const last = account.reviews.at(-1);

  return (
    <Modal onClose={onClose} width="lg">
      <div className="rounded-2xl bg-gradient-to-br from-[#2a78d6] to-[#0f4c98] p-5 text-white">
        <p className="text-[10px] uppercase tracking-[0.2em] text-[#cfe3fb]">
          Meridian Bank · Downtown branch
        </p>
        <p className="mt-1 font-display text-xl font-semibold">{account.holder}</p>
        {last && (
          <p className="text-xs text-[#cfe3fb]">
            The manager's review: <span className="font-semibold text-white">{last.band}</span>
          </p>
        )}
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
          <Fact label="Bank balance" value={usd(account.balance)} />
          <Fact
            label="Deposits running"
            value={running.length ? `${running.length} · ${usd(y.inDeposits)}` : "None"}
          />
          <Fact label="Interest earned so far" value={usd(y.interestEarned)} />
          <Fact
            label="Credit score"
            value={credit ? `${credit.score} · ${credit.band.name}` : "—"}
          />
          <Fact label="Badges earned" value={badges === null ? "…" : String(badges.length)} />
          <Fact label="Chapters done" value={`${chapters.size} / ${CHAPTERS.length}`} />
        </dl>
      </div>
      {badges && badges.length > 0 && (
        <p className="mt-3 text-xs text-muted">Badges: {badges.map((b) => b.name).join(" · ")}</p>
      )}
      <p className="mt-3 text-xs font-semibold uppercase tracking-widest text-muted">
        Lessons learned
      </p>
      <ul className="mt-1 grid gap-0.5 text-xs text-text sm:grid-cols-2">
        {CHAPTERS.filter((c) => chapters.has(c.id)).map((c) => (
          <li key={c.id}>✓ {c.title}</li>
        ))}
      </ul>
      <div className="mt-5 flex justify-end">
        <button
          autoFocus
          onClick={() => {
            audio.play("ui_close");
            onClose();
          }}
          className={button}
        >
          Close
        </button>
      </div>
    </Modal>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[11px] text-[#cfe3fb]">{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

// ── My year in money ─────────────────────────────────────────────────────────

export function YearInMoneyPanel({ onClose }: { onClose: () => void }) {
  const account = useBankStore((s) => s.account);
  const statement = useBankStore((s) => s.statement);
  const deposits = useBankStore((s) => s.deposits);
  const loans = useBankStore((s) => s.loans);
  const cash = useEconomyStore((s) => s.coinBalance) ?? 0;
  if (!account) return null;
  const y = yearInMoney({ statement, deposits, loans, cash, balance: account.balance });
  const rows: [string, number, string][] = [
    ["Paid into the account", y.paidIn, "cash, cheques, salary and transfers in"],
    ["Paid out of it", -y.paidOut, "cash taken out, card payments, cheques and transfers"],
    ["Interest earned", y.interestEarned, "on savings and on deposits"],
    ["Borrowed", y.borrowed, "every loan, in total"],
    ["Interest paid", -y.interestPaid, "the cost of borrowing, so far"],
  ];

  return (
    <Modal onClose={onClose} width="md">
      <HaleSays>
        <p>
          "Your year in money, from your passbook. I'll say what the numbers are; what to do with
          them is yours to decide."
        </p>
      </HaleSays>
      <dl className="mt-4 grid gap-1.5">
        {rows.map(([label, n, hint]) => (
          <div
            key={label}
            className="flex items-baseline justify-between gap-3 rounded-lg bg-surface-2/60 px-3 py-2"
          >
            <dt className="text-sm text-text">
              {label}
              <span className="block text-[11px] text-muted">{hint}</span>
            </dt>
            <dd className="font-semibold tabular-nums text-text">{usd(n)}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 rounded-xl border border-gold/50 px-3 py-2">
        <p className="text-xs uppercase tracking-widest text-muted">What you're worth today</p>
        <p className="font-display text-2xl font-semibold text-gold">{usd(y.worth)}</p>
        <p className="text-[11px] text-muted">
          {usd(cash)} cash + {usd(account.balance)} in the account
          {y.inDeposits > 0 ? ` + ${usd(y.inDeposits)} in deposits` : ""}
          {y.owed > 0 ? ` − ${usd(y.owed)} still owed on loans` : ""}
        </p>
      </div>
      <div className="mt-5 flex justify-end">
        <button autoFocus onClick={onClose} className={button}>
          Thank you
        </button>
      </div>
    </Modal>
  );
}

// ── Query a transaction ──────────────────────────────────────────────────────

export function QueryTransaction({ onClose }: { onClose: () => void }) {
  const statement = useBankStore((s) => s.statement);
  const [picked, setPicked] = useState<string | null>(null);
  const line = statement.find((l) => l.id === picked);

  return (
    <Modal onClose={onClose} width="lg">
      <HaleSays>
        {line ? (
          <p>"{explainLine(line)}"</p>
        ) : (
          <p>
            "Anything in your passbook you'd like explained? Pick a line and I'll tell you what it
            is."
          </p>
        )}
      </HaleSays>
      <ul className="mt-4 max-h-72 overflow-y-auto rounded-xl border border-line/60">
        {statement.length === 0 && (
          <li className="px-3 py-2 text-sm text-muted">Your passbook has no lines yet.</li>
        )}
        {statement.map((l) => (
          <li key={l.id}>
            <button
              onClick={() => {
                audio.play("ui_click");
                setPicked(l.id);
              }}
              className={`flex w-full items-center justify-between gap-3 border-b border-line/40 px-3 py-2 text-left text-sm last:border-0 ${
                l.id === picked ? "bg-gold/15" : "hover:bg-surface-2/60"
              }`}
            >
              <span className="text-xs tabular-nums text-muted">
                {new Date(l.at).toLocaleDateString(undefined, { day: "numeric", month: "short" })}
              </span>
              <span className="min-w-0 flex-1 truncate text-text">{l.note || l.kind}</span>
              <span className="tabular-nums text-text">
                {l.amount === 0 ? "—" : `${l.amount > 0 ? "+" : "−"}$${Math.abs(l.amount)}`}
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="mt-5 flex justify-end">
        <button autoFocus onClick={onClose} className={button}>
          Thank you
        </button>
      </div>
    </Modal>
  );
}
