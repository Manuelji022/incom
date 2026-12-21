"use client";

import { useEffect, useEffectEvent, useRef, useState } from "react";
import { fetchProjection } from "@/features/compound-calculator/api/compound-interest";
import { mockProjection } from "@/features/compound-calculator/lib/mock-projection";
import {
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

type StatusText = { calculating: string; validation: string; ready: string; invalid: string; unavailable: string; rateLimited: string };

/** Quiet time after the last edit before the projection is recalculated. */
const RECALCULATE_DELAY_MS = 350;

function sessionFor(values: ProjectionValues, projection: CompoundInterestProjectionResponse, destination: Locale, sample = false): ProjectionSession {
  return {
    destination,
    values,
    projection,
    sample,
    selectedName: "expected",
    currency: isCurrency(values.currency) ? values.currency : "EUR",
    stale: false,
    sidebarCollapsed: false,
  };
}

/**
 * Owns the sentence values, validates them and recalculates after each edit.
 * Only the newest request may update the result, so a slow earlier response never overwrites a later one.
 */
export function useProjectionController(locale: Locale, messages: ProjectionFormMessages, text: StatusText) {
  const [values, setValues] = useState<ProjectionValues>(projectionDefaults);
  const [projection, setProjection] = useState<CompoundInterestProjectionResponse>(mockProjection);
  const [sample, setSample] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(false);
  const [errors, setErrors] = useState<ProjectionFieldErrors>({});
  const [status, setStatus] = useState("");
  const [formVersion, setFormVersion] = useState(0);
  const [retryRequest, setRetryRequest] = useState(0);
  const latestRequest = useRef(0);
  const editedSinceRestore = useRef(false);

  useEffect(() => {
    // Restore the last run in this tab (locale handoff included). Peek, don't take it: the navigation menu previews the same run.
    const session = peekProjectionSession(locale);
    if (!session) return;
    queueMicrotask(() => {
      setValues({ ...projectionDefaults, ...(session.values as Partial<ProjectionValues>) });
      setProjection(session.projection);
      setSample(session.sample);
      setFormVersion((version) => version + 1);
      document.getElementById("main-content")?.focus();
    });
  }, [locale]);

  // An Effect Event reads the latest messages and text without making them dependencies, so the recalculation effect
  // below keys only on the values and does not restart when the text object changes each render.
  const submit = useEffectEvent(async (nextValues: ProjectionValues) => {
    const request = ++latestRequest.current;
    const invalid = validateProjectionValues(nextValues, messages);
    setErrors(invalid);
    if (Object.keys(invalid).length > 0) {
      setStatus(text.validation);
      return "invalid" as const;
    }
    setSubmitting(true);
    setError(false);
    setStatus(text.calculating);
    try {
      const result = await fetchProjection(parseProjectionValues(nextValues));
      if (request !== latestRequest.current) return "stale" as const;
      setProjection(result);
      setSample(false);
      setStatus(text.ready);
      // Keep the run in this tab's session so the navigation menu can preview it.
      saveProjectionSession(sessionFor(nextValues, result, locale));
      return "success" as const;
    } catch (caught) {
      if (request !== latestRequest.current) return "stale" as const;
      setError(true);
      if (caught instanceof Error && caught.message === "invalid-input") setStatus(text.invalid);
      else if (caught instanceof Error && caught.message === "rate-limited") setStatus(text.rateLimited);
      else setStatus(text.unavailable);
      return "error" as const;
    } finally {
      if (request === latestRequest.current) setSubmitting(false);
    }
  });

  // Recalculate after the user stops editing, or straight away on retry. Restored sessions are not edits, so they don't trigger a request.
  useEffect(() => {
    if (!editedSinceRestore.current && retryRequest === 0) return;
    const timer = window.setTimeout(() => void submit(values), retryRequest === 0 ? RECALCULATE_DELAY_MS : 0);
    return () => window.clearTimeout(timer);
  }, [values, retryRequest]);

  const updateValue = (name: ProjectionFieldName, value: string) => {
    editedSinceRestore.current = true;
    setValues((current) => ({ ...current, [name]: value }));
  };

  const saveBeforeLocaleChange = (destination: Locale) => {
    if (submitting) return { status: "pending" as const };
    return saveProjectionSession(sessionFor(values, projection, destination, sample))
      ? { status: "saved" as const }
      : { status: "storage" as const };
  };

  return {
    values, updateValue, errors, projection, sample, submitting, error, status, formVersion, saveBeforeLocaleChange,
    retry: () => setRetryRequest((count) => count + 1),
  };
}
