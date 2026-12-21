import { peekProjectionSession } from "@/features/compound-calculator/lib/projection-session";
import { calculatePortfolio, loadPortfolioState, PORTFOLIO_STORAGE_KEY, SAMPLE_FUNDS } from "@/features/portfolio-rebalancing/lib/portfolio";
import type { Currency } from "@/lib/currency";
import type { Locale } from "@/lib/locales";

export type NavPreviewData = {
  /** Last projection the user ran in this tab; null until they run one. */
  projection: { years: number; finalBalance: number; currency: Currency; points: number[] } | null;
  /** Current portfolio weights (0–1), largest first, and how many funds sit off target. */
  balancing: { moves: number; weights: number[] };
};

// Read once per menu open, from the same stores the calculator and portfolio pages write.
export function readNavPreviewData(locale: Locale): NavPreviewData {
  const session = peekProjectionSession(locale);
  let projection: NavPreviewData["projection"] = null;
  if (session) {
    const expected = session.projection.scenarios.find((scenario) => scenario.name === "expected");
    if (expected) {
      projection = {
        years: session.projection.resolved_inputs.duration_years,
        finalBalance: Number(expected.final_summary.nominal_balance),
        currency: session.currency,
        points: expected.annual_points.map((point) => Number(point.nominal_balance)),
      };
    }
  }

  let stored: ReturnType<typeof loadPortfolioState> = null;
  try {
    stored = loadPortfolioState(window.localStorage.getItem(PORTFOLIO_STORAGE_KEY));
  } catch {
    stored = null;
  }
  const { rows } = calculatePortfolio(stored?.funds ?? SAMPLE_FUNDS);
  const moves = rows.filter((row) => row.status === "overweight" || row.status === "underweight").length;
  const weights = rows
    .map((row) => (row.currentWeight ?? 0) / 100)
    .sort((a, b) => b - a);
  return { projection, balancing: { moves, weights } };
}
