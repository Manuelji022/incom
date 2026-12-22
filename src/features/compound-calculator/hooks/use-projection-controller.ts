"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { fetchProjection } from "@/features/compound-calculator/api/compound-interest";
import { mockProjection } from "@/features/compound-calculator/lib/mock-projection";
import {
  countPendingChanges,
  parseProjectionValues,
  projectionDefaults,
  validateProjectionValues,
  type ProjectionFieldErrors,
  type ProjectionFieldName,
  type ProjectionFormMessages,
  type ProjectionValues,
} from "@/features/compound-calculator/lib/projection-form";
import { peekProjectionSession, saveProjectionSession, type ProjectionSession } from "@/features/compound-calculator/lib/projection-session";
import { isCurrency } from "@/lib/currency";
import type { Locale } from "@/lib/locales";
import type { CompoundInterestProjectionResponse } from "@/features/compound-calculator/types/compound-interest";

type StatusText = { calculating: string; validation: string; ready: string; stale: string; invalid: string; unavailable: string; rateLimited: string };

export type CalculateOutcome = "success" | "invalid" | "error" | "busy";

/** Quiet time after the last edit before its value is validated, so a half-typed number is not flagged. */
const VALIDATE_DELAY_MS = 350;

type SessionInput = {
  values: ProjectionValues;
  calculated: ProjectionValues;
  projection: CompoundInterestProjectionResponse;
  destination: Locale;
  sample: boolean;
};

function sessionFor({ values, calculated, projection, destination, sample }: SessionInput): ProjectionSession {
  return {
    destination,
    values,
    calculatedValues: calculated,
    projection,
    sample,
    selectedName: "expected",
    currency: isCurrency(values.currency) ? values.currency : "EUR",
    stale: countPendingChanges(values, calculated) > 0,
    sidebarCollapsed: false,
  };
}

/**
 * Owns the sentence values and the result. Edits are drafts: they update the sentence and are validated, but the API
 * is only called by `calculate`, so several values can change in one request.
 */
export function useProjectionController(locale: Locale, messages: ProjectionFormMessages, text: StatusText) {
  const [values, setValues] = useState<ProjectionValues>(projectionDefaults);
  // The values behind the current projection; whatever differs from them is pending.
  const [calculated, setCalculated] = useState<ProjectionValues>(projectionDefaults);
  const [projection, setProjection] = useState<CompoundInterestProjectionResponse>(mockProjection);
  const [sample, setSample] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(false);
  const [errors, setErrors] = useState<ProjectionFieldErrors>({});
  const [status, setStatus] = useState("");
  const inFlight = useRef(false);
  const edited = useRef(false);
  const validateTimer = useRef<number | undefined>(undefined);
  const pendingCount = countPendingChanges(values, calculated);

  useEffect(() => {
    // Restore the last run in this tab (locale handoff included). Peek, don't take it: the navigation menu previews the same run.
    const session = peekProjectionSession(locale);
    if (!session) return;
    queueMicrotask(() => {
      setValues({ ...projectionDefaults, ...(session.values as Partial<ProjectionValues>) });
      setCalculated({ ...projectionDefaults, ...((session.calculatedValues ?? session.values) as Partial<ProjectionValues>) });
      setProjection(session.projection);
      setSample(session.sample);
      document.getElementById("main-content")?.focus();
    });
  }, [locale]);

  // Keep the run and any pending edits in this tab's session. The sample is not a run, so the navigation menu must not preview it.
  useEffect(() => {
    if (sample) return;
    saveProjectionSession(sessionFor({ values, calculated, projection, destination: locale, sample }));
  }, [values, calculated, projection, sample, locale]);

  // An Effect Event reads the latest messages and text without making them dependencies.
  const validateDraft = useEffectEvent(() => {
    const invalid = validateProjectionValues(values, messages);
    setErrors(invalid);
    if (Object.keys(invalid).length > 0) setStatus(text.validation);
    else setStatus(pendingCount > 0 ? text.stale : "");
  });

  useEffect(() => {
    if (!edited.current) return;
    validateTimer.current = window.setTimeout(() => validateDraft(), VALIDATE_DELAY_MS);
    return () => window.clearTimeout(validateTimer.current);
  }, [values]);

  const updateValue = (name: ProjectionFieldName, value: string) => {
    edited.current = true;
    // The failed request no longer matches what is on screen; the pending edits stay ready to calculate.
    setError(false);
    setValues((current) => ({ ...current, [name]: value }));
  };

  const calculate = async (): Promise<CalculateOutcome> => {
    if (inFlight.current) return "busy";
    window.clearTimeout(validateTimer.current);
    const submitted = values;
    const invalid = validateProjectionValues(submitted, messages);
    setErrors(invalid);
    if (Object.keys(invalid).length > 0) {
      setStatus(text.validation);
      return "invalid";
    }
    inFlight.current = true;
    setSubmitting(true);
    setError(false);
    setStatus(text.calculating);
    try {
      const result = await fetchProjection(parseProjectionValues(submitted));
      setProjection(result);
      // Values edited while the request ran still differ from these, so they stay pending.
      setCalculated(submitted);
      setSample(false);
      setStatus(text.ready);
      return "success";
    } catch (caught) {
      setError(true);
      if (caught instanceof Error && caught.message === "invalid-input") setStatus(text.invalid);
      else if (caught instanceof Error && caught.message === "rate-limited") setStatus(text.rateLimited);
      else setStatus(text.unavailable);
      return "error";
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  /** Go back to the values behind the current result. The display currency is not a pending change, so it stays. */
  const discard = () => {
    if (inFlight.current) return;
    setValues((current) => ({ ...calculated, currency: current.currency }));
    setErrors({});
    setError(false);
    setStatus("");
  };

  const saveBeforeLocaleChange = (destination: Locale) => {
    if (submitting) return { status: "pending" as const };
    return saveProjectionSession(sessionFor({ values, calculated, projection, destination, sample }))
      ? { status: "saved" as const }
      : { status: "storage" as const };
  };

  return { values, updateValue, errors, projection, sample, submitting, error, status, pendingCount, calculate, discard, saveBeforeLocaleChange };
}
