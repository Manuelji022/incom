import { GrowthCurve } from "@/components/primitives/growth-curve";
import { OutlookPanel } from "@/components/primitives/outlook-panel";
import type { Outlook } from "@/components/primitives/outlook-picker";
import { getTotalInvested } from "@/features/compound-calculator/lib/projection-point-metrics";
import { pluralYear } from "@/features/compound-calculator/lib/sentence-template";
import { fill } from "@/lib/template";
import type { ProjectionPoint } from "@/features/compound-calculator/types/compound-interest";
import type { getDictionary } from "@/lib/i18n";
import { getIntlLocale, type Locale } from "@/lib/locales";
import { cn } from "@/lib/utils";

type GrowthPanelProps = {
  locale: Locale;
  text: ReturnType<typeof getDictionary>["projection"];
  outlook: Outlook;
  points: readonly ProjectionPoint[];
  /** Calendar year of the first point. */
  startYear: number;
  /** Top of the scale, shared by the three outlooks so their curves compare honestly. */
  max: number;
  money: (amount: number) => string;
  /** A balance to reach. Draws it as a dashed line and splits the area into what was put in and what it grew. */
  goal?: { label: string; value: number };
};

/** The coloured panel for one outlook: totals on top, the balance curve and its years below. */
export function GrowthPanel({ locale, text, outlook, points, startYear, max, money, goal }: GrowthPanelProps) {
  const last = points.at(-1)!;
  const balance = Number(last.nominal_balance);
  const invested = getTotalInvested(last);
  const grew = Number(last.cumulative_investment_growth);
  const endYear = startYear + last.year;
  const percent = (amount: number) => new Intl.NumberFormat(getIntlLocale(locale), { style: "percent", maximumFractionDigits: 0 }).format(amount);
  // The template carries the plus sign; a loss brings its own minus.
  const gain = fill(grew < 0 ? text.growth.gain.replace("+", "") : text.growth.gain, { percent: percent(invested > 0 ? grew / invested : 0) });
  const fromTop = (amount: number) => `${(1 - amount / max) * 100}%`;

  return (
    <OutlookPanel tone={outlook} className="flex flex-col">
      <div className="flex flex-col gap-3">
        <p className="text-label font-medium">{fill(text.growth.period, { years: last.year, endYear, yearWord: pluralYear(locale, text.yearWord, last.year) })}</p>
        <div className="flex gap-2 sm:gap-3">
          <GrowthCard label={text.growth.put} value={money(invested)} detail={fill(text.growth.share, { percent: percent(balance > 0 ? invested / balance : 0) })} swatchClass={goal ? "bg-(--black-a50)" : "bg-current/45"} />
          <GrowthCard label={text.growth.grew} value={money(grew)} detail={gain} swatchClass={goal ? "bg-(--black-a20)" : "bg-current/20"} />
        </div>
      </div>
      <div className="flex flex-col gap-2 sm:gap-3">
        <div className="relative h-40 shrink-0 sm:h-75">
          <GrowthCurve key={outlook} data={points.map((point) => Number(point.nominal_balance))} base={goal ? points.map(getTotalInvested) : undefined} max={max} className="absolute inset-0 size-full" />
          {goal ? (
            <>
              <div data-slot="goal-line" className="absolute inset-x-0 border-t-[1.5px] border-dashed border-current" style={{ top: fromTop(goal.value) }}>
                <span className="absolute start-0 bottom-1 whitespace-nowrap text-caption font-medium tabular-nums sm:text-label">{goal.label}</span>
              </div>
              <span aria-hidden="true" className="absolute end-0 size-2.5 translate-x-1/2 -translate-y-1/2 rounded-full bg-current" style={{ top: fromTop(invested) }} />
              <span aria-hidden="true" className="absolute end-0 size-4 translate-x-1/2 -translate-y-1/2 rounded-full bg-current ring-4 ring-(--black-a20)" style={{ top: fromTop(balance) }} />
            </>
          ) : null}
        </div>
        <div className="relative flex justify-between text-caption">
          <span>{text.growth.today}</span>
          {[5, 10, 15, 20].filter((year) => year < last.year).map((year) => (
            <span key={year} className="absolute hidden -translate-x-1/2 sm:inline" style={{ left: `${year / last.year * 100}%` }}>{fill(text.growth.year, { year: startYear + year })}</span>
          ))}
          <span>{endYear}</span>
        </div>
      </div>
    </OutlookPanel>
  );
}

function GrowthCard({ label, value, detail, swatchClass }: { label: string; value: string; detail: string; swatchClass: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col gap-0.5 rounded-[18px] border border-current/20 px-3.5 py-3 max-[359px]:px-2.5 sm:rounded-[20px] sm:px-5 sm:py-3.5">
      <span className="flex items-center gap-2 text-caption sm:text-label font-medium">
        <span aria-hidden="true" className={cn("size-3 shrink-0 rounded-[3px]", swatchClass)} />
        {label}
      </span>
      <span className="text-[22px] leading-7 font-semibold tracking-[-0.02em] tabular-nums max-[359px]:text-[18px] sm:text-[28px] sm:leading-9 sm:tracking-[-0.01em]">{value}</span>
      <span className="text-caption tabular-nums opacity-90">{detail}</span>
    </div>
  );
}
