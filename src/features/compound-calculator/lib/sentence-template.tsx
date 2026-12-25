import { getIntlLocale, type Locale } from "@/lib/locales";

/** Digits grouped for the locale, without the currency symbol; the symbol is the sentence's prefix. */
export function groupDigits(locale: Locale, raw: string, maximumFractionDigits = 2) {
  const numeric = Number(raw.replace(",", "."));
  if (raw.trim() === "" || !Number.isFinite(numeric)) return raw;
  return new Intl.NumberFormat(getIntlLocale(locale), { maximumFractionDigits }).format(numeric);
}

/** "1 year" and "2 years" (and "1 año", "2 años"): the unit follows the number in the locale's plural rules. */
export function pluralYear(locale: Locale, words: { one: string; other: string }, years: number) {
  return words[new Intl.PluralRules(getIntlLocale(locale)).select(years) === "one" ? "one" : "other"];
}
