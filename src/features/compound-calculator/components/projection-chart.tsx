"use client";

import { Button } from "@/components/primitives/button";
import { Card } from "@/components/primitives/card";
import { Skeleton } from "@/components/primitives/skeleton";
import dynamic from "next/dynamic";
import type { ProjectionPoint } from "@/features/compound-calculator/types/compound-interest";
import type { Currency } from "@/lib/currency";

import type { Locale } from "@/lib/locales";
type ProjectionChartProps = {
  points: readonly ProjectionPoint[];
  locale: Locale;
  currency: Currency;
  /** Recalculates the projection after an empty result. Without it the empty state only explains itself. */
  onRetry?: () => void;
  text: {
    none: string;
    reload: string;
    title: string;
    scenario: string;
    disclaimer: string;
    growth: string;
    balance: string;
    invested: string;
    today: string;
    years: string;
    aria: string;
    keys: string;
    year: string;
    total: string;
    tipGrowth: string;
    tipInvested: string;
    tipToday: string;
  };
};

const ProjectionChartCanvas = dynamic(
  () =>
    import("@/features/compound-calculator/components/projection-chart-canvas").then(
      (module) => module.ProjectionChartCanvas,
    ),
  {
    ssr: false,
    loading: () => (
      <Skeleton variant="chart" className="h-[330px]" />
    ),
  },
);

export function ProjectionChart({
  points,
  locale,
  currency,
  onRetry,
  text,
}: ProjectionChartProps) {
  if (points.length === 0) {
    return (
      <div role="status" className="flex min-h-[320px] flex-col items-center justify-center gap-3 text-sm text-secondary-foreground">
        {text.none}
        {onRetry ? (
          <Button variant="inline-link" className="px-2 py-1 text-brand-foreground" onClick={onRetry}>
            {text.reload}
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <div
      className={`border-b border-border-strong results-pad py-6 lg:py-8`}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-primary-foreground">
          {text.title}
        </h2>
        <span className="text-xs text-secondary-foreground">
          {text.scenario}
        </span>
      </div>
      <Card size="chart">
        <ProjectionChartCanvas points={points} locale={locale} currency={currency} text={text} />
      </Card>
      <p className="mx-auto mt-4 max-w-2xl text-xs leading-5 text-secondary-foreground">
        {text.disclaimer}
      </p>
    </div>
  );
}
