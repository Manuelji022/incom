"use client";

import { useState } from "react";

import { EditableSentence, EditableSentenceChoice, EditableSentenceValue } from "@/components/primitives/editable-sentence";
import { OutlookOption, OutlookOptionDetail, OutlookPicker, type Outlook } from "@/components/primitives/outlook-picker";
import { ResultFigure } from "@/components/primitives/result-figure";
import { GrowthPanel } from "@/features/compound-calculator/components/growth-panel";
import { findOvertake, YearMilestones } from "@/features/compound-calculator/components/year-milestones";
import { getTotalInvested } from "@/features/compound-calculator/lib/projection-point-metrics";
import { projectionBounds, type ProjectionFieldErrors, type ProjectionFieldName, type ProjectionValues } from "@/features/compound-calculator/lib/projection-form";
import { fill, groupDigits, pluralYear, renderTemplate } from "@/features/compound-calculator/lib/sentence-template";
import type { CompoundInterestProjectionResponse, ProjectionScenario } from "@/features/compound-calculator/types/compound-interest";
import { currencies, getCurrencyFormatter, getCurrencySymbol, isCurrency } from "@/lib/currency";
import { getIntlLocale, type Locale } from "@/lib/locales";
import type { getDictionary } from "@/lib/i18n";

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
};

const outlookOrder: Outlook[] = ["low", "expected", "high"];
const MILLION = 1_000_000;

/**
 * The Sentence projection page: a hero sentence whose values are the inputs, the result, the assumptions,
 * the outlook picker, the coloured growth panel and the year-by-year milestones.
 * One tree for every width; the layout switches with responsive classes. Desktop gets the Paper 1440 sizes,
 * phones the 390 sizes from the mobile artboards.
 */
