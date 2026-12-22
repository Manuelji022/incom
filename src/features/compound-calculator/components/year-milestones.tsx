"use client";

import { useId, useState, type ReactNode } from "react";

import type { Outlook } from "@/components/primitives/outlook-picker";
import { getTotalInvested } from "@/features/compound-calculator/lib/projection-point-metrics";
import { fill, pluralYear } from "@/features/compound-calculator/lib/sentence-template";
import type { ProjectionPoint } from "@/features/compound-calculator/types/compound-interest";
import type { getDictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/locales";
import { cn } from "@/lib/utils";

const barClass: Record<Outlook, string> = {
  low: "bg-outlook-low-solid",
  expected: "bg-outlook-expected-solid",
  high: "bg-outlook-high-solid",
};
const MILESTONE_EVERY_YEARS = 5;

type YearMilestonesProps = {
  locale: Locale;
  text: ReturnType<typeof getDictionary>["projection"];
  outlook: Outlook;
  points: readonly ProjectionPoint[];
  /** Calendar year of the first point. */
  startYear: number;
  money: (amount: number) => string;
  /** Rows to highlight, by point index, with the note each one shows. They are listed even between milestones. */
  moments: ReadonlyMap<number, string>;
  /** Phones only: a line under the heading. */
  subline?: string;
  /** Footnotes under the list. */
  children?: ReactNode;
};

/** Index of the first year in which growth is at least what was put in, or -1. */
export function findOvertake(points: readonly ProjectionPoint[]) {
  return points.findIndex((point, index) => {
    const growth = Number(point.cumulative_investment_growth);
    return index > 0 && growth > 0 && growth >= getTotalInvested(point);
  });
}

/** Year by year: every fifth year plus the moments, and all of them on request. */
export function YearMilestones({ locale, text, outlook, points, startYear, money, moments, subline, children }: YearMilestonesProps) {
  const [showAll, setShowAll] = useState(false);
  const headingId = useId();
  const finalBalance = Number(points.at(-1)!.nominal_balance);
  const share = (amount: number) => (finalBalance > 0 ? `${((amount / finalBalance) * 100).toFixed(2)}%` : "0%");
  const rowIndexes = points
    .map((_, index) => index)
    .filter((index) => showAll || index === 0 || index === points.length - 1 || points[index]!.year % MILESTONE_EVERY_YEARS === 0 || moments.has(index));

  return (
      <section aria-labelledby={headingId} className="flex min-w-0 flex-col pt-12 sm:pt-18">
        <h2 id={headingId} className="text-stat font-semibold tracking-[-0.02em] sm:text-heading sm:tracking-[-0.035em]">
          {text.table.heading}
        </h2>
        {subline ? <p className="pt-1 text-caption text-secondary-foreground sm:hidden">{subline}</p> : null}
        {/* Visual column titles only: each row carries its own labels for assistive tech, so the header sits outside the list. */}
        <div aria-hidden="true" className="hidden border-b border-border-default pb-2 text-[12px] text-secondary-foreground sm:mt-6 sm:grid sm:grid-cols-[5rem_minmax(0,1fr)_6.5rem_6.5rem_6.5rem] sm:gap-4 sm:px-4 lg:grid-cols-[6rem_minmax(0,1fr)_9rem_9rem_9rem] lg:gap-6">
          <span>{text.table.year}</span>
          <span>{text.table.split}</span>
          <span className="text-right">{text.table.balance}</span>
          <span className="text-right">{text.table.put}</span>
          <span className="text-right">{text.table.grew}</span>
        </div>
        <ul className="mt-3 flex flex-col sm:mt-0">
          {rowIndexes.map((index, row) => {
            const point = points[index]!;
            const note = moments.get(index);
            const isMoment = note !== undefined;
            const pointInvested = getTotalInvested(point);
            const pointGrew = Number(point.cumulative_investment_growth);
            const label = index === 0 ? text.growth.today : String(startYear + point.year);
            return (
              <li
                key={point.year}
                data-moment={isMoment ? "" : undefined}
                className={cn(
                  "grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-2 border-b border-border-subtle py-4 sm:items-center sm:gap-x-4 sm:px-4 sm:py-[18px] sm:grid-cols-[5rem_minmax(0,1fr)_6.5rem_6.5rem_6.5rem] lg:gap-x-6 lg:grid-cols-[6rem_minmax(0,1fr)_9rem_9rem_9rem]",
                  isMoment && "rounded-[12px] bg-transparent-hover px-3 sm:rounded-[8px] sm:px-4 sm:py-4",
                  // Two moments in a row read as one block, so only its outer corners are round.
                  isMoment && moments.has(rowIndexes[row + 1] ?? -1) && "rounded-b-none sm:rounded-b-none",
                  isMoment && moments.has(rowIndexes[row - 1] ?? -1) && "rounded-t-none sm:rounded-t-none",
                )}
              >
                <span className="text-title font-semibold tabular-nums text-primary-foreground sm:col-start-1 sm:row-start-1 sm:text-label">{label}</span>
                <span className="justify-self-end text-title font-semibold tabular-nums text-primary-foreground sm:col-start-3 sm:row-start-1 sm:text-label"><span className="sr-only">{text.table.balance} </span>{money(Number(point.nominal_balance))}</span>
                <div className="col-span-2 flex min-w-0 flex-col gap-1.5 sm:col-span-1 sm:col-start-2 sm:row-start-1">
                  <div aria-hidden="true" className="flex h-2 overflow-clip rounded-full bg-component">
                    <div className="h-full bg-primary-foreground" style={{ width: share(pointInvested) }} />
                    <div className={cn("h-full", barClass[outlook])} style={{ width: share(pointGrew) }} />
                  </div>
                  {note ? <span className="text-caption font-semibold text-primary-foreground sm:text-[12px]">{note}</span> : null}
                </div>
                <span className="text-caption tabular-nums text-secondary-foreground sm:col-start-4 sm:row-start-1 sm:text-label sm:text-primary-foreground sm:justify-self-end">
                  <span className="sm:sr-only">{text.table.put} </span>{money(pointInvested)}
                </span>
                <span className="justify-self-end text-caption tabular-nums text-secondary-foreground sm:col-start-5 sm:row-start-1 sm:text-label sm:text-primary-foreground">
                  <span className="sm:sr-only">{text.table.grew} </span>{money(pointGrew)}
                </span>
              </li>
            );
          })}
        </ul>
        <div className="flex items-center pt-6">
          <button
            type="button"
            aria-expanded={showAll}
            onClick={() => setShowAll((value) => !value)}
            className="inline-flex h-11 items-center rounded-full bg-component px-5 text-label font-medium text-primary-foreground transition-colors hover:bg-component-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-border-focus"
          >
            {showAll ? text.table.showMilestones : fill(text.table.showAll, { count: points.length - 1, yearWord: pluralYear(locale, text.yearWord, points.length - 1) })}
          </button>
        </div>
        {children}
      </section>
  );
}
