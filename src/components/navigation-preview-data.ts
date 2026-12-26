import { peekProjectionSession } from "@/features/compound-calculator/lib/projection-session";
import { calculatePortfolio, calculateTransfers, loadPortfolioState, LEGACY_PORTFOLIO_STORAGE_KEY, PORTFOLIO_STORAGE_KEY, SAMPLE_FUNDS } from "@/features/portfolio-rebalancing/lib/portfolio";
import type { Currency } from "@/lib/currency";
import type { Locale } from "@/lib/locales";

export type NavPreviewData = {
  /** Last projection the user ran in this tab; null until they run one. */
  projection: { years: number; finalBalance: number; currency: Currency; points: number[] } | null;
  /** Current portfolio weights (0–1), transfer count and data provenance. */
  balancing: { moves: number; weights: number[]; sample: boolean; available: boolean; onTarget: boolean; complete: boolean };
};

// Read once per menu open, from the same stores the calculator and portfolio pages write.
export function readNavPreviewData(locale: Locale): NavPreviewData {
  const session = peekProjectionSession(locale);
  let projection: NavPreviewData["projection"] = null;
  if (session && !session.sample) {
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
  let absent = false;
  try {
    const raw = window.localStorage.getItem(PORTFOLIO_STORAGE_KEY) ?? window.localStorage.getItem(LEGACY_PORTFOLIO_STORAGE_KEY);
    absent = raw === null;
    stored = loadPortfolioState(raw);
  } catch { /* An unreadable store is not sample data. */ }
  const sample = absent || stored?.mode === "sample";
  const funds = stored?.mode === "sample" && stored.funds.length === 0 ? SAMPLE_FUNDS : stored?.funds ?? (absent ? SAMPLE_FUNDS : []);
  const { rows, totals } = calculatePortfolio(funds);
  const moves = calculateTransfers(rows).length;
  const available = rows.length > 0 && totals.currentCents > 0;
  const complete = totals.targetBps === 10_000;
  const onTarget = available && complete && rows.every((row) => row.status === "balanced");
  const weights = rows
    .map((row) => (row.currentWeight ?? 0) / 100)
    .sort((a, b) => b - a);
  return { projection, balancing: { moves, weights, sample, available, onTarget, complete } };
}
