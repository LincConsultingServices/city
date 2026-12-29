// The café's money and yours, in the words the review and the last report use.
//
// All the sums are the server's (academy-backend, journey_money.go). Your pay
// arrives month by month when a level closes. The café's own money does not: a
// month is one decision, so before the door only a level's four months together
// ever arrive here.
import type { CafeBooks, Payslip } from "@/framework/api";
import { ROLE_LABEL, stageById } from "./journey";

/** What each month was about, by the decision in it. */
const MONTH: Readonly<Record<string, string>> = {
  "cafe.l1.s1": "The oat milk request",
  "cafe.l1.s2": "The wrong drink",
  "cafe.l1.s3": "The late sandwich",
  "cafe.l1.s4": "The morning queue",
  "cafe.l2.s1": "Sam's late mornings",
  "cafe.l2.s2": "Tomas and Dev's argument",
  "cafe.l2.s3": "Sam and the furious customer",
  "cafe.l2.s4": "The holiday rota",
  "cafe.l3.s1": "The iced drink",
  "cafe.l3.s2": "Ray's food truck",
  "cafe.l3.s3": "The spare cash",
  "cafe.l3.s4": "The café across the street",
  "cafe.succession.pick": "Choosing who gets it",
};
export const monthName = (unitId: string): string => MONTH[unitId] ?? "A month's work";

/** The full month's wage a payslip's percentages are of, or null if it cannot be told. */
export function wageOf(p: Payslip): number | null {
  const l = p.lines?.find((x) => x.percent > 0);
  return l ? Math.round((l.amount * 100) / l.percent) : null;
}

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
