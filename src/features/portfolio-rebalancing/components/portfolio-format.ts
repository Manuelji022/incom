import type { getDictionary } from "@/lib/i18n";
import { getCurrencyFormatter } from "@/lib/currency";
import { getIntlLocale, type Locale } from "@/lib/locales";
import { fill } from "@/lib/template";

export type PortfolioCopy = ReturnType<typeof getDictionary>["portfolio"];

/** Number formatting for the portfolio page. Money is shown in whole euros; inputs keep cents. */
export function createPortfolioFormat(locale: Locale, copy: PortfolioCopy) {
  const intlLocale = getIntlLocale(locale);
  const money = getCurrencyFormatter(locale, "EUR", { maximumFractionDigits: 0 });
  const decimal = new Intl.NumberFormat(intlLocale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const exact = new Intl.NumberFormat(intlLocale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const target = new Intl.NumberFormat(intlLocale, { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  // Spanish puts a space before "%"; English keeps it attached.
  const spacer = locale === "es" ? "\u00a0" : "";

  return {
    money: (cents: number) => money.format(cents / 100),
    signedMoney: (cents: number) => `${cents > 0 ? "+" : ""}${money.format(cents / 100)}`,
    /** Percent with one decimal, e.g. "52,5 %". `sign` adds "+" for gains. */
    percent: (value: number, sign = false) => `${sign && value > 0 ? "+" : ""}${decimal.format(value)}${spacer}%`,
    /** Target weights in basis points, e.g. 5500 → "55 %". */
    targetPercent: (bps: number) => `${target.format(bps / 100)}${spacer}%`,
    number: (value: number) => decimal.format(value),
    /** Two decimals, for the allocation note that quotes the exact remainder. */
    exact: (value: number) => exact.format(value),
    fundWord: (count: number) => (count === 1 ? copy.fundSingular : copy.fundPlural),
    transferWord: (count: number) => (count === 1 ? copy.transferSingular : copy.transferPlural),
    /** Fills a dictionary template such as "{name} · {index} de {total}". */
    fill,
  };
}

export type PortfolioFormat = ReturnType<typeof createPortfolioFormat>;
