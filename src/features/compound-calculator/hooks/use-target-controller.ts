"use client";

import { useCallback, useEffect, useEffectEvent, useRef, useState } from "react";

import { fetchTarget, TargetApiError } from "@/features/compound-calculator/lib/compound-interest-target";
import { mockTarget } from "@/features/compound-calculator/lib/mock-target";
import { targetDefaults, targetInputFromValues, validateTargetValues, type TargetFieldErrors, type TargetFieldName, type TargetFormValues } from "@/features/compound-calculator/lib/target-form";
import { readTargetSession, saveTargetSession } from "@/features/compound-calculator/lib/target-session";
import type { TargetResponse } from "@/features/compound-calculator/types/compound-interest-target";

type TargetMessages = { calculating: string; ready: string; invalid: string; failed: string; decimalInput: string; scenarioRange: string };

/** Quiet time after the last edit before the contribution is recalculated. Same as the projection page. */
const RECALCULATE_DELAY_MS = 350;

/**
 * Owns the target sentence values, validates them and recalculates after each edit.
 * Every edit retires the request in flight, so a slow answer never lands on newer values.
 */
export function useTargetController(messages: TargetMessages) {
  const [values, setValues] = useState<TargetFormValues>(targetDefaults);
  const [result, setResult] = useState<TargetResponse>(mockTarget);
  const [sample, setSample] = useState(true);
  const [stale, setStale] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<TargetFieldErrors>({});
  const [failure, setFailure] = useState("");
  const [status, setStatus] = useState("");
  // Counts what should trigger a request: edits, retries and a restored session that was left mid-edit.
  const [request, setRequest] = useState({ id: 0, delay: 0 });
  const latest = useRef(0);

  useEffect(() => {
    const session = readTargetSession();
    if (!session) return;
    queueMicrotask(() => {
      setValues(session.values);
      if (session.result) {
        setResult(session.result);
        setSample(false);
      }
      if (session.stale) {
        setStale(true);
        setRequest((current) => ({ id: current.id + 1, delay: 0 }));
      }
    });
  }, []);

  const submit = useEffectEvent(async () => {
    const id = ++latest.current;
    const invalid = validateTargetValues(values, messages);
    setErrors(invalid);
    setFailure("");
    if (Object.keys(invalid).length > 0) {
      setSubmitting(false);
      setStatus(messages.invalid);
      return;
    }
    setSubmitting(true);
    setStatus(messages.calculating);
    try {
      const next = await fetchTarget(targetInputFromValues(values));
      if (id !== latest.current) return;
      setResult(next);
      setSample(false);
      setStale(false);
      setStatus(messages.ready);
      saveTargetSession({ values, result: next, stale: false });
    } catch (error) {
      if (id !== latest.current) return;
      const problem = error instanceof TargetApiError ? error.problem : null;
      setFailure(problem && (problem.status === 400 || problem.status === 422) ? problem.detail : messages.failed);
      setStatus("");
      if (problem) setErrors(Object.fromEntries(problem.errors.map(({ field, reason }) => [field, reason])));
    }
    setSubmitting(false);
  });

  useEffect(() => {
    if (request.id === 0) return;
    const timer = window.setTimeout(() => void submit(), request.delay);
    return () => window.clearTimeout(timer);
  }, [request]);

  const updateValue = (name: TargetFieldName, value: string) => {
    setValues((current) => ({ ...current, [name]: value }));
    // The currency only labels the amounts; nothing to recalculate.
    if (name === "currency") return;
    latest.current += 1;
    setStale(true);
    setRequest((current) => ({ id: current.id + 1, delay: RECALCULATE_DELAY_MS }));
  };

  const save = useCallback(
    () => !submitting && saveTargetSession({ values, result: sample ? null : result, stale }),
    [submitting, values, result, sample, stale],
  );

  return { values, updateValue, result, sample, stale, submitting, errors, failure, status, save, retry: () => setRequest((current) => ({ id: current.id + 1, delay: 0 })) };
}