export function ProjectionSentenceView({ locale, text, values, errors, onValueChange, projection, startYear }: ProjectionSentenceViewProps) {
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
  if (million > 0) moments.set(million, text.table.passes);
  // Set last: when both fall in the same year, the overtake is the one worth saying.
  const overtake = findOvertake(points);
  if (overtake > 0) moments.set(overtake, text.table.overtakes);

  const currency = isCurrency(values.currency) ? values.currency : "EUR";
  const symbol = getCurrencySymbol(currency);
  // Follow the locale's own currency layout: "€1000" in en, "1000 €" in es.
  const symbolFirst = getCurrencyFormatter(locale, currency).formatToParts(1).findIndex((part) => part.type === "currency") === 0;
  const money = (amount: number, fractionDigits = 0) =>
    getCurrencyFormatter(locale, currency, { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }).format(amount);
  const percent = (amount: number) => new Intl.NumberFormat(getIntlLocale(locale), { style: "percent", maximumFractionDigits: 0 }).format(amount);
  const ratePercent = (raw: string) => `${Number(raw)}%`;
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
  const bounds = (name: Exclude<ProjectionFieldName, "currency" | "recurring_contribution.frequency" | "recurring_contribution.timing">) => ({
    min: projectionBounds[name].min,
    max: projectionBounds[name].max,
    step: projectionBounds[name].step,
  });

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
    principal: (
      <EditableSentenceValue
        label={fieldLabel.principal}
        value={values.initial_principal}
        onValueChange={(value) => onValueChange("initial_principal", value)}
        format={(raw) => groupDigits(locale, raw)}
        {...bounds("initial_principal")}
        error={errors.initial_principal}
      />
    ),
    contribution: (
      <EditableSentenceValue
        label={fieldLabel.contribution}
        value={values["recurring_contribution.amount"]}
        onValueChange={(value) => onValueChange("recurring_contribution.amount", value)}
        prefix={symbolFirst ? symbol : ""}
        suffix={symbolFirst ? "" : `\u00a0${symbol}`}
        format={(raw) => groupDigits(locale, raw)}
        {...bounds("recurring_contribution.amount")}
        error={errors["recurring_contribution.amount"]}
      />
    ),
    frequency: (
      <EditableSentenceChoice
        label={fieldLabel.frequency}
        value={values["recurring_contribution.frequency"]}
        onValueChange={(value) => onValueChange("recurring_contribution.frequency", value)}
      >
        {frequencyOptions}
      </EditableSentenceChoice>
    ),
    years: (
      <EditableSentenceValue
        label={fieldLabel.years}
        value={values.duration_years}
        onValueChange={(value) => onValueChange("duration_years", value)}
        {...bounds("duration_years")}
        error={errors.duration_years}
      />
    ),
    rate: (
      <EditableSentenceValue
        label={fieldLabel.rate}
        value={values.expected_annual_return_percent}
        onValueChange={(value) => onValueChange("expected_annual_return_percent", value)}
        suffix="%"
        format={(raw) => groupDigits(locale, raw)}
        {...bounds("expected_annual_return_percent")}
        error={errors.expected_annual_return_percent}
      />
    ),
  });

  const assumptions = renderTemplate(text.assumptions, {
    fee: (
      <EditableSentenceValue
        variant="pill"
        label={fieldLabel.fee}
        value={values.annual_fee_percent}
        onValueChange={(value) => onValueChange("annual_fee_percent", value)}
        suffix="%"
        format={(raw) => groupDigits(locale, raw)}
        {...bounds("annual_fee_percent")}
        error={errors.annual_fee_percent}
      />
    ),
    inflation: (
      <EditableSentenceValue
        variant="pill"
        label={fieldLabel.inflation}
        value={values.expected_annual_inflation_percent}
        onValueChange={(value) => onValueChange("expected_annual_inflation_percent", value)}
        suffix="%"
        format={(raw) => groupDigits(locale, raw)}
        {...bounds("expected_annual_inflation_percent")}
        error={errors.expected_annual_inflation_percent}
      />
    ),
    spread: (
      <EditableSentenceValue
        variant="pill"
        label={fieldLabel.spread}
        value={values.scenario_range_percentage_points}
        onValueChange={(value) => onValueChange("scenario_range_percentage_points", value)}
        prefix="±"
        suffix={` ${fieldLabel.spreadUnit}`}
        format={(raw) => groupDigits(locale, raw)}
        {...bounds("scenario_range_percentage_points")}
        error={errors.scenario_range_percentage_points}
      />
    ),
  });

  const summary = renderTemplate(text.summary, {
    unit: symbol,
    multiple: <span className="font-semibold text-primary-foreground">{money(multiple, 2)}</span>,
    real: <span className="font-semibold text-primary-foreground">{money(realBalance)}</span>,
  });

  return (
    <div data-slot="projection-sentence-view" className="flex min-w-0 flex-col px-(--page-gutter) pb-12 sm:pb-30 sm:px-10">
      <section className="flex min-w-0 flex-col gap-4 pt-6 sm:gap-6 sm:pt-12">
        <p className="order-1 text-label text-secondary-foreground sm:hidden">{text.growsTo}</p>
        {/* The result line is the page's h1: the figure and its year say what the page answers. Tailwind preflight keeps heading size and weight inherited, so the look matches the former div. */}
        <h1 className="order-2 flex min-w-0 flex-wrap items-baseline gap-x-6 gap-y-1 sm:order-2">
          <ResultFigure value={money(finalBalance)} size="compact" className="min-w-0 w-full sm:w-auto sm:flex-1" />{" "}
          <span className="shrink-0 text-title font-semibold tracking-[-0.02em] sm:text-sentence sm:tracking-[-0.035em]">
            {fill(text.byYearShort, { year: endYear })}
            <span className="hidden sm:inline">.</span>
            <span className="text-secondary-foreground sm:hidden"> · {outlookName}</span>
          </span>
        </h1>
        <EditableSentence
          tone={sentenceTone}
          messages={messages}
          variant="hero"
          className="order-3 sm:order-1"
        >
          {hero}
          <span className="hidden sm:inline"> {text.growsTo}</span>
        </EditableSentence>
      </section>

      <section className="mt-8 flex flex-col gap-3 border-t border-border-default pt-4 sm:mt-0">
        <EditableSentence
          tone={sentenceTone}
          messages={messages}
          variant="assumptions"
        >
          {assumptions}
        </EditableSentence>
      </section>

      <div className="flex min-w-0 flex-col gap-6 pt-8 pb-10 sm:flex-row sm:items-center sm:justify-between sm:gap-10">
        <OutlookPicker label={text.outlook.label} value={outlook} onValueChange={setOutlook} variant="sentence" className="flex-wrap sm:justify-end">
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
        <div className="flex max-w-155 flex-col gap-2 pt-6 text-caption text-secondary-foreground">
          <p>{text.illustration}</p>
          <EditableSentence tone={sentenceTone} messages={messages} variant="note">
            {renderTemplate(text.note, {
              timing: (
                <EditableSentenceChoice
                  label={fieldLabel.timing}
                  value={values["recurring_contribution.timing"]}
                  onValueChange={(value) => onValueChange("recurring_contribution.timing", value)}
                >
                  <option value="beginning">{text.timing.beginning}</option>
                  <option value="end">{text.timing.end}</option>
                </EditableSentenceChoice>
              ),
              period: text.frequency[frequencyKey],
              increase: (
                <EditableSentenceValue
                  label={fieldLabel.increase}
                  value={values["recurring_contribution.annual_increase_percent"]}
                  onValueChange={(value) => onValueChange("recurring_contribution.annual_increase_percent", value)}
                  suffix="%"
                  format={(raw) => groupDigits(locale, raw)}
                  // Caption line: on fine pointers the 19px pitch (Paper) only allows an 18px hit area. On touch the note's 24px
                  // line pitch lets the hit area reach the 24px minimum (WCAG 2.5.8) without touching the lines above or below.
                  className="before:-inset-x-3 before:-inset-y-[2.5px] pointer-coarse:before:-inset-y-[5.5px]"
                  {...bounds("recurring_contribution.annual_increase_percent")}
                  error={errors["recurring_contribution.annual_increase_percent"]}
                />
              ),
            })}
          </EditableSentence>
        </div>
      </YearMilestones>
    </div>
  );
}
