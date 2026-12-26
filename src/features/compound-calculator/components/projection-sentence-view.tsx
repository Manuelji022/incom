"use client";

import { useRef, useState } from "react";

import { EditableSentence, EditableSentenceChoice, EditableSentenceValue } from "@/components/primitives/editable-sentence";
import { OutlookOption, OutlookOptionDetail, OutlookPicker, type Outlook } from "@/components/primitives/outlook-picker";
import { ResultFigure } from "@/components/primitives/result-figure";
import { PendingChanges } from "@/features/compound-calculator/components/pending-changes";
import type { CalculateOutcome } from "@/features/compound-calculator/hooks/use-projection-controller";
import { usePendingChangesPlacement } from "@/features/compound-calculator/hooks/use-pending-changes-placement";
import { GrowthPanel } from "@/features/compound-calculator/components/growth-panel";
import { findOvertake, YearMilestones } from "@/features/compound-calculator/components/year-milestones";
import { getTotalInvested } from "@/features/compound-calculator/lib/projection-point-metrics";
import { projectionBounds, type ProjectionFieldErrors, type ProjectionFieldName, type ProjectionValues } from "@/features/compound-calculator/lib/projection-form";
import { groupDigits, pluralYear } from "@/features/compound-calculator/lib/sentence-template";
import { fill, renderTemplate } from "@/lib/template";
import type { CompoundInterestProjectionResponse, ProjectionScenario } from "@/features/compound-calculator/types/compound-interest";
import { currencies, getCurrencyFormatter, getCurrencySymbol, isCurrency } from "@/lib/currency";
import { getIntlLocale, type Locale } from "@/lib/locales";
import type { getDictionary } from "@/lib/i18n";
import { cn } from "@/lib/utils";

type Dictionary = ReturnType<typeof getDictionary>;
type ProjectionText = Dictionary["projection"];

type ProjectionSentenceViewProps = {
  locale: Locale;
  text: ProjectionText;
  values: ProjectionValues;
  errors: ProjectionFieldErrors;
  onValueChange: (name: ProjectionFieldName, value: string) => void;
  projection: CompoundInterestProjectionResponse;
  /** Calendar year the projection starts from; passed from the server so the server and client render the same labels. */
  startYear: number;
  /** Edited values the projection does not include yet. Above zero, the result is marked as out of date. */
  pendingCount: number;
  submitting: boolean;
  onRecalculate: () => Promise<CalculateOutcome>;
  onDiscard: () => void;
};

const outlookOrder: Outlook[] = ["low", "expected", "high"];
const MILLION = 1_000_000;

/**
 * The Sentence projection page: a hero sentence whose values are the inputs, the result, the assumptions,
 * the outlook picker, the coloured growth panel and the year-by-year milestones.
 * One tree for every width; the layout switches with responsive classes. Desktop gets the Paper 1440 sizes,
 * phones the 390 sizes from the mobile artboards.
 */
