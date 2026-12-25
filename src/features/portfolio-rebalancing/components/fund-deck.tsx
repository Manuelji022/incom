"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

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

const figureRowClasses = "flex items-baseline justify-between gap-3";
const figureLabelClasses = "shrink-0 text-sm/5 text-secondary-foreground";
const figureValueClasses = "min-w-0 text-end text-sm/5 tabular-nums";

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
            // The 80px base clears the sticky page header (up to 73px tall); otherwise the stacked edges hide behind it.
            // Short viewports (landscape phones) keep the list static: a stuck card would not fit below the header.
            // The offset stops growing after five cards so long lists do not push the deck below the fold.
            // zIndex follows the index so later cards overlap earlier ones as they stick; it is a stacking order, not a z-scale token.
            <li
              key={row.id}
              className="top-[calc(80px+min(var(--stack-index),5)*12px)] [@media(min-height:600px)]:max-lg:sticky"
              style={{ "--stack-index": index, zIndex: index + 1 } as CSSProperties}
            >
              <article aria-labelledby={`deck-${row.id}-name`} className="flex flex-col gap-4 rounded-card bg-container p-5 shadow-raised">
                <div className="flex items-start gap-3">
                  <div id={`deck-${row.id}-name`} className="flex min-w-0 grow flex-col gap-0.5">
                    {editing ? renderInput(row, "name", "deck") : <span className="text-[20px]/6 font-semibold tracking-[-0.01em] [overflow-wrap:anywhere]">{row.name}</span>}
                    {editing ? renderInput(row, "code", "deck") : row.code ? <span className="font-mono text-xs text-tertiary-foreground">{row.code}</span> : null}
                  </div>
                  {editing ? renderDelete(row) : null}
                </div>

                <div className="flex">
                  <span className={`inline-flex h-7 items-center rounded-full px-3 text-[13px]/4 font-semibold tabular-nums ${actionTone}`}>{action.text}</span>
                </div>

                {/* One figure per row: labels share the left edge and amounts the right edge, whatever their length. */}
                <dl className="flex flex-col gap-2">
                  <div className={figureRowClasses}>
                    <dt className={figureLabelClasses}>{copy.investedShort}</dt>
                    <dd data-figure className={`text-secondary-foreground ${editing ? "w-36 min-w-0" : figureValueClasses}`}>{editing ? renderInput(row, "investedCents", "deck") : fmt.money(row.investedCents)}</dd>
                  </div>
                  <div className={figureRowClasses}>
                    <dt className={figureLabelClasses}>{copy.valueNow}</dt>
                    <dd data-figure className={`font-semibold text-primary-foreground ${figureValueClasses}`}>{fmt.money(row.currentCents)}</dd>
                  </div>
                  <div className={figureRowClasses}>
                    <dt className={figureLabelClasses}>{copy.returnLabel}</dt>
                    <dd data-figure className={`flex flex-wrap items-baseline justify-end gap-x-2 ${figureValueClasses} ${growthTone(row.growthCents)}`}>
                      <span className="text-xs">{row.growthPercent === null ? "—" : fmt.percent(row.growthPercent, true)}</span>
                      <span className="font-semibold">{fmt.signedMoney(row.growthCents)}</span>
                    </dd>
                  </div>
                </dl>

                <div className="flex flex-col gap-2">
                  <div className={figureRowClasses}>
                    <span className={figureLabelClasses}>{copy.weightLabel}</span>
                    <span data-figure className={`flex flex-wrap items-baseline justify-end gap-x-2 ${figureValueClasses}`}>
                      <span className={`text-xs ${deviation.tone}`}>{deviation.text}</span>
                      <span className="font-semibold text-primary-foreground">{row.currentWeight === null ? "—" : fmt.percent(row.currentWeight)}</span>
                    </span>
                  </div>
                  <div className="relative h-2.5 rounded-full bg-sunken" role="img" aria-label={`${row.name}: ${fmt.percent(weight)}, ${fmt.targetPercent(row.targetBps)}`}>
                    <div className="absolute inset-y-0 start-0 rounded-full bg-primary-foreground" style={{ width: `${Math.min(100, weight)}%` }} />
                    <div className="absolute -inset-y-1 w-0.75 rounded-full bg-positive-foreground" style={{ insetInlineStart: `calc(${target}% - 1.5px)` }} />
                  </div>
                </div>

                {/* Label sits above the stepper on the narrowest phones so the stepper keeps room at 320px. */}
                <div className="flex flex-col gap-2 min-[400px]:flex-row min-[400px]:items-center min-[400px]:gap-3">
                  <span id={`deck-${row.id}-target-label`} className="text-sm/5 text-secondary-foreground min-[400px]:w-16 min-[400px]:shrink-0">{copy.targetCol}</span>
                  <TargetStepper key={row.id} row={row} copy={copy} fmt={fmt} onTargetChange={onTargetChange} />
                </div>
              </article>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function TargetStepper({ row, copy, fmt, onTargetChange }: { row: PortfolioRow; copy: PortfolioCopy; fmt: PortfolioFormat; onTargetChange: (row: PortfolioRow, bps: number) => void }) {
  const [invalid, setInvalid] = useState(false);
  const [value, setValue] = useState(() => formatBpsForInput(row.targetBps, fmt.locale));
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (document.activeElement !== inputRef.current && !invalid) setValue(formatBpsForInput(row.targetBps, fmt.locale));
  }, [row.targetBps, fmt.locale, invalid]);
  const errorId = `deck-${row.id}-target-error`;
  return <div className="min-w-0 grow">
    <Stepper
      ref={inputRef}
      value={value}
      onValueChange={(next) => {
        setValue(next);
        const bps = parseTargetToBps(next);
        if (bps !== null) {
          setInvalid(false);
          if (document.activeElement !== inputRef.current) onTargetChange(row, bps);
        }
      }}
      onBlur={(event) => {
        const bps = parseTargetToBps(event.currentTarget.value);
        setInvalid(bps === null);
        if (bps !== null && bps !== row.targetBps) onTargetChange(row, bps);
      }}
      aria-invalid={invalid || undefined}
      aria-describedby={invalid ? errorId : undefined}
      min={0} max={100} step={1} suffix="%" size="md"
      decrementLabel={fmt.fill(copy.decreaseTarget, { name: row.name })}
      incrementLabel={fmt.fill(copy.increaseTarget, { name: row.name })}
      aria-labelledby={`deck-${row.id}-target-label`}
    />
    {invalid ? <p id={errorId} role="alert" className="mt-1 text-sm text-danger-foreground">{copy.targetRequired}</p> : null}
  </div>;
}
