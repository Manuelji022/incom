"use client";

import { Alert } from "@/components/primitives/alert";
import { Button } from "@/components/primitives/button";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatedAlert } from "@/components/animated-alert";
import { Header } from "@/components/header";
import { ProjectionSentenceView } from "@/features/compound-calculator/components/projection-sentence-view";
import type { Locale } from "@/lib/locales";
import type { getDictionary } from "@/lib/i18n";
import { useProjectionController } from "@/features/compound-calculator/hooks/use-projection-controller";
import { TargetPlanner } from "@/features/compound-calculator/components/target-planner";
import type { getTargetText } from "@/features/compound-calculator/lib/target-i18n";
import { calculatorModeSessionKey } from "@/features/compound-calculator/lib/calculator-mode";

type Dictionary = ReturnType<typeof getDictionary>;
type ProjectionScenarioViewProps = {
  locale: Locale;
  targetText: ReturnType<typeof getTargetText>;
  dictionary: Dictionary;
  languageLabel: string;
  themeLabel: string;
  startYear: number;
  text: Pick<Dictionary, "header" | "chart" | "summary" | "scenarios" | "sidebar" | "unavailable" | "rateLimited" | "invalidInputs" | "staleResults" | "retry" | "validation" | "resultsReady" | "validationMessages" | "sampleData" | "languageHandoffPending" | "languageHandoffStorage">;
};

// Keep URL-driven navigation in a small Suspense boundary so the calculator can
// still be prerendered. Explicit menu links take priority over the saved mode.
function CalculatorRouteMode({ mode, onModeChange }: { mode: "projection" | "target"; onModeChange: (mode: "projection" | "target") => void }) {
  const searchParams = useSearchParams();
  const requestedMode = searchParams.get("mode");
  useEffect(() => {
    let nextMode: "projection" | "target" = "projection";
    try {
      if (requestedMode === "projection" || requestedMode === "target") {
        nextMode = requestedMode;
        sessionStorage.setItem(calculatorModeSessionKey, nextMode);
      } else if (sessionStorage.getItem(calculatorModeSessionKey) === "target") {
        nextMode = "target";
      }
    } catch { /* URL navigation still works when storage is unavailable. */ }
    onModeChange(nextMode);
  }, [requestedMode, onModeChange]);
  useEffect(() => {
    // Focus only after the requested view has committed; focusing the previous
    // main before it becomes hidden would leave focus on the document body.
    if (mode === requestedMode) document.getElementById("main-content")?.focus({ preventScroll: true });
  }, [mode, requestedMode]);
  return null;
}

export function ProjectionScenarioView({ locale, languageLabel, themeLabel, startYear, text, targetText, dictionary }: ProjectionScenarioViewProps) {
  const controller = useProjectionController(locale, text.validationMessages, {
    calculating: text.sidebar.calculating,
    validation: text.validation,
    ready: text.resultsReady,
    stale: text.staleResults,
    invalid: text.invalidInputs,
    unavailable: text.unavailable,
    rateLimited: text.rateLimited,
  });
  const { projection, sample, values, updateValue, errors, submitting, error, status, pendingCount, calculate, discard, saveBeforeLocaleChange } = controller;
  const [mode, setMode] = useState<"projection" | "target">("projection");
  const [targetStatus, setTargetStatus] = useState({ submitting: false });
  const targetSaveRef = useRef<() => boolean>(() => true);

  return (
    <>
    <Suspense fallback={null}><CalculatorRouteMode mode={mode} onModeChange={setMode} /></Suspense>
    <Header locale={locale} languageLabel={languageLabel} themeLabel={themeLabel} stale={false} staleText={text.staleResults} onBeforeLanguageChange={(destination) => {
      if (submitting || targetStatus.submitting) return { status: "pending" };
      const projectionSave = saveBeforeLocaleChange(destination);
      if (projectionSave.status !== "saved") return projectionSave;
      return targetSaveRef.current() ? { status: "saved" } : { status: "storage" };
    }} submitting={mode === "target" ? targetStatus.submitting : submitting} languageHandoffText={{ pending: text.languageHandoffPending, storage: text.languageHandoffStorage }} />
    <TargetPlanner locale={locale} text={dictionary} targetText={targetText} startYear={startYear} saveRef={targetSaveRef} onStatusChange={setTargetStatus} active={mode === "target"} />
    <main id={mode === "projection" ? "main-content" : undefined} hidden={mode !== "projection"} tabIndex={-1} className="flex min-w-0 flex-1 flex-col bg-page">
      {/* While the error banner shows, it is the announcement (role="alert"); the live region stays empty so the message is not read twice. */}
      <p aria-live="polite" aria-atomic="true" className="sr-only">{error ? null : status}</p>
      {sample ? <Alert role="status" variant="info" className="mx-(--page-gutter) mt-3 sm:mx-10">
        <span aria-hidden="true" className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border border-current text-[0.625rem] font-bold leading-none">i</span>
        <span>{text.sampleData}</span>
      </Alert> : null}
      <AnimatedAlert visible={error} size="banner" className="mx-(--page-gutter) mt-3 sm:mx-10">
        {status} <Button type="button" variant="inline-link" className="ms-2" onClick={() => void calculate()}>{text.retry}</Button>
      </AnimatedAlert>
      <ProjectionSentenceView
        locale={locale}
        text={dictionary.projection}
        values={values}
        errors={errors}
        onValueChange={updateValue}
        projection={projection}
        startYear={startYear}
        pendingCount={pendingCount}
        submitting={submitting}
        onRecalculate={calculate}
        onDiscard={discard}
      />
    </main>
    </>
  );
}
