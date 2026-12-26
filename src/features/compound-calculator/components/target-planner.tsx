"use client";

import { useEffect, useRef, type MutableRefObject } from "react";

import { AnimatedAlert } from "@/components/animated-alert";
import { Alert } from "@/components/primitives/alert";
import { Button } from "@/components/primitives/button";
import { TargetSentenceView } from "@/features/compound-calculator/components/target-sentence-view";
import { useTargetController } from "@/features/compound-calculator/hooks/use-target-controller";
import type { getTargetText } from "@/features/compound-calculator/lib/target-i18n";
import type { getDictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/locales";

type Props = {
  locale: Locale;
  text: ReturnType<typeof getDictionary>;
  targetText: ReturnType<typeof getTargetText>;
  /** Calendar year the plan starts from; passed from the server so the server and client render the same labels. */
  startYear: number;
  saveRef?: MutableRefObject<() => boolean>;
  onStatusChange?: (status: { submitting: boolean }) => void;
  active?: boolean;
};

/** The target calculator: how much to put in to reach an amount. */
export function TargetPlanner({ locale, text, targetText: t, startYear, saveRef, onStatusChange, active = true }: Props) {
  const { values, updateValue, result, sample, stale, submitting, errors, failure, status, save, calculate } = useTargetController({
    calculating: text.projection.pending.calculating,
    ready: text.resultsReady,
    invalid: t.invalid,
    failed: t.failed,
    rateLimited: t.rateLimited,
    decimalInput: text.validationMessages.decimalInput,
    moneyInput: text.validationMessages.moneyInput,
    scenarioRange: t.scenarioRange,
  });

  const mainRef = useRef<HTMLElement>(null);
  const calculateWithFocus = async () => {
    mainRef.current?.focus({ preventScroll: true });
    const outcome = await calculate();
    if (outcome === "invalid") requestAnimationFrame(() => mainRef.current?.querySelector<HTMLElement>("[data-editable-value][data-invalid]")?.focus());
  };

  useEffect(() => onStatusChange?.({ submitting }), [submitting, onStatusChange]);
  useEffect(() => {
    if (saveRef) saveRef.current = save;
  }, [saveRef, save]);

  return (
    <main ref={mainRef} id={active ? "main-content" : undefined} hidden={!active} tabIndex={-1} className="flex min-w-0 flex-1 flex-col bg-page">
      {/* The error banner announces itself (role="alert"), so the live region stays empty while it shows. */}
      <p aria-live="polite" aria-atomic="true" className="sr-only">{status}</p>
      {sample ? (
        <Alert role="status" variant="info" className="mx-(--page-gutter) mt-3 sm:mx-10">
          <span aria-hidden="true" className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border border-current text-[0.625rem] font-bold leading-none">i</span>
          <span>{t.sampleHint}</span>
        </Alert>
      ) : null}
      <AnimatedAlert visible={failure !== ""} size="banner" className="mx-(--page-gutter) mt-3 sm:mx-10">
        {failure} <Button type="button" variant="inline-link" className="ms-2" onClick={calculateWithFocus}>{text.retry}</Button>
      </AnimatedAlert>
      {stale && !failure ? (
        <Button type="button" size="pill-lg" className="mx-(--page-gutter) mt-4 self-start sm:mx-10" disabled={submitting} onClick={calculateWithFocus}>
          {submitting ? text.projection.pending.calculating : text.projection.pending.recalculate}
        </Button>
      ) : null}
      <TargetSentenceView
        locale={locale}
        text={text.projection}
        targetText={t}
        values={values}
        errors={errors}
        onValueChange={updateValue}
        result={result}
        stale={stale}
        submitting={submitting}
        startYear={startYear}
      />
    </main>
  );
}
