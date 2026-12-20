"use client";

import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { LanguageSwitcher } from "@/components/language-switcher";
import { NavigationMenu } from "@/components/navigation-menu";
import { ThemeToggle } from "@/components/theme-toggle";
import type { Locale } from "@/lib/locales";
import type { LanguageChangeResult } from "@/components/language-switcher";

type HeaderProps = {
  locale: Locale;
  languageLabel: string;
  themeLabel: string;
  /** Optional: only the calculator shows a stale-results notice and a language handoff. */
  stale?: boolean;
  staleText?: string;
  onBeforeLanguageChange?: (nextLocale: Locale) => LanguageChangeResult;
  submitting?: boolean;
  languageHandoffText?: { pending: string; storage: string };
};

const noHandoff: { pending: string; storage: string } = { pending: "", storage: "" };
const alwaysSaved = (): LanguageChangeResult => ({ status: "saved" });

export function Header({
  locale,
  languageLabel,
  themeLabel,
  stale = false,
  staleText = "",
  onBeforeLanguageChange = alwaysSaved,
  submitting = false,
  languageHandoffText = noHandoff,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-(--z-header) grid min-h-16 w-full grid-cols-[1fr_auto] items-center gap-2 border-b border-border-strong bg-page page-frame py-3 text-primary-foreground sm:min-h-[72px] sm:grid-cols-[1fr_auto_1fr] sm:gap-3">
      <Link
        className="justify-self-start rounded-xs focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-border-focus"
        href={`/${locale}`}
      >
        <BrandLogo />
      </Link>
      {stale ? (
        <p
          role="status"
          className="col-span-2 row-start-2 text-center text-xs text-secondary-foreground sm:col-span-1 sm:col-start-2 sm:row-start-1"
        >
          {staleText}
        </p>
      ) : null}
      <div className="flex min-w-0 items-center gap-2 sm:col-start-3 sm:justify-self-end sm:gap-3">
        <LanguageSwitcher
          locale={locale}
          label={languageLabel}
          onBeforeLanguageChange={onBeforeLanguageChange}
          submitting={submitting}
          handoffText={languageHandoffText}
        />
        <ThemeToggle label={themeLabel} />
        <NavigationMenu locale={locale} />
      </div>
    </header>
  );
}