export function ProjectionSentenceView({ locale, text, values, errors, onValueChange, projection, startYear, pendingCount, submitting, onRecalculate, onDiscard }: ProjectionSentenceViewProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);
  const assumptionsRef = useRef<HTMLElement>(null);
  const placement = usePendingChangesPlacement(assumptionsRef);
  const stale = pendingCount > 0;

  const recalculate = async () => {
    const outcome = await onRecalculate();
    if (outcome === "success") {
      // The button leaves with the pending state; hand its focus to the new result. Focus inside a stepper card stays there.
      const active = document.activeElement;
      if (!active || active === document.body || active.closest("[data-slot=pending-changes]")) resultRef.current?.focus({ preventScroll: true });
    } else if (outcome === "invalid") {
      // Wait for the errors to render, then take the user to the first one.
      requestAnimationFrame(() => rootRef.current?.querySelector<HTMLElement>("[data-editable-value][data-invalid]")?.focus());
    }
  };
  const discard = () => {
    if (submitting) return;
    onDiscard();
    resultRef.current?.focus({ preventScroll: true });
  };

  const [outlook, setOutlook] = useState<Outlook>("expected");

  const scenario: ProjectionScenario = projection.scenarios.find((item) => item.name === outlook) ?? projection.scenarios[0]!;
  const points = scenario.annual_points;
  const last = points.at(-1)!;
  const finalBalance = Number(last.nominal_balance);
  const invested = getTotalInvested(last);
  const fees = Number(scenario.final_summary.cumulative_fees_paid);
  const realBalance = Number(last.inflation_adjusted_balance);
  const multiple = invested > 0 ? finalBalance / invested : 0;
  const endYear = startYear + last.year;
  const maxBalance = Math.max(...projection.scenarios.flatMap((item) => item.annual_points.map((point) => Number(point.nominal_balance))));
  const moments = new Map<number, string>();
  const million = points.findIndex((point, index) => index > 0 && Number(point.nominal_balance) >= MILLION);
  if (million > 0) moments.set(million, text.table.passes.replace("€", getCurrencySymbol(isCurrency(values.currency) ? values.currency : "EUR")));
  // Set last: when both fall in the same year, the overtake is the one worth saying.
  const overtake = findOvertake(points);
  if (overtake > 0) moments.set(overtake, text.table.overtakes);

  const currency = isCurrency(values.currency) ? values.currency : "EUR";
  const symbol = getCurrencySymbol(currency);
  // Follow the locale's own currency layout: "€1000" in en, "1000 €" in es.
  const symbolFirst = getCurrencyFormatter(locale, currency).formatToParts(1).findIndex((part) => part.type === "currency") === 0;
  const money = (amount: number, fractionDigits = 0) =>
    getCurrencyFormatter(locale, currency, { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }).format(amount);
  const percent = (amount: number) => new Intl.NumberFormat(getIntlLocale(locale), { style: "percent", maximumFractionDigits: 1 }).format(amount);
  const ratePercent = (raw: string) => `${new Intl.NumberFormat(getIntlLocale(locale), { maximumFractionDigits: 4 }).format(Number(raw))}%`;
  const yearWord = (years: number) => pluralYear(locale, text.yearWord, years);
  const outlookName = text.outlook[outlook];
  const outlookRate = (name: ProjectionScenario["name"]) => {
    const found = projection.scenarios.find((item) => item.name === name);
    return found ? ratePercent(found.annual_return_percent) : "";
  };

  const sentenceTone = outlook;
  const fieldLabel = text.fields;
  const messages = text.editing;

  // Stepper limits come from the shared bounds, so the card and the validation never disagree.
  const value = (name: keyof typeof projectionBounds, label: string, extra: { prefix?: string; suffix?: string; variant?: "pill" } = {}) => (
    <EditableSentenceValue
      label={label}
      value={values[name]}
      onValueChange={(next) => onValueChange(name, next)}
      format={(raw) => groupDigits(locale, raw)}
      error={errors[name]}
      {...projectionBounds[name]}
      {...extra}
    />
  );

  const frequencyKey = (["monthly", "quarterly", "annual"] as const).find((key) => key === values["recurring_contribution.frequency"]) ?? "monthly";
  const frequencyOptions = (["monthly", "quarterly", "annual"] as const).map((key) => (
    <option key={key} value={key}>{text.frequency[key]}</option>
  ));

  const hero = renderTemplate(text.sentence, {
    yearWord: yearWord(Number(values.duration_years)),
    currency: (
      <span className="whitespace-nowrap">
        <EditableSentenceChoice
          label={fieldLabel.currency}
          value={currency}
          onValueChange={(value) => onValueChange("currency", value)}
        >
          {currencies.map((code) => (
            <option key={code} value={code}>{getCurrencySymbol(code)} {code}</option>
          ))}
        </EditableSentenceChoice>
      </span>
    ),
    principal: value("initial_principal", fieldLabel.principal),
    contribution: value("recurring_contribution.amount", fieldLabel.contribution, symbolFirst ? { prefix: symbol } : { suffix: `\u00a0${symbol}` }),
    frequency: (
      <EditableSentenceChoice
        label={fieldLabel.frequency}
        value={values["recurring_contribution.frequency"]}
        onValueChange={(value) => onValueChange("recurring_contribution.frequency", value)}
      >
        {frequencyOptions}
      </EditableSentenceChoice>
    ),
    years: value("duration_years", fieldLabel.years),
    rate: value("expected_annual_return_percent", fieldLabel.rate, { suffix: "%" }),
  });

  const assumptions = renderTemplate(text.assumptions, {
    fee: value("annual_fee_percent", fieldLabel.fee, { variant: "pill", suffix: "%" }),
    inflation: value("expected_annual_inflation_percent", fieldLabel.inflation, { variant: "pill", suffix: "%" }),
    spread: value("scenario_range_percentage_points", fieldLabel.spread, { variant: "pill", prefix: "±", suffix: ` ${fieldLabel.spreadUnit}` }),
  });

  const summary = renderTemplate(text.summary, {
    unit: symbol,
    multiple: <span className="font-semibold text-primary-foreground">{money(multiple, 2)}</span>,
    real: <span className="font-semibold text-primary-foreground">{money(realBalance)}</span>,
  });

  const pendingChanges = stale ? (
    <PendingChanges
      placement={placement}
      count={fill(text.pending.count[new Intl.PluralRules(getIntlLocale(locale)).select(pendingCount) === "one" ? "one" : "other"], { count: pendingCount })}
      text={text.pending}
      submitting={submitting}
      onRecalculate={() => void recalculate()}
      onDiscard={discard}
    />
  ) : null;

  return (
    <div ref={rootRef} data-slot="projection-sentence-view" className="flex min-w-0 flex-col px-(--page-gutter) pb-12 sm:pb-30 sm:px-10">
      <section className="flex min-w-0 flex-col gap-4 pt-6 sm:gap-6 sm:pt-12">
        {/* The result line is the page's h1: the figure and its year say what the page answers. Tailwind preflight keeps heading size and weight inherited, so the look matches the former div. */}
        {/* While edits are pending the figure answers an older plan, so it steps back to gray until it is recalculated.
            It only takes focus from code, to announce the new result; the important outline-none beats the unlayered :focus-visible ring. */}
        <h1
          ref={resultRef}
          tabIndex={-1}
          data-stale={stale ? "" : undefined}
          className={cn(
            "order-2 flex min-w-0 flex-wrap items-baseline gap-x-6 gap-y-1 outline-none! transition-colors duration-150 ease-out sm:order-2",
            stale && "text-disabled-foreground",
          )}
        >
          <ResultFigure value={money(finalBalance)} size="compact" className="min-w-0 w-full sm:w-auto sm:flex-1" />{" "}
          <span className="shrink-0 text-title font-semibold tracking-[-0.02em] sm:text-sentence sm:tracking-[-0.035em]">
            {fill(text.byYearShort, { year: endYear })}
            <span className="hidden sm:inline">.</span>
            <span className={cn("sm:hidden", !stale && "text-secondary-foreground")}> · {outlookName}</span>
          </span>
        </h1>
        <EditableSentence
          tone={sentenceTone}
          messages={messages}
          variant="hero"
          className="order-3 sm:order-1"
        >
          {hero}
        </EditableSentence>
      </section>

      <section ref={assumptionsRef} className="mt-8 flex flex-col gap-3 border-t border-border-default pt-4 sm:mt-0 min-[90rem]:flex-row min-[90rem]:items-center min-[90rem]:justify-between min-[90rem]:gap-6">
        <EditableSentence
          tone={sentenceTone}
          messages={messages}
          variant="assumptions"
        >
          {renderTemplate(text.note, {
            timing: (
              <EditableSentenceChoice
                variant="pill"
                label={fieldLabel.timing}
                value={values["recurring_contribution.timing"]}
                onValueChange={(value) => onValueChange("recurring_contribution.timing", value)}
              >
                <option value="beginning">{text.timing.beginning}</option>
                <option value="end">{text.timing.end}</option>
              </EditableSentenceChoice>
            ),
            period: text.frequency[frequencyKey],
            increase: value("recurring_contribution.annual_increase_percent", fieldLabel.increase, { variant: "pill", suffix: "%" }),
          })}{" "}
          {assumptions}
        </EditableSentence>
        {placement === "inline" ? pendingChanges : null}
      </section>

      <div className="flex min-w-0 flex-col gap-6 pt-8 pb-10 sm:flex-row sm:items-center sm:justify-between sm:gap-10">
        <OutlookPicker label={text.outlook.label} value={outlook} onValueChange={setOutlook} className="flex-wrap sm:justify-end">
          {outlookOrder.map((name) => (
            <OutlookOption key={name} value={name}>
              {text.outlook[name]}
              <OutlookOptionDetail>{outlookRate(name)}</OutlookOptionDetail>
            </OutlookOption>
          ))}
        </OutlookPicker>
        <p className="min-w-0 text-body-sm text-secondary-foreground sm:w-110 sm:text-body">{summary}</p>
      </div>

      <GrowthPanel locale={locale} text={text} outlook={outlook} points={points} startYear={startYear} max={maxBalance} money={money} />

      <YearMilestones
        locale={locale}
        text={text}
        outlook={outlook}
        points={points}
        startYear={startYear}
        money={money}
        moments={moments}
        subline={fill(text.table.fees, { fees: money(fees), years: last.year, yearWord: yearWord(last.year), percent: percent(finalBalance > 0 ? fees / finalBalance : 0) })}
      >
        <p className="max-w-155 pt-6 text-caption text-secondary-foreground">{text.illustration}</p>
      </YearMilestones>
      {placement === "floating" ? pendingChanges : null}
    </div>
  );
}
