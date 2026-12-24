import { describe, expect, it } from "vitest";
import { STAGES } from "@/buildings/cafe/journey";
import { cafeCalendar, cafeMonths, calendarLabel } from "./calendar";

describe("the city's calendar", () => {
  it("starts at year 1, month 1, and turns over after twelve", () => {
    expect(calendarLabel(0)).toBe("Year 1 · Month 1");
    expect(calendarLabel(11)).toBe("Year 1 · Month 12");
    expect(calendarLabel(12)).toBe("Year 2 · Month 1");
    expect(calendarLabel(24)).toBe("Year 3 · Month 1");
  });

  it("makes the café one year, four months to each review", () => {
    expect(cafeCalendar("cafe.l1")).toBe("Year 1 · Month 1");
    expect(cafeCalendar("cafe.review1")).toBe("Year 1 · Month 5");
    expect(cafeCalendar("cafe.review2")).toBe("Year 1 · Month 9");
    expect(cafeCalendar("cafe.succession")).toBe("Year 1 · Month 12");
    expect(cafeCalendar("cafe.exit", "ceo")).toBe("Year 2 · Month 1");
  });

  it("knows every stage of the career, and never runs backwards", () => {
    let last = 0;
    for (const s of STAGES) {
      const m = cafeMonths(s.id, s.role);
      expect(m).toBeGreaterThanOrEqual(last);
      last = m;
    }
    expect(last).toBe(12);
  });

  it("keeps the months worked by somebody who left early", () => {
    expect(cafeMonths("cafe.exit", "employee")).toBe(4);
    expect(cafeMonths("cafe.exit", "branch_manager")).toBe(8);
    expect(cafeMonths(undefined, undefined)).toBe(0);
  });
});
