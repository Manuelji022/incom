import type { CompoundInterestProjectionResponse, ProjectionPoint, ProjectionScenario } from "@/features/compound-calculator/types/compound-interest";

// The form's sample assumptions (projectionDefaults): €40,000 plus €1,000 a month, paid at the start of the month and raised 2% a year.
const principal = 40_000;
const durationYears = 25;
const monthlyFeeRate = 0.05 / 100 / 12;
const money = (value: number) => value.toFixed(2);

function buildScenario(name: ProjectionScenario["name"], annualReturn: number): ProjectionScenario {
  const monthlyGrowth = Math.pow(1 + annualReturn / 100, 1 / 12);
  let balance = principal;
  let contributions = 0;
  let fees = 0;
  const points: ProjectionPoint[] = [];

  for (let year = 0; year <= durationYears; year += 1) {
    // Like the API: the contribution is rounded to cents each year, then each month adds it, grows and charges the fee.
    const contribution = Number(money(1000 * Math.pow(1.02, year - 1)));
    for (let month = 0; year > 0 && month < 12; month += 1) {
      balance = (balance + contribution) * monthlyGrowth;
      const fee = balance * monthlyFeeRate;
      balance -= fee;
      fees += fee;
      contributions += contribution;
    }
    points.push({
      year,
      nominal_balance: money(balance),
      initial_principal: money(principal),
      cumulative_contributions: money(contributions),
      cumulative_investment_growth: money(balance - principal - contributions),
      cumulative_fees_paid: money(fees),
      inflation_adjusted_balance: money(balance / Math.pow(1.02, year)),
    });
  }

  const { nominal_balance, cumulative_fees_paid, inflation_adjusted_balance } = points.at(-1)!;
  return {
    name,
    annual_return_percent: String(annualReturn),
    final_summary: { nominal_balance, cumulative_fees_paid, inflation_adjusted_balance },
    annual_points: points,
  };
}

// Sample shown until the first calculation. Matches the projection API's answer for these assumptions to the cent.
export const mockProjection: CompoundInterestProjectionResponse = {
  resolved_inputs: {
    duration_years: durationYears,
    expected_annual_inflation_percent: { value: "2", source: "mock" },
  },
  scenarios: [buildScenario("low", 6), buildScenario("expected", 8), buildScenario("high", 10)],
};
