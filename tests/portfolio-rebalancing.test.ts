import { describe, expect, it } from "vitest";
import { createPortfolioFormat } from "@/features/portfolio-rebalancing/components/portfolio-format";
import { getDictionary } from "@/lib/i18n";
import { calculatePortfolio, calculateTransfers, loadPortfolioState, SAMPLE_FUNDS, parseMoneyToCents, parseTargetToBps, validateFunds, type PortfolioFund } from "@/features/portfolio-rebalancing/lib/portfolio";

const fixture: PortfolioFund[] = [
  { id: "fund-a", code: "FUND-A", name: "Fund A", investedCents: 800_000, currentCents: 900_000, targetBps: 5_000 },
  { id: "fund-b", code: "FUND-B", name: "Fund B", investedCents: 200_000, currentCents: 300_000, targetBps: 5_000 },
];

describe("portfolio calculations", () => {
  it("provides a valid three-fund fictional sample with targets totaling 100%", () => {
    expect(SAMPLE_FUNDS).toHaveLength(3);
    expect(validateFunds(SAMPLE_FUNDS)).toBe(true);
    expect(calculatePortfolio(SAMPLE_FUNDS).totals.targetBps).toBe(10_000);
  });

  it("calculates row values and totals from source amounts", () => {
    const { rows, totals } = calculatePortfolio(fixture);
    expect(totals).toMatchObject({ investedCents: 1_000_000, currentCents: 1_200_000, growthCents: 200_000, growthPercent: 20 });
    expect(rows.map(({ currentWeight, differenceCents, differencePp, growthPercent }) => ({ currentWeight, differenceCents, differencePp, growthPercent }))).toEqual([
      { currentWeight: 75, differenceCents: 300_000, differencePp: -25, growthPercent: 12.5 },
      { currentWeight: 25, differenceCents: -300_000, differencePp: 25, growthPercent: 50 },
    ]);
  });

  it("does not average individual returns for portfolio growth", () => {
    const { totals } = calculatePortfolio(fixture);
    expect(totals.growthPercent).toBe(20);
    expect(totals.growthPercent).not.toBe((12.5 + 50) / 2);
  });

  it("uses positive euro difference for overweight and positive pp for underweight", () => {
    const { rows } = calculatePortfolio(fixture);
    expect(rows[0].differenceCents).toBeGreaterThan(0);
    expect(rows[0].differencePp).toBeLessThan(0);
    expect(rows[1].differenceCents).toBeLessThan(0);
    expect(rows[1].differencePp).toBeGreaterThan(0);
  });

  it("requires an exact integer-basis-point target total", () => {
    expect(calculatePortfolio(fixture).totals.targetBps).toBe(10_000);
    expect(calculatePortfolio([{ ...fixture[0], targetBps: 5_001 }, fixture[1]]).totals.targetBps).toBe(10_001);
    expect(parseTargetToBps("50.001")).toBeNull();
    expect(parseTargetToBps("100.01")).toBeNull();
  });

  it("handles zero invested capital and zero portfolio value without non-finite values", () => {
    const zeroInvested = calculatePortfolio([{ ...fixture[0], investedCents: 0 }]);
    expect(zeroInvested.rows[0].growthCents).toBe(900_000);
    expect(zeroInvested.rows[0].growthPercent).toBeNull();
    const zeroValue = calculatePortfolio(fixture.map((fund) => ({ ...fund, currentCents: 0 })));
    expect(zeroValue.rows.every((row) => row.currentWeight === null && row.differenceCents === null && row.status === "unavailable")).toBe(true);
    expect(zeroValue.totals.growthPercent).toBe(-100);
    expect(JSON.stringify(zeroValue)).not.toMatch(/NaN|Infinity/);
  });
});

