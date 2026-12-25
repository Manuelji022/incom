"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Alert } from "@/components/primitives/alert";
import { Button } from "@/components/primitives/button";
import { peekProjectionSession, saveProjectionSession } from "@/features/compound-calculator/lib/projection-session";
import { locales, type Locale } from "@/lib/locales";

type LanguageSwitcherProps = {
  locale: Locale;
  label: string;
  onBeforeLanguageChange: (nextLocale: Locale) => LanguageChangeResult;
  submitting: boolean;
  handoffText: { pending: string; storage: string };
};

export type LanguageChangeResult =
  | { status: "saved" }
  | { status: "pending" }
  | { status: "storage" };

export function LanguageSwitcher({ locale, label, onBeforeLanguageChange, submitting, handoffText }: LanguageSwitcherProps) {
  const pathname = usePathname();
  const router = useRouter();
  const shouldFocusMain = useRef(false);
  const [handoffError, setHandoffError] = useState<"pending" | "storage" | null>(null);

  useEffect(() => {
    let handoff = false;
    try {
      handoff = sessionStorage.getItem("incom:language-focus") === locale;
      if (handoff) sessionStorage.removeItem("incom:language-focus");
    } catch { /* Focus still works without storage when the component survives. */ }
    if (!shouldFocusMain.current && !handoff) return;
    shouldFocusMain.current = false;
    document.getElementById("main-content")?.focus();
  }, [pathname, locale]);

  function changeLanguage(nextLocale: Locale) {
    if (nextLocale === locale) return;

    const previous = peekProjectionSession(locale);
    if (previous && !saveProjectionSession({ ...previous, destination: nextLocale })) {
      setHandoffError("storage");
      return;
    }
    const result = onBeforeLanguageChange(nextLocale);
    if (result.status !== "saved") {
      setHandoffError(result.status);
      return;
    }
    setHandoffError(null);
    shouldFocusMain.current = true;
    try { sessionStorage.setItem("incom:language-focus", nextLocale); } catch { /* Navigation still works without storage. */ }
    const secureAttribute = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `incom-locale=${nextLocale}; Path=/; Max-Age=31536000; SameSite=Lax${secureAttribute}`;

    const localePrefix = new RegExp(`^/(${locales.join("|")})(?=/|$)`);
    const suffix = pathname.replace(localePrefix, "") || "/";
    const query = window.location.search;
    router.push(`/${nextLocale}${suffix}${query}${location.hash}`);
  }

  return (
    <div className="relative">
      <div
        aria-label={label}
        className="flex items-center gap-1 font-mono text-caption"
        role="group"
      >
        <Button
          variant="language"
          aria-label="English"
          aria-pressed={locale === "en"}
          onClick={() => changeLanguage("en")}
          type="button"
          className="before:-left-2 before:right-0 min-[390px]:before:-left-3"
        >
          EN
        </Button>
        <Button
          variant="language"
          aria-label="Español"
          aria-pressed={locale === "es"}
          onClick={() => changeLanguage("es")}
          type="button"
          className="before:left-0 before:-right-2 min-[390px]:before:-left-[3px]"
        >
          ES
        </Button>
      </div>
      {handoffError === "storage" || (handoffError === "pending" && submitting) ? (
        <Alert
          variant="destructive"
          size="sm"
          className="absolute end-0 top-full z-(--z-popover) mt-1 w-64"
        >
          {handoffError === "pending" ? handoffText.pending : handoffText.storage}
        </Alert>
      ) : null}
    </div>
  );
}
