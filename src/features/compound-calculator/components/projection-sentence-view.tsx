"use client";

import { Fragment, useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";

import { EditableSentence, EditableSentenceChoice, EditableSentenceValue } from "@/components/primitives/editable-sentence";
import { GrowthCurve } from "@/components/primitives/growth-curve";
import { OutlookOption, OutlookOptionDetail, OutlookPicker, type Outlook } from "@/components/primitives/outlook-picker";
import { OutlookPanel } from "@/components/primitives/outlook-panel";
import { ResultFigure } from "@/components/primitives/result-figure";
import { PendingChanges } from "@/features/compound-calculator/components/pending-changes";
import type { CalculateOutcome } from "@/features/compound-calculator/hooks/use-projection-controller";
import { usePendingChangesPlacement } from "@/features/compound-calculator/hooks/use-pending-changes-placement";
import { getTotalInvested } from "@/features/compound-calculator/lib/projection-point-metrics";
import { projectionBounds, type ProjectionFieldErrors, type ProjectionFieldName, type ProjectionValues } from "@/features/compound-calculator/lib/projection-form";
import type { CompoundInterestProjectionResponse, ProjectionPoint, ProjectionScenario } from "@/features/compound-calculator/types/compound-interest";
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
const barClass: Record<Outlook, string> = {
  low: "bg-outlook-low-solid",
  expected: "bg-outlook-expected-solid",
  high: "bg-outlook-high-solid",
};
const MILESTONE_EVERY_YEARS = 5;
const MILLION = 1_000_000;

/** Split "Start with {principal}, …" into text and React nodes, so each placeholder can be a control. */
function renderTemplate(template: string, parts: Record<string, ReactNode>): ReactNode[] {
  return template.split(/(\{[A-Za-z]+\})/).map((piece, index) => {
    const match = /^\{([A-Za-z]+)\}$/.exec(piece);
    if (!match) return <Fragment key={index}>{piece}</Fragment>;
    return <Fragment key={index}>{parts[match[1]!]}</Fragment>;
  });
}

const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{([A-Za-z]+)\}/g, (_, key: string) => String(values[key] ?? ""));

/** Digits grouped for the locale, without the currency symbol; the symbol is the sentence's prefix. */
function groupDigits(locale: Locale, raw: string) {
  const numeric = Number(raw.replace(",", "."));
  if (raw.trim() === "" || !Number.isFinite(numeric)) return raw;
  return new Intl.NumberFormat(getIntlLocale(locale), { maximumFractionDigits: 2 }).format(numeric);
}

