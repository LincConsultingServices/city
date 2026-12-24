// The city's calendar: one for the whole story, moved on by finishing stages
// and never by the clock on the wall.
//
// The café is the first year: each of its three levels, up to its review, is
// four months. The bank is the second: the server moves its months on as the
// chapters are done (bank_time.go), because money moves with them. Going away
// for a week changes nothing, and nor does playing fast.
import { readSession } from "@/framework/session/sync";

/** Months in the café's year that are over once you are on each stage. */
const CAFE_MONTHS: Readonly<Record<string, number>> = {
  "cafe.interview": 0,
  "cafe.gate1": 0,
  "cafe.l1": 0,
  "cafe.review1": 4,
  "cafe.gate2": 4,
  "cafe.l2": 4,
  "cafe.review2": 8,
  "cafe.gate3": 8,
  "cafe.l3": 8,
  // Choosing who takes over is the last thing in the year.
  "cafe.succession": 11,
};

/** Months over for somebody who left the café early, by the job they had reached. */
const LEFT_AS: Readonly<Record<string, number>> = {
  employee: 4,
  branch_manager: 8,
  ceo: 12,
};

/** How many months of the café's year are over. */
export function cafeMonths(stageId?: unknown, role?: unknown): number {
  if (stageId === "cafe.exit") return LEFT_AS[String(role)] ?? 0;
  return CAFE_MONTHS[String(stageId)] ?? 0;
}

function savedCafeMonths(): number {
  const blob = readSession("cafe") as { stageId?: unknown; role?: unknown } | null;
  return cafeMonths(blob?.stageId, blob?.role);
}

/** "Year 2 · Month 3": the month that is under way after this many are over. */
export function calendarLabel(monthsOver: number): string {
  return `Year ${Math.floor(monthsOver / 12) + 1} · Month ${(monthsOver % 12) + 1}`;
}

/** The calendar in the café. */
export const cafeCalendar = (stageId: string, role?: string): string =>
  calendarLabel(cafeMonths(stageId, role));

/** The calendar in the bank: the café's year, then the bank's months. */
export const bankCalendar = (bankMonths: number): string =>
  calendarLabel(savedCafeMonths() + bankMonths);
