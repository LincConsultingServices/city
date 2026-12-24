// The café's money and yours, in the words the review and the last report use.
//
// All the sums are the server's (academy-backend, journey_money.go). A month is
// one decision, so before the door only a level's four months together ever
// arrive here; the year month by month comes with the report and not before.
import type { CafeBooks, Payslip } from "@/framework/api";
import { ROLE_LABEL, stageById } from "./journey";

/** "$1,240", "−$300": what is there, not a change, so no plus sign. */
export function money(n: number): string {
  const abs = `$${Math.abs(Math.round(n)).toLocaleString("en-US")}`;
  return n < 0 ? `−${abs}` : abs;
}

/** Who the pay is for: "Employee · 4 months". */
export function payslipHead(p: Payslip): string {
  const stage = stageById(p.stageId);
  const months = `${p.months} ${p.months === 1 ? "month" : "months"}`;
  return stage ? `${ROLE_LABEL[stage.role]} · ${months}` : months;
}

/** Where the pay went. */
export function payslipNote(p: Payslip): string {
  if (!p.paid) return "You were paid for these months in an earlier career, so not again.";
  return p.inBank ? "Paid into your bank account." : "Paid to you in cash.";
}

/** What the year came to, in a sentence or two. */
export function yearLine(b: CafeBooks): string {
  const now =
    b.nowLeft < 0
      ? `it was losing ${money(-b.nowLeft)} a month`
      : `it was ${money(b.nowLeft)} a month`;
  return `When you were hired, the café had ${money(b.startLeft)} left over each month. By the end, ${now}.`;
}

/** What you leave behind, or null if nobody was handed the café. */
export function nextLine(b: CafeBooks): string | null {
  if (typeof b.nextLeft !== "number") return null;
  return b.nextLeft < 0
    ? `Under whoever you chose, it is on course to lose about ${money(-b.nextLeft)} a month next year.`
    : `Under whoever you chose, it is on course to have about ${money(b.nextLeft)} left each month next year.`;
}