describe("portfolio input and persistence validation", () => {
  it("parses nonnegative cents and basis points without float drift", () => {
    expect(parseMoneyToCents("8.001")).toBeNull();
    expect(parseMoneyToCents("-1")).toBeNull();
    expect(parseMoneyToCents("1.20")).toBe(120);
    expect(parseMoneyToCents("1,20")).toBe(120);
    expect(parseMoneyToCents("1.234,56")).toBe(123456);
    expect(parseMoneyToCents("1,234.56")).toBe(123456);
    expect(parseTargetToBps("99.99")).toBe(9_999);
    expect(parseTargetToBps("")).toBeNull();
  });

  it("allows omitted codes while rejecting duplicate non-empty codes", () => {
    expect(validateFunds([{ ...fixture[0], code: "" }, { ...fixture[1], code: "" }])).toBe(true);
    expect(validateFunds([{ ...fixture[0], code: "  " }, { ...fixture[1], code: "" }])).toBe(true);
    expect(validateFunds([{ ...fixture[0] }, { ...fixture[1], code: "fund-a" }])).toBe(false);
  });

  it("rejects malformed or unsupported stored data", () => {
    expect(loadPortfolioState("not json")).toBeNull();
    expect(loadPortfolioState(JSON.stringify({ version: 2, funds: fixture }))).toBeNull();
    expect(loadPortfolioState(JSON.stringify({ version: 1, funds: fixture }))).toEqual({ funds: fixture, mode: "custom" });
    expect(loadPortfolioState(JSON.stringify({ version: 1, funds: fixture }))).toEqual({ funds: fixture, mode: "custom" });
    expect(loadPortfolioState(JSON.stringify({ version: 1, funds: [] }))).toEqual({ funds: [], mode: "sample" });
  });
});

describe("rebalancing transfers", () => {
  it("pairs the overweight funds with the underweight fund, largest first", () => {
    const { rows } = calculatePortfolio(SAMPLE_FUNDS);
    const northstar = rows.find((row) => row.code === "MOCK-GLOBAL")!.id;
    const harbor = rows.find((row) => row.code === "MOCK-BONDS")!.id;
    const clover = rows.find((row) => row.code === "MOCK-EM")!.id;
    expect(calculateTransfers(rows)).toEqual([
      { fromId: clover, toId: northstar, cents: 56_000 },
      { fromId: harbor, toId: northstar, cents: 15_000 },
    ]);
  });

  it("returns no transfers when every fund is on target", () => {
    const onTarget: PortfolioFund[] = [
      { id: "a", code: "A", name: "A", investedCents: 100, currentCents: 5_000, targetBps: 5_000 },
      { id: "b", code: "B", name: "B", investedCents: 100, currentCents: 5_000, targetBps: 5_000 },
    ];
    expect(calculateTransfers(calculatePortfolio(onTarget).rows)).toEqual([]);
  });
});

it("does not suggest a transfer for an indivisible half-cent imbalance", () => {
  const funds = fixture.map((fund, index) => ({ ...fund, currentCents: index ? 5000 : 5001, targetBps: 5000 }));
  expect(calculateTransfers(calculatePortfolio(funds).rows)).toEqual([]);
});


describe("persistence and rounding regressions", () => {
  it("accepts zero money and zero target", () => {
    expect(parseMoneyToCents("0")).toBe(0);
    expect(parseTargetToBps("0")).toBe(0);
  });
  it("rejects duplicate stored ids", () => {
    expect(validateFunds([fixture[0], { ...fixture[1], id: fixture[0].id }])).toBe(false);
  });
  it("returns whole cents for fractional target amounts", () => {
    const funds = fixture.map((fund, i) => ({ ...fund, currentCents: i ? 200 : 101, targetBps: i ? 5000 : 5000 }));
    const transfers = calculateTransfers(calculatePortfolio(funds).rows);
    expect(transfers).toEqual([{ fromId: "fund-b", toId: "fund-a", cents: 50 }]);
    expect(transfers.every((transfer) => Number.isInteger(transfer.cents))).toBe(true);
  });
});

it("does not interpolate placeholders inside supplied names and displays sub-euro amounts", () => {
  const fmt = createPortfolioFormat("en", getDictionary("en").portfolio);
  expect(fmt.fill("{name} · {total}", { name: "A {total}", total: 3 })).toBe("A {total} · 3");
  expect(fmt.money(1)).toContain("0.01");
  expect(fmt.signedMoney(-30)).toContain("0.30");
});
