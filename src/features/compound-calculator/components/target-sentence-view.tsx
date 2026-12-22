"use client";

import { useState } from "react";

import { EditableSentence, EditableSentenceChoice, EditableSentenceValue } from "@/components/primitives/editable-sentence";
import { OutlookOption, OutlookOptionDetail, OutlookPicker, type Outlook } from "@/components/primitives/outlook-picker";
import { ResultFigure } from "@/components/primitives/result-figure";
import { GrowthPanel } from "@/features/compound-calculator/components/growth-panel";
import { findOvertake, YearMilestones } from "@/features/compound-calculator/components/year-milestones";
import { getTotalInvested } from "@/features/compound-calculator/lib/projection-point-metrics";
import { fill, groupDigits, pluralYear, renderTemplate } from "@/features/compound-calculator/lib/sentence-template";
import { targetBounds, type TargetFieldErrors, type TargetFieldName, type TargetFormValues } from "@/features/compound-calculator/lib/target-form";
import type { getTargetText } from "@/features/compound-calculator/lib/target-i18n";
import type { TargetResponse } from "@/features/compound-calculator/types/compound-interest-target";
import { currencies, getCurrencyFormatter, getCurrencySymbol, isCurrency } from "@/lib/currency";
import type { getDictionary } from "@/lib/i18n";
import { getIntlLocale, type Locale } from "@/lib/locales";
import { cn } from "@/lib/utils";

type TargetSentenceViewProps = {
  locale: Locale;
  /** The projection page's copy; both calculators name the same things the same way. */
  text: ReturnType<typeof getDictionary>["projection"];
  targetText: ReturnType<typeof getTargetText>;
  values: TargetFormValues;
  errors: TargetFieldErrors;
  onValueChange: (name: TargetFieldName, value: string) => void;
  result: TargetResponse;
  /** The values were edited after `result` was calculated. */
  stale: boolean;
  startYear: number;
};

const frequencies = ["monthly", "quarterly", "annual"] as const;
/** Share of the chart left free above the goal line, for its label. */
const GOAL_HEADROOM = 0.16;

/**
 * The target page: a hero sentence whose values are the inputs, the contribution it takes, the assumptions,
 * the outlook picker, the growth panel up to the goal, and the year-by-year milestones.
 */
