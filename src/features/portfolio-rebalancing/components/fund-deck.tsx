"use client";

import type { CSSProperties, ReactNode } from "react";

import { Stepper } from "@/components/primitives/stepper";
import { formatBpsForInput, parseTargetToBps, type PortfolioRow } from "../lib/portfolio";
import type { PortfolioFormat, PortfolioCopy } from "./portfolio-format";
import { actionLabel, deviationLabel, growthTone } from "./row-copy";
import type { EditableLayout } from "./funds-table";

type FundDeckProps = {
  rows: PortfolioRow[];
  copy: PortfolioCopy;
  fmt: PortfolioFormat;
  editing: boolean;
  renderDelete: (row: PortfolioRow) => ReactNode;
  /** Inline editor for a field (name, code, invested); the same input the desktop table uses. */
  renderInput: (row: PortfolioRow, field: "code" | "name" | "investedCents", layout: EditableLayout) => ReactNode;
  onTargetChange: (row: PortfolioRow, bps: number) => void;
};

/** Mobile "Baraja": one card per fund. Below the lg breakpoint (where the table takes over), each card sticks under the previous one as the list scrolls. */
export function FundDeck({ rows, copy, fmt, editing, renderDelete, renderInput, onTargetChange }: FundDeckProps) {
  return (
    <section aria-labelledby="portfolio-deck-title" className="flex flex-col gap-4">
      <h2 id="portfolio-deck-title" className="text-sm/5 font-medium text-secondary-foreground">{copy.deckHint}</h2>
      <ul className="flex flex-col gap-3 pb-6">
        {rows.map((row, index) => {
          const action = actionLabel(row, fmt, copy);
          const deviation = deviationLabel(row, fmt, copy);
          const weight = row.currentWeight ?? 0;
          const target = Math.min(100, Math.max(0, row.targetBps / 100));
          // Dark text on the dark fern shade fails contrast in light mode, so the text flips with the theme.
          const actionTone = row.differenceCents !== null && row.differenceCents < 0
            ? "bg-positive-foreground text-on-brand-solid-foreground"
            : row.differenceCents !== null && row.differenceCents > 0
              ? "bg-primary-foreground text-page"
              : "bg-sunken text-secondary-foreground";
          return (
            // Each card sticks 12px lower than the one before it, so the stack reads as a deck.
            // The offset stops growing after five cards so long lists do not push the deck below the fold.
            // zIndex follows the index so later cards overlap earlier ones as they stick; it is a stacking order, not a z-scale token.
            <li
              key={row.id}
              className="sticky top-[calc(8px+min(var(--stack-index),5)*12px)] lg:static"
              style={{ "--stack-index": index, zIndex: index + 1 } as CSSProperties}
            >
              <article aria-labelledby={`deck-${row.id}-name`} className="flex flex-col gap-4 rounded-card bg-container p-5 shadow-[0_0_0_1px_var(--color-border-subtle),0_8px_24px_-12px_var(--color-black-a20)]">
                <div className="flex items-start gap-3">
                  <span aria-hidden="true" className="mt-1 size-3 shrink-0 rounded-full bg-brand-solid" />
                  <div id={`deck-${row.id}-name`} className="flex min-w-0 grow flex-col gap-0.5">
                    {editing ? renderInput(row, "name", "deck") : <span className="text-[20px]/6 font-semibold tracking-[-0.01em] [overflow-wrap:anywhere]">{row.name}</span>}
                    {editing ? renderInput(row, "code", "deck") : row.code ? <span className="font-mono text-xs text-tertiary-foreground">{row.code}</span> : null}
                  </div>
                  {editing ? renderDelete(row) : null}
                </div>

                <div className="flex">
                  <span className={`inline-flex h-7 items-center rounded-full px-3 text-[13px]/4 font-semibold tabular-nums ${actionTone}`}>{action.text}</span>
                </div>

                <dl className="grid grid-cols-3 gap-3">
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <dt className="text-xs text-secondary-foreground">{copy.investedShort}</dt>
                    <dd className="text-sm/5 tabular-nums text-secondary-foreground">{editing ? renderInput(row, "investedCents", "deck") : fmt.money(row.investedCents)}</dd>
                  </div>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <dt className="text-xs text-secondary-foreground">{copy.valueNow}</dt>
                    <dd className="text-sm/5 font-semibold tabular-nums text-primary-foreground">{fmt.money(row.currentCents)}</dd>
                  </div>
                  <div className="flex min-w-0 flex-col gap-0.5">
                    <dt className="text-xs text-secondary-foreground">{copy.returnLabel}</dt>
                    <dd className={`text-sm/5 font-semibold tabular-nums ${growthTone(row.growthCents)}`}>{fmt.signedMoney(row.growthCents)}</dd>
                    <dd className={`text-xs tabular-nums ${growthTone(row.growthCents)}`}>{row.growthPercent === null ? "—" : fmt.percent(row.growthPercent, true)}</dd>
                  </div>
                </dl>

                <div className="flex flex-col gap-2">
                  <div className="flex items-baseline justify-between gap-3 text-xs text-secondary-foreground">
                    <span>{copy.weightLabel} <span className="text-sm font-semibold tabular-nums text-primary-foreground">{row.currentWeight === null ? "—" : fmt.percent(row.currentWeight)}</span></span>
                    <span className={`text-xs ${deviation.tone}`}>{deviation.text}</span>
                  </div>
                  <div className="relative h-2.5 rounded-full bg-sunken" role="img" aria-label={`${row.name}: ${fmt.percent(weight)}, ${fmt.targetPercent(row.targetBps)}`}>
                    <div className="absolute inset-y-0 start-0 rounded-full bg-primary-foreground" style={{ width: `${Math.min(100, weight)}%` }} />
                    <div className="absolute -inset-y-1 w-0.75 rounded-full bg-positive-foreground" style={{ insetInlineStart: `calc(${target}% - 1.5px)` }} />
                  </div>
                </div>

                {/* Label sits above the stepper on the narrowest phones so the stepper keeps room at 320px. */}
                <div className="flex flex-col gap-2 min-[400px]:flex-row min-[400px]:items-center min-[400px]:gap-3">
                  <span id={`deck-${row.id}-target-label`} className="text-sm/5 text-secondary-foreground min-[400px]:w-16 min-[400px]:shrink-0">{copy.targetCol}</span>
                  <Stepper
                    key={row.id}
                    defaultValue={formatBpsForInput(row.targetBps)}
                    onValueChange={(value) => {
                      const bps = parseTargetToBps(value);
                      if (bps !== null) onTargetChange(row, bps);
                    }}
                    min={0}
                    max={100}
                    step={1}
                    suffix="%"
                    size="md"
                    className="min-w-0 grow"
                    decrementLabel={fmt.fill(copy.decreaseTarget, { name: row.name })}
                    incrementLabel={fmt.fill(copy.increaseTarget, { name: row.name })}
                    inputMode="decimal"
                    aria-labelledby={`deck-${row.id}-target-label`}
                  />
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
