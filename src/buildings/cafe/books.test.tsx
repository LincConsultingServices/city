import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { CafeBooks, Payslip } from "@/framework/api";
import { JourneyStageResult } from "@/framework/api";
import { MonthReview } from "./MonthReview";
import { YearBooks } from "./YearBooks";
import { money, nextLine, payslipHead, payslipNote, yearLine } from "./books";
import { stageById } from "./journey";
import { OPENING_WORLD } from "./world";

const books = (over: Partial<CafeBooks> = {}): CafeBooks => ({
  months: 4,
  in: 36650,
  out: 32000,
  left: 4650,
  yearMonths: 4,
  yearIn: 36650,
  yearOut: 32000,
  yearLeft: 4650,
  startLeft: 1000,
  nowLeft: 1280,
  byMonth: [],
  ...over,
});
const slip = (over: Partial<Payslip> = {}): Payslip => ({
  stageId: "cafe.l1",
  months: 4,
  total: 645,
  paid: true,
  inBank: false,
  balance: 745,
  ...over,
});

describe("the four-month review", () => {
  const show = (b: CafeBooks | null, p: Payslip | null) =>
    render(
      <MonthReview
        data={{
          stage: stageById("cafe.l1")!,
          books: b,
          payslip: p,
          trail: [],
          world: OPENING_WORLD,
        }}
        onClose={vi.fn()}
      />,
    );

  it("shows your pay, and money in, out and left over", () => {
    show(books(), slip());
    for (const t of ["$645", "$36,650", "$32,000", "$4,650"])
      expect(screen.getByText(t)).toBeInTheDocument();
    expect(screen.getByText(/Employee · 4 months/)).toHaveTextContent("Paid to you in cash.");
  });

  it("never says how a decision went", () => {
    const { container } = show(books(), slip());
    expect(container.textContent).not.toMatch(/best|worst|normal|%|developing|strong|advanced/i);
  });

  it("still opens when the figures never came", () => {
    show(null, null);
    expect(screen.queryByText("Your pay")).toBeNull();
    expect(screen.getByRole("button", { name: "On to the next thing" })).toBeInTheDocument();
  });
});

describe("the words for the money", () => {
  it("says who the pay is for, and where it went", () => {
    expect(payslipHead(slip({ stageId: "cafe.l2" }))).toBe("Branch Manager · 4 months");
    expect(payslipNote(slip({ inBank: true }))).toMatch(/bank account/);
    expect(payslipNote(slip({ paid: false }))).toMatch(/earlier career/);
    expect(money(-300)).toBe("−$300");
  });

  it("tells the year plainly, loss or not", () => {
    expect(yearLine(books({ nowLeft: 2030 }))).toMatch(/\$1,000 left over.*it was \$2,030 a month/);
    expect(yearLine(books({ nowLeft: -120 }))).toMatch(/losing \$120 a month/);
    expect(nextLine(books())).toBeNull();
    expect(nextLine(books({ nextLeft: 2400 }))).toMatch(/\$2,400 left each month/);
  });
});

describe("the year, month by month", () => {
  it("has a bar for every month, each readable without a mouse", () => {
    const byMonth = [1120, 1080, 1170, 1280, 1310, 1510, 1660, 1880, 1700, 1900, -50, 2100];
    render(<YearBooks books={books({ byMonth, yearMonths: 12 })} />);
    expect(screen.getAllByRole("button")).toHaveLength(12);
    fireEvent.focus(screen.getByRole("button", { name: "Month 11: −$50 left over" }));
    expect(screen.getByText("Month 11: −$50")).toBeInTheDocument();
    expect(screen.getByText("CEO")).toBeInTheDocument();
  });
});

describe("the server's answer", () => {
  const base = {
    runId: "jr",
    stageId: "cafe.l1",
    revenue: 280,
    revenueDelta: 280,
    roleReached: "employee",
  };
  it("reads the pay and the books, and an older server without them", () => {
    const now = JourneyStageResult.parse({ ...base, payslip: slip(), books: books() });
    expect(now.payslip?.total).toBe(645);
    expect(now.books?.left).toBe(4650);
    const old = JourneyStageResult.parse(base);
    expect(old.payslip ?? null).toBeNull();
    expect(old.books ?? null).toBeNull();
  });
});
