import { getIntlLocale, type Locale } from "@/lib/locales";
import { normalizeDecimalInput } from "@/features/compound-calculator/lib/decimal-input";

/** Digits grouped for the locale, without the currency symbol; the symbol is the sentence's prefix. */
export function groupDigits(locale: Locale, raw: string, maximumFractionDigits = 2) {
  void maximumFractionDigits; // Kept for call-site compatibility; never truncate user-entered precision.
  const trimmed = normalizeDecimalInput(raw);
  const match = /^([+-]?)(\d+)(?:[.,](\d*))?$/.exec(trimmed);
  if (!match) return raw;
  const [, sign, whole, fraction] = match;
  const integer = whole!.replace(/^0+(?=\d)/, "");
  const intlLocale = getIntlLocale(locale);
  const formatter = new Intl.NumberFormat(intlLocale, { maximumFractionDigits: 0, useGrouping: true });
  const decimal = new Intl.NumberFormat(intlLocale).formatToParts(1.1).find((part) => part.type === "decimal")?.value ?? ".";
  // BigInt grouping and the original fractional digits avoid rounding or losing precision via Number.
  const grouped = formatter.format(BigInt(integer || "0"));
  const isZero = BigInt(integer || "0") === BigInt(0) && (!fraction || /^0+$/.test(fraction));
  return `${sign === "-" && !isZero ? "-" : ""}${grouped}${fraction ? `${decimal}${fraction}` : ""}`;
}

/** "1 year" and "2 years" (and "1 año", "2 años"): the unit follows the number in the locale's plural rules. */
export function pluralYear(locale: Locale, words: { one: string; other: string }, years: number) {
  return words[new Intl.PluralRules(getIntlLocale(locale)).select(years) === "one" ? "one" : "other"];
}
