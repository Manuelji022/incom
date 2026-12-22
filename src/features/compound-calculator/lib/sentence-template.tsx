import { Fragment, type ReactNode } from "react";

import { getIntlLocale, type Locale } from "@/lib/locales";

/** Split "Start with {principal}, …" into text and React nodes, so each placeholder can be a control. */
export function renderTemplate(template: string, parts: Record<string, ReactNode>): ReactNode[] {
  return template.split(/(\{[A-Za-z]+\})/).map((piece, index) => {
    const match = /^\{([A-Za-z]+)\}$/.exec(piece);
    if (!match) return <Fragment key={index}>{piece}</Fragment>;
    return <Fragment key={index}>{parts[match[1]!]}</Fragment>;
  });
}

export const fill = (template: string, values: Record<string, string | number>) =>
  template.replace(/\{([A-Za-z]+)\}/g, (_, key: string) => String(values[key] ?? ""));

/** Digits grouped for the locale, without the currency symbol; the symbol is the sentence's prefix. */
export function groupDigits(locale: Locale, raw: string) {
  const numeric = Number(raw.replace(",", "."));
  if (raw.trim() === "" || !Number.isFinite(numeric)) return raw;
  return new Intl.NumberFormat(getIntlLocale(locale), { maximumFractionDigits: 2 }).format(numeric);
}

/** "1 year" and "2 years" (and "1 año", "2 años"): the unit follows the number in the locale's plural rules. */
export function pluralYear(locale: Locale, words: { one: string; other: string }, years: number) {
  return words[new Intl.PluralRules(getIntlLocale(locale)).select(years) === "one" ? "one" : "other"];
}
