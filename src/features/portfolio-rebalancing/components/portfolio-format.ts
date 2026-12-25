import type { getDictionary } from "@/lib/i18n";
import { getCurrencyFormatter } from "@/lib/currency";
import type { Locale } from "@/lib/locales";

export type PortfolioCopy = ReturnType<typeof getDictionary>["portfolio"];

/** Number formatting for the portfolio page. Show cents for sub-euro amounts. */
export function createPortfolioFormat(locale: Locale, copy: PortfolioCopy) {
  const intlLocale = locale === "es" ? "es-ES" : "en-IE";
  const money = getCurrencyFormatter(locale, "EUR", { maximumFractionDigits: 0 });
  const preciseMoney = getCurrencyFormatter(locale, "EUR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const moneyFor = (cents: number) => (cents !== 0 && Math.abs(cents) < 100 ? preciseMoney : money).format(cents / 100);
  const decimal = new Intl.NumberFormat(intlLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const exact = new Intl.NumberFormat(intlLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const target = new Intl.NumberFormat(intlLocale, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  // Spanish puts a space before "%" and "pp"; English keeps them attached.
  const spacer = locale === "es" ? "\u00a0" : "";

  return {
    locale,
    money: moneyFor,
    signedMoney: (cents: number) => `${cents > 0 ? "+" : ""}${moneyFor(cents)}`,
    /** Percent with one decimal, e.g. "52,5 %". `sign` adds "+" for gains. */
    percent: (value: number, sign = false) => `${sign && value > 0 ? "+" : ""}${decimal.format(value)}${spacer}%`,
    /** Target weights in basis points, e.g. 5500 → "55 %". */
    targetPercent: (bps: number) => `${target.format(bps / 100)}${spacer}%`,
    number: (value: number) => decimal.format(value),
    /** Two decimals, for the allocation note that quotes the exact remainder. */
    exact: (value: number) => exact.format(value),
    pp: (value: number) => `${decimal.format(Math.abs(value))}${spacer}pp`,
    fundWord: (count: number) => (count === 1 ? copy.fundSingular : copy.fundPlural),
    transferWord: (count: number) => (count === 1 ? copy.transferSingular : copy.transferPlural),
    /** Fills a dictionary template such as "{name} · {index} de {total}". */
    fill: (template: string, values: Record<string, string | number>) =>
      template.replace(/\{([^{}]+)\}/g, (match, key: string) => Object.hasOwn(values, key) ? String(values[key]) : match),
  };
}

export type PortfolioFormat = ReturnType<typeof createPortfolioFormat>;
