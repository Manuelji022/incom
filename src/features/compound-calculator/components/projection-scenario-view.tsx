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
import { calculatorModeSessionKey, resolveCalculatorMode, type CalculatorMode } from "@/features/compound-calculator/lib/calculator-mode";

type Dictionary = ReturnType<typeof getDictionary>;
type ProjectionScenarioViewProps = {
  locale: Locale;
  targetText: ReturnType<typeof getTargetText>;
  dictionary: Dictionary;
  startYear: number;
};

// Keep URL-driven navigation in a small Suspense boundary so the calculator can
// still be prerendered. Explicit menu links take priority over the saved mode.
function CalculatorRouteMode({ mode, onModeChange }: { mode: CalculatorMode; onModeChange: (mode: CalculatorMode) => void }) {
  const searchParams = useSearchParams();
  const requestedMode = searchParams.get("mode");
  useEffect(() => {
    let nextMode = resolveCalculatorMode(requestedMode);
    try {
      if (requestedMode === "projection" || requestedMode === "target") {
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

export function ProjectionScenarioView({ locale, startYear, targetText, dictionary: text }: ProjectionScenarioViewProps) {
  const controller = useProjectionController(locale, text.validationMessages, {
    calculating: text.projection.pending.calculating,
    validation: text.validation,
    ready: text.resultsReady,
    stale: text.staleResults,
    invalid: text.invalidInputs,
    unavailable: text.unavailable,
    rateLimited: text.rateLimited,
  });
  const { projection, sample, values, updateValue, errors, submitting, error, status, pendingCount, calculate, discard, saveBeforeLocaleChange } = controller;
  const [mode, setMode] = useState<CalculatorMode>("projection");
  // Next can commit a query update during popstate dispatch. Keep this listener
  // outside the query-dependent boundary so it cannot be removed mid-event.
  useEffect(() => {
    const onPopState = () => {
      const requested = new URLSearchParams(window.location.search).get("mode");
      const next = requested === "target" ? "target" : "projection";
      try { sessionStorage.setItem(calculatorModeSessionKey, next); } catch { /* History still changes the view. */ }
      setMode(next);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);
  const [targetStatus, setTargetStatus] = useState({ submitting: false });
  const targetSaveRef = useRef<() => boolean>(() => true);

  return (
    <>
    <Suspense fallback={null}><CalculatorRouteMode mode={mode} onModeChange={setMode} /></Suspense>
    <Header locale={locale} languageLabel={text.language} themeLabel={text.theme} onBeforeLanguageChange={(destination) => {
      if (submitting || targetStatus.submitting) return { status: "pending" };
      const projectionSave = saveBeforeLocaleChange(destination);
      if (projectionSave.status !== "saved") return projectionSave;
      return targetSaveRef.current() ? { status: "saved" } : { status: "storage" };
    }} submitting={mode === "target" ? targetStatus.submitting : submitting} languageHandoffText={{ pending: text.languageHandoffPending, storage: text.languageHandoffStorage }} />
    <TargetPlanner locale={locale} text={text} targetText={targetText} startYear={startYear} saveRef={targetSaveRef} onStatusChange={setTargetStatus} active={mode === "target"} />
    <main id={mode === "projection" ? "main-content" : undefined} hidden={mode !== "projection"} tabIndex={-1} className="flex min-w-0 flex-1 flex-col bg-page">
      {/* While the error banner shows, it is the announcement (role="alert"); the live region stays empty so the message is not read twice. */}
      <p aria-live="polite" aria-atomic="true" className="sr-only">{error ? null : status}</p>
      {sample ? <Alert role="status" variant="info" className="mx-(--page-gutter) mt-3 sm:mx-10">
        <span aria-hidden="true" className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border border-current text-[0.625rem] font-bold leading-none">i</span>
        <span>{text.sampleData}</span>
      </Alert> : null}
      <AnimatedAlert visible={error} size="banner" className="mx-(--page-gutter) mt-3 sm:mx-10">
        {status} <Button type="button" variant="inline-link" className="ms-2" onClick={() => { document.querySelector<HTMLElement>("main#main-content h1")?.focus({ preventScroll: true }); void calculate(); }}>{text.retry}</Button>
      </AnimatedAlert>
      <ProjectionSentenceView
        locale={locale}
        text={text.projection}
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
