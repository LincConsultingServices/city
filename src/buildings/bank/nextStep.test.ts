import { describe, expect, it } from "vitest";
import { bankNextStep, exploredBy, type Explored, type TourState } from "./nextStep";
import { stationById } from "./room";

const base: TourState = {
  hasAccount: true,
  deposited: true,
  hasCard: true,
  heldCheque: false,
  printed: false,
  hasDeposits: false,
  hasLoans: false,
  explored: new Set<Explored>(),
};
const withExplored = (...e: Explored[]): TourState => ({ ...base, explored: new Set(e) });

describe("the bank's Next card", () => {
  it("starts with Rosa's tour, then an account, then paying in", () => {
    expect(bankNextStep({ ...base, hasAccount: false, deposited: false })?.station).toBe(
      "st_welcome",
    );
    expect(
      bankNextStep({
        ...base,
        hasAccount: false,
        deposited: false,
        explored: new Set<Explored>(["tour"]),
      })?.station,
    ).toBe("st_accounts");
    expect(bankNextStep({ ...base, deposited: false })?.station).toBe("st_token");
  });

  it("moves on from the ticket machine to the window once you hold a ticket", () => {
    const paying = { ...base, deposited: false };
    const a = { label: "A-048", service: "cash", called: false } as const;
    expect(bankNextStep({ ...paying, ticket: null })?.station).toBe("st_token");
    const waiting = bankNextStep({ ...paying, ticket: a });
    expect(waiting?.station).toBe("st_window1");
    expect(waiting?.line).toMatch(/A-048/);
    expect(waiting?.line).not.toMatch(/take a ticket/i);
    const called = bankNextStep({ ...paying, ticket: { ...a, called: true } });
    expect(called?.station).toBe("st_window1");
    expect(called?.line).toMatch(/is up/);
    // The wrong ticket doesn't help: the machine again.
    const b = { label: "B-048", service: "desk", called: false } as const;
    expect(bankNextStep({ ...paying, ticket: b })?.station).toBe("st_token");
    // Paid in: a ticket still in your hand never holds the card back.
    expect(bankNextStep({ ...base, ticket: a })?.station).toBe("st_printer");
  });

  it("does the same for a cheque and a B ticket", () => {
    const cheque = { ...withExplored("printer", "atmcash"), heldCheque: true };
    const b = { label: "B-048", service: "desk", called: false } as const;
    expect(bankNextStep({ ...cheque, ticket: b })?.station).toBe("st_window2");
    expect(bankNextStep({ ...cheque, ticket: { ...b, called: true } })?.line).toMatch(/is up/);
    const a = { label: "A-048", service: "cash", called: false } as const;
    expect(bankNextStep({ ...cheque, ticket: a })?.station).toBe("st_dropbox");
  });

  it("carries on after the first deposit instead of stopping", () => {
    expect(bankNextStep(base)).not.toBeNull();
  });

  it("sends you for your card first, and keeps a cheque in your pocket until after the ATM", () => {
    expect(bankNextStep({ ...base, heldCheque: true, hasCard: false })?.station).toBe(
      "st_accounts",
    );
    expect(bankNextStep({ ...withExplored("printer"), heldCheque: true })?.station).toBe("st_atm");
    expect(bankNextStep({ ...withExplored("printer", "atmcash"), heldCheque: true })?.station).toBe(
      "st_dropbox",
    );
  });

  it("walks the chapters in order, each stop going once it is done", () => {
    const moved = { ...base, movedMoney: true };
    const order: Array<[TourState, string | undefined]> = [
      [withExplored(), "st_printer"],
      [withExplored("printer"), "st_atm"],
      [withExplored("printer", "atmcash"), "st_window2"],
      [withExplored("printer", "spot", "atmcash"), "st_accounts"],
      [{ ...moved, explored: new Set<Explored>(["printer", "spot", "atmcash"]) }, "st_savings"],
      [
        { ...moved, explored: new Set<Explored>(["printer", "spot", "atmcash", "grow"]) },
        "st_loans",
      ],
      [
        { ...moved, explored: new Set<Explored>(["printer", "spot", "atmcash", "grow", "credit"]) },
        "st_loans",
      ],
      [
        {
          ...moved,
          explored: new Set<Explored>(["printer", "spot", "atmcash", "grow", "credit", "loancost"]),
        },
        undefined,
      ],
    ];
    for (const [st, station] of order) {
      expect(bankNextStep(st)?.station).toBe(station);
    }
  });

  it("does not count opening Farah's or Sofia's desk as the stop", () => {
    const st = { ...base, movedMoney: true, printed: true };
    expect(
      bankNextStep({ ...st, explored: new Set<Explored>(["spot", "atmcash", "savings"]) })?.station,
    ).toBe("st_savings");
    expect(
      bankNextStep({ ...st, explored: new Set<Explored>(["spot", "atmcash", "grow", "credit"]) })
        ?.station,
    ).toBe("st_loans");
  });

  it("says only what is left to do at Sofia's desk", () => {
    const st = { ...base, movedMoney: true, printed: true };
    const at = (...e: Explored[]) =>
      bankNextStep({ ...st, explored: new Set<Explored>(["spot", "atmcash", "grow", ...e]) });
    expect(at()?.line).toMatch(/can show you your credit score, and what a loan/);
    expect(at("credit")?.line).toMatch(/also show you what a loan would cost/);
    expect(at("loancost")?.line).toMatch(/also show you your credit score/);
  });

  it("skips stops the account shows you have already done", () => {
    const s = bankNextStep({
      ...withExplored("atmcash", "spot"),
      printed: true,
      hasDeposits: true,
      hasLoans: true,
      movedMoney: true,
    });
    expect(s).toBeNull();
  });

  it("carries on past the desks: the phone, then Mr Hale", () => {
    const after = {
      ...withExplored("atmcash", "spot"),
      printed: true,
      hasDeposits: true,
      hasLoans: true,
      movedMoney: true,
    };
    const phone = bankNextStep({ ...after, scamComing: true, reviewReady: true });
    expect(phone?.station).toBe("st_guard");
    expect(phone?.line).toMatch(/phone/);
    const hale = bankNextStep({ ...after, reviewReady: true });
    expect(hale?.station).toBe("st_manager");
    expect(hale?.line).toMatch(/Mr Hale/);
    expect(bankNextStep({ ...after, reviewReady: true, reviewRetry: true })?.line).toMatch(/again/);
  });

  it("never tells you what to do with your money", () => {
    const lines: string[] = [];
    const after = { ...base, printed: true, movedMoney: false };
    for (const st of [
      after,
      { ...after, movedMoney: true, explored: new Set<Explored>(["spot", "atmcash"]) },
      { ...after, movedMoney: true, explored: new Set<Explored>(["spot", "atmcash", "grow"]) },
    ])
      lines.push(bankNextStep(st)?.line ?? "");
    for (const l of lines) expect(l).not.toMatch(/\byou should\b|\bbest\b|\brecommend/i);
  });

  it("only ever points at a real station", () => {
    const states: TourState[] = [
      { ...base, hasAccount: false, deposited: false },
      { ...base, deposited: false },
      { ...base, heldCheque: true },
      { ...base, hasCard: false },
      withExplored(),
      withExplored("printer"),
      withExplored("printer", "atmcash"),
      withExplored("printer", "atmcash", "spot"),
      withExplored("printer", "atmcash", "spot", "savings"),
      { ...base, printed: true, explored: new Set<Explored>(["spot", "atmcash"]) },
      {
        ...base,
        hasDeposits: true,
        hasLoans: true,
        movedMoney: true,
        printed: true,
        explored: new Set<Explored>(["spot", "atmcash"]),
        scamComing: true,
      },
      {
        ...base,
        hasDeposits: true,
        hasLoans: true,
        movedMoney: true,
        printed: true,
        explored: new Set<Explored>(["spot", "atmcash"]),
        reviewReady: true,
      },
    ];
    for (const st of states) {
      const step = bankNextStep(st);
      expect(step && stationById(step.station)).toBeTruthy();
    }
  });

  it("never tells anyone what to do with their money", () => {
    const lines = [
      withExplored(),
      withExplored("printer"),
      withExplored("printer", "atmcash"),
      withExplored("printer", "atmcash", "spot"),
      withExplored("printer", "atmcash", "spot", "savings"),
    ].map((s) => bankNextStep(s)?.line ?? "");
    for (const l of lines) expect(l).not.toMatch(/\byou should\b|\bbest\b|\brecommend/i);
  });

  it("counts the panels that belong to each stop", () => {
    expect(exploredBy({ kind: "window2" })).toBe("printer");
    expect(exploredBy({ kind: "calculator" })).toBe("savings");
    expect(exploredBy({ kind: "credit" })).toBe("credit");
    expect(exploredBy({ kind: "rates" })).toBeNull();
  });
});