export function TargetSentenceView({ locale, text, targetText: t, values, errors, onValueChange, result, stale, startYear }: TargetSentenceViewProps) {
  const [outlook, setOutlook] = useState<Outlook>("expected");

  const scenario = result.scenarios.find((item) => item.name === outlook) ?? result.scenarios[0]!;
  const points = scenario.annual_points;
  const last = points.at(-1)!;
  const inputs = result.resolved_inputs;
  const finalBalance = Number(last.nominal_balance);
  const invested = getTotalInvested(last);
  const fees = Number(scenario.final_summary.cumulative_fees_paid);
  const contribution = Number(scenario.required_contribution_amount);
  const goal = Number(inputs.nominal_target_amount);
  const goalYear = startYear + last.year;

  const currency = isCurrency(values.currency) ? values.currency : "EUR";
  const unit = t.currencyUnit[currency];
  const money = (amount: number, fractionDigits = 0) =>
    // Always grouped: Spanish drops the separator from four-digit amounts, and "1914 €" reads as a year.
    getCurrencyFormatter(locale, currency, { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits, useGrouping: "always" }).format(amount);
  // Whole units, unless rounding would noticeably change a small contribution.
  const perPeriod = (raw: string) => money(Number(raw), Number(raw) > 0 && Number(raw) < 100 ? 2 : 0);
  const percent = (amount: number) => new Intl.NumberFormat(getIntlLocale(locale), { style: "percent", maximumFractionDigits: 1 }).format(amount);
  // Follow the locale's own currency layout: "€1000" in en, "1000 €" in es.
  const symbol = getCurrencySymbol(currency);
  const symbolFirst = getCurrencyFormatter(locale, currency).formatToParts(1).findIndex((part) => part.type === "currency") === 0;
  const amountAffixes = symbolFirst ? { prefix: symbol } : { suffix: `\u00a0${symbol}` };
  const format = (raw: string) => groupDigits(locale, raw);

  const frequency = frequencies.find((key) => key === values["contribution_plan.frequency"]) ?? "monthly";
  // The picker labels calculated amounts, so it uses the frequency they were calculated for.
  const resultFrequency = inputs.contribution_plan.frequency;
  // The year named in the assumptions follows the sentence being edited, not the last result.
  const typedYears = Number(values.duration_years);
  const typedYear = Number.isInteger(typedYears) && typedYears >= 1 && typedYears <= 100 ? startYear + typedYears : goalYear;

  const value = (name: keyof typeof targetBounds, label: string, extra: { prefix?: string; suffix?: string; variant?: "pill"; className?: string } = {}) => (
    <EditableSentenceValue
      label={label}
      value={values[name]}
      onValueChange={(next) => onValueChange(name, next)}
      format={format}
      error={errors[name]}
      {...targetBounds[name]}
      {...extra}
    />
  );

  const moments = new Map<number, string>();
  const overtake = findOvertake(points);
  if (overtake > 0) moments.set(overtake, text.table.overtakes);
  const reached = points.findIndex((point, index) => index > 0 && Number(point.nominal_balance) >= goal);
  // Set last: when growth also overtakes that year, reaching the goal is the one worth saying.
  if (reached > 0) moments.set(reached, t.reached);

  const max = Math.max(goal, ...result.scenarios.flatMap((item) => item.annual_points.map((point) => Number(point.nominal_balance)))) / (1 - GOAL_HEADROOM);

  const strong = (content: string) => <span className="font-semibold text-primary-foreground">{content}</span>;
  const summary = contribution === 0 ? t.zero : renderTemplate(inputs.target_basis === "real" ? t.summaryReal : t.summaryNominal, {
    amount: strong(money(inputs.target_basis === "real" ? goal : Number(last.inflation_adjusted_balance))),
    year: goalYear,
    share: strong(money(finalBalance > 0 ? invested / finalBalance : 0, 2)),
    unit: unit.one,
  });

  return (
    <div data-slot="target-sentence-view" className="flex min-w-0 flex-col px-(--page-gutter) pb-12 sm:px-10 sm:pb-30">
      <section className="flex min-w-0 flex-col gap-4 pt-6 sm:gap-6 sm:pt-12">
        {/* Phones lead with the answer; wider screens read it as the end of the sentence. */}
        <EditableSentence tone={outlook} messages={text.editing} variant="hero" className="order-last sm:order-none">
          {renderTemplate(t.sentence, {
            target: value("target_amount", t.target, amountAffixes),
            years: value("duration_years", text.fields.years),
            yearWord: pluralYear(locale, text.yearWord, Number(values.duration_years)),
            // Paper breaks here at 1440; narrower windows wrap where they need to.
            break: <br className="hidden min-[90rem]:inline" />,
            principal: value("initial_principal", text.fields.principal, amountAffixes),
            rate: value("expected_annual_return_percent", text.fields.rate, { suffix: "%" }),
          })}
          <span className="hidden sm:inline">, {t.needs}</span>
          <span className="sm:hidden">.</span>
        </EditableSentence>
        <div className="flex min-w-0 flex-col gap-1">
          <p aria-hidden="true" className="text-label text-secondary-foreground sm:hidden">{t.needsShort}</p>
          <div className="@container flex min-w-0 flex-wrap items-baseline gap-x-3 gap-y-1 sm:gap-x-6">
            <h1 aria-busy={stale} className={cn("min-w-0 font-semibold tracking-[-0.055em] transition-colors duration-150 ease-out", stale && "text-secondary-foreground")}>
              <span className="sr-only">{t.needsShort} </span>
              <ResultFigure value={perPeriod(scenario.required_contribution_amount)} size="compact" fit="inline" />
              <span className="sr-only"> {t.per[resultFrequency]}</span>
            </h1>
            <EditableSentence tone={outlook} messages={text.editing} variant="hero">
              {renderTemplate(t.every, {
                frequency: (
                  <EditableSentenceChoice label={text.fields.frequency} value={frequency} onValueChange={(next) => onValueChange("contribution_plan.frequency", next)}>
                    {frequencies.map((key) => <option key={key} value={key}>{text.frequency[key]}</option>)}
                  </EditableSentenceChoice>
                ),
              })}
            </EditableSentence>
          </div>
        </div>
      </section>

      <section className="mt-8 border-t border-border-default pt-4">
        <EditableSentence tone={outlook} messages={text.editing} variant="assumptions">
          {renderTemplate(t.assumptionsSentence, {
            fee: value("annual_fee_percent", text.fields.fee, { variant: "pill", suffix: "%" }),
            inflation: value("expected_annual_inflation_percent", text.fields.inflation, { variant: "pill", suffix: "%" }),
            spread: value("scenario_range_percentage_points", text.fields.spread, { variant: "pill", prefix: "±", suffix: ` ${text.fields.spreadUnit}` }),
            basis: (
              <EditableSentenceChoice variant="pill" label={t.basis} value={values.target_basis} onValueChange={(next) => onValueChange("target_basis", next)}>
                <option value="nominal">{fill(t.basisNominal, { units: unit.other, year: typedYear })}</option>
                <option value="real">{fill(t.basisReal, { units: unit.other })}</option>
              </EditableSentenceChoice>
            ),
          })}
        </EditableSentence>
      </section>

      <div className="flex min-w-0 flex-col gap-6 pt-8 pb-10 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
        <OutlookPicker label={text.outlook.label} value={outlook} onValueChange={setOutlook} variant="sentence" className="min-w-0">
          {result.scenarios.map((item) => (
            <OutlookOption key={item.name} value={item.name}>
              <span>{text.outlook[item.name]} <span className="sr-only sm:not-sr-only">{Number(item.annual_return_percent)}%</span></span>{" "}
              <OutlookOptionDetail>{perPeriod(item.required_contribution_amount)}<span className="sr-only sm:not-sr-only">/{text.frequency[resultFrequency]}</span></OutlookOptionDetail>
            </OutlookOption>
          ))}
        </OutlookPicker>
        <p className="min-w-0 text-body-sm text-secondary-foreground sm:text-body lg:w-110 lg:shrink-0">{summary}</p>
      </div>

      <GrowthPanel
        locale={locale}
        text={text}
        outlook={outlook}
        points={points}
        startYear={startYear}
        max={max}
        money={money}
        goal={{ label: fill(t.goalLine, { amount: money(goal) }), value: goal }}
      />

      <YearMilestones locale={locale} text={text} outlook={outlook} points={points} startYear={startYear} money={money} moments={moments}>
        <div className="flex max-w-155 flex-col gap-2 pt-6 text-caption text-secondary-foreground">
          <p>
            {fill(text.table.fees, { fees: money(fees), years: last.year, yearWord: pluralYear(locale, text.yearWord, last.year), percent: percent(finalBalance > 0 ? fees / finalBalance : 0) })}{" "}
            {text.illustration}
          </p>
          <EditableSentence tone={outlook} messages={text.editing} variant="note">
            {renderTemplate(text.note, {
              timing: (
                <EditableSentenceChoice label={text.fields.timing} value={values["contribution_plan.timing"]} onValueChange={(next) => onValueChange("contribution_plan.timing", next)}>
                  <option value="beginning">{text.timing.beginning}</option>
                  <option value="end">{text.timing.end}</option>
                </EditableSentenceChoice>
              ),
              period: text.frequency[frequency],
              // Same hit area as the projection page's note: 44px on touch without reaching the lines around it.
              increase: value("contribution_plan.annual_increase_percent", text.fields.increase, { suffix: "%", className: "before:-inset-x-3 before:-inset-y-[2.5px] pointer-coarse:before:-inset-y-[15.5px]" }),
            })}{" "}
            {renderTemplate(t.currencyNote, {
              currency: (
                <EditableSentenceChoice label={text.fields.currency} value={currency} onValueChange={(next) => onValueChange("currency", next)}>
                  {currencies.map((code) => <option key={code} value={code}>{getCurrencySymbol(code)} {code}</option>)}
                </EditableSentenceChoice>
              ),
            })}
          </EditableSentence>
        </div>
      </YearMilestones>
    </div>
  );
}