function computeMilestones(points: readonly ProjectionPoint[]) {
  let overtake = -1;
  let million = -1;
  points.forEach((point, index) => {
    if (index === 0) return;
    const growth = Number(point.cumulative_investment_growth);
    if (overtake < 0 && growth > 0 && growth >= getTotalInvested(point)) overtake = index;
    if (million < 0 && Number(point.nominal_balance) >= MILLION) million = index;
  });
  const indexes = points
    .map((point, index) => index)
    .filter((index) => index === 0 || index === points.length - 1 || points[index]!.year % MILESTONE_EVERY_YEARS === 0 || index === overtake || index === million);
  return { indexes, overtake, million };
}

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
    onDiscard();
    resultRef.current?.focus({ preventScroll: true });
  };

  const onShortcut = useEffectEvent((event: KeyboardEvent) => {
    if (event.key !== "Enter" || !(event.metaKey || event.ctrlKey) || event.repeat) return;
    // The view stays mounted, hidden, while the target planner is open.
    if (!stale || rootRef.current?.closest("[hidden]")) return;
    event.preventDefault();
    void recalculate();
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => onShortcut(event);
    document.addEventListener("keydown", listener);
    return () => document.removeEventListener("keydown", listener);
  }, []);

  const [outlook, setOutlook] = useState<Outlook>("expected");
  const [showAll, setShowAll] = useState(false);

  const scenario: ProjectionScenario = projection.scenarios.find((item) => item.name === outlook) ?? projection.scenarios[0]!;
  const points = scenario.annual_points;
  const last = points.at(-1)!;
  const finalBalance = Number(last.nominal_balance);
  const invested = getTotalInvested(last);
  const grew = Number(last.cumulative_investment_growth);
  const realBalance = Number(last.inflation_adjusted_balance);
  const multiple = invested > 0 ? finalBalance / invested : 0;
  const endYear = startYear + last.year;
  const maxBalance = Math.max(...projection.scenarios.flatMap((item) => item.annual_points.map((point) => Number(point.nominal_balance))));
  const { indexes, overtake, million } = computeMilestones(points);
  const rowIndexes = showAll ? points.map((_, index) => index) : indexes;

  const currency = isCurrency(values.currency) ? values.currency : "EUR";
  const symbol = getCurrencySymbol(currency);
  // Follow the locale's own currency layout: "€1000" in en, "1000 €" in es.
  const symbolFirst = getCurrencyFormatter(locale, currency).formatToParts(1).findIndex((part) => part.type === "currency") === 0;
  const money = (amount: number, fractionDigits = 0) =>
    getCurrencyFormatter(locale, currency, { minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }).format(amount);
  const percent = (amount: number) => new Intl.NumberFormat(getIntlLocale(locale), { style: "percent", maximumFractionDigits: 0 }).format(amount);
  const ratePercent = (raw: string) => `${Number(raw)}%`;
  // "1 year" and "2 years" (and "1 año", "2 años"): the unit follows the number in the locale's plural rules.
  const yearWord = (years: number) => text.yearWord[new Intl.PluralRules(getIntlLocale(locale)).select(years) === "one" ? "one" : "other"];
  const share = (amount: number) => (finalBalance > 0 ? `${((amount / finalBalance) * 100).toFixed(2)}%` : "0%");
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
        <p className="order-1 text-label text-secondary-foreground sm:hidden">{text.growsTo}</p>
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
          <span className="hidden sm:inline"> {text.growsTo}</span>
        </EditableSentence>
      </section>

      <section ref={assumptionsRef} className="mt-8 flex flex-col gap-3 border-t border-border-default pt-4 sm:mt-0 min-[90rem]:flex-row min-[90rem]:items-center min-[90rem]:justify-between min-[90rem]:gap-6">
        <EditableSentence
          tone={sentenceTone}
          messages={messages}
          variant="assumptions"
        >
          {assumptions}
        </EditableSentence>
        {placement === "inline" ? pendingChanges : null}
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

      <section className="flex min-w-0 flex-col gap-10">
        <OutlookPanel tone={outlook} variant="panel" className="flex flex-col">
          <div className="flex flex-col gap-3">
            <p className="text-label font-medium">{fill(text.growth.period, { years: last.year, endYear, yearWord: yearWord(last.year) })}</p>
            <div className="flex gap-2 sm:gap-3">
              <GrowthCard label={text.growth.put} value={money(invested)} detail={fill(text.growth.share, { percent: percent(finalBalance > 0 ? invested / finalBalance : 0) })} swatchClass="bg-current/45" />
              <GrowthCard label={text.growth.grew} value={money(grew)} detail={fill(text.growth.gain, { percent: percent(invested > 0 ? grew / invested : 0) })} swatchClass="bg-current/20" />
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:gap-3">
            <div className="relative h-40 shrink-0 sm:h-75">
              <GrowthCurve key={outlook} data={points.map((point) => Number(point.nominal_balance))} max={maxBalance} className="absolute inset-0 size-full" />
            </div>
            <div className="flex justify-between text-caption">
              <span>{text.growth.today}</span>
              {[5, 10, 15, 20].filter((year) => year < last.year).map((year) => (
                <span key={year} className="hidden sm:inline">{fill(text.growth.year, { year: startYear + year })}</span>
              ))}
              <span>{endYear}</span>
            </div>
          </div>
        </OutlookPanel>
      </section>

      <section aria-labelledby="projection-milestones-heading" className="flex min-w-0 flex-col pt-12 sm:pt-18">
        <h2 id="projection-milestones-heading" className="text-stat font-semibold tracking-[-0.02em] sm:text-heading sm:tracking-[-0.035em]">
          {text.table.heading}
        </h2>
        <p className="pt-1 text-caption text-secondary-foreground sm:hidden">
          {fill(text.table.fees, { fees: money(Number(scenario.final_summary.cumulative_fees_paid), 0), years: last.year, yearWord: yearWord(last.year), percent: percent(finalBalance > 0 ? Number(scenario.final_summary.cumulative_fees_paid) / finalBalance : 0) })}
        </p>
        {/* Visual column titles only: each row carries its own labels for assistive tech, so the header sits outside the list. */}
        <div aria-hidden="true" className="hidden border-b border-border-default pb-2 text-[12px] text-secondary-foreground sm:mt-6 sm:grid sm:grid-cols-[5rem_minmax(0,1fr)_6.5rem_6.5rem_6.5rem] sm:gap-4 sm:px-4 lg:grid-cols-[6rem_minmax(0,1fr)_9rem_9rem_9rem] lg:gap-6">
          <span>{text.table.year}</span>
          <span>{text.table.split}</span>
          <span className="text-right">{text.table.balance}</span>
          <span className="text-right">{text.table.put}</span>
          <span className="text-right">{text.table.grew}</span>
        </div>
        <ul className="mt-3 flex flex-col sm:mt-0">
          {rowIndexes.map((index) => {
            const point = points[index]!;
            const isMoment = index === overtake || index === million;
            const note = index === overtake ? text.table.overtakes : index === million ? text.table.passes : null;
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
            {showAll ? text.table.showMilestones : fill(text.table.showAll, { count: points.length - 1, yearWord: yearWord(points.length - 1) })}
          </button>
        </div>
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
      </section>
      {placement === "floating" ? pendingChanges : null}
    </div>
  );
}

function GrowthCard({ label, value, detail, swatchClass }: { label: string; value: string; detail: string; swatchClass: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-[18px] border border-current/20 px-3.5 py-3 sm:rounded-[20px] sm:px-5 sm:py-3.5">
      <span className="flex items-center gap-2 text-caption sm:text-label font-medium">
        <span aria-hidden="true" className={cn("size-3 shrink-0 rounded-[3px]", swatchClass)} />
        {label}
      </span>
      <span className="text-[22px] leading-7 font-semibold tracking-[-0.02em] tabular-nums sm:text-[28px] sm:leading-9 sm:tracking-[-0.01em]">{value}</span>
      <span className="text-caption tabular-nums opacity-90">{detail}</span>
    </div>
  );
}
