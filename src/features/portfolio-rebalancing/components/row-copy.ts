import type { PortfolioRow } from "../lib/portfolio";
import type { PortfolioCopy, PortfolioFormat } from "./portfolio-format";

/** The "Desvío" column: how far the fund sits from its target, in percentage points. */
export function deviationLabel(row: PortfolioRow, fmt: PortfolioFormat, copy: PortfolioCopy) {
  if (row.differencePp === null || row.status === "unavailable") return { text: "—", tone: "text-tertiary-foreground" };
  if (row.status === "balanced") return { text: copy.onTarget, tone: "text-tertiary-foreground" };
  // Positive pp means the fund still needs weight.
  if (row.differencePp > 0) return { text: fmt.fill(copy.short, { pp: fmt.number(row.differencePp) }), tone: "font-semibold text-primary-foreground" };
  return { text: fmt.fill(copy.over, { pp: fmt.number(-row.differencePp) }), tone: "text-secondary-foreground" };
}

/** The "Qué hacer" column: the euro amount to receive (underweight) or give (overweight). */
export function actionLabel(row: PortfolioRow, fmt: PortfolioFormat, copy: PortfolioCopy) {
  const cents = row.differenceCents ?? 0;
  if (row.status === "unavailable") return { text: "—", tone: "text-tertiary-foreground" };
  if (row.status === "balanced") return { text: copy.onTarget, tone: "text-tertiary-foreground" };
  if (cents < 0) return { text: fmt.fill(copy.receives, { amount: fmt.money(-cents) }), tone: "font-semibold text-danger-solid" };
  return { text: fmt.fill(copy.gives, { amount: fmt.money(cents) }), tone: "font-semibold text-primary-foreground" };
}

export function growthTone(cents: number) {
  return cents > 0 ? "text-positive-foreground" : cents < 0 ? "text-danger-foreground" : "text-secondary-foreground";
}
