"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { fetchTarget, TargetApiError } from "@/features/compound-calculator/lib/compound-interest-target";
import { mockTarget } from "@/features/compound-calculator/lib/mock-target";
import { targetDefaults, targetInputFromValues, validateTargetValues, type TargetFieldErrors, type TargetFieldName, type TargetFormValues } from "@/features/compound-calculator/lib/target-form";
import { readTargetSession, saveTargetSession } from "@/features/compound-calculator/lib/target-session";
import type { TargetResponse } from "@/features/compound-calculator/types/compound-interest-target";

type TargetMessages = { calculating: string; ready: string; invalid: string; failed: string; rateLimited: string; decimalInput: string; moneyInput: string; scenarioRange: string };

/** Edits and restored drafts stay local until the user requests a calculation. */
export function useTargetController(messages: TargetMessages) {
  const [restored, setRestored] = useState(false);
  const [values, setValues] = useState<TargetFormValues>(targetDefaults);
  const [result, setResult] = useState<TargetResponse>(mockTarget);
  const [sample, setSample] = useState(true);
  const [stale, setStale] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errors, setErrors] = useState<TargetFieldErrors>({});
  const [failure, setFailure] = useState("");
  const [status, setStatus] = useState("");
  const latest = useRef(0);

  useEffect(() => {
    const session = readTargetSession();
    queueMicrotask(() => {
      if (!session) { setRestored(true); return; }
      setValues(session.values);
      if (session.result) {
        setResult(session.result);
        setSample(false);
      }
      setStale(session.stale);
      setRestored(true);
    });
  }, []);

  useEffect(() => {
    if (restored && !sample) saveTargetSession({ values, result, stale });
  }, [restored, sample, values, result, stale]);

  const calculate = async () => {
    if (!stale || submitting) return "busy" as const;
    const id = ++latest.current;
    const invalid = validateTargetValues(values, messages);
    for (const field of ["target_amount", "initial_principal"] as const) {
      if (invalid[field]) invalid[field] = messages.moneyInput;
    }
    setErrors(invalid);
    setFailure("");
    if (Object.keys(invalid).length > 0) {
      setStatus(messages.invalid);
      return "invalid" as const;
    }
    setSubmitting(true);
    setStatus(messages.calculating);
    try {
      const next = await fetchTarget(targetInputFromValues(values));
      if (id !== latest.current) return "busy" as const;
      setResult(next);
      setSample(false);
      setStale(false);
      setStatus(messages.ready);

    } catch (error) {
      if (id !== latest.current) return "busy" as const;
      const problem = error instanceof TargetApiError ? error.problem : null;
      setFailure(problem?.status === 429 ? messages.rateLimited : problem && (problem.status === 400 || problem.status === 422) ? messages.invalid : messages.failed);
      setStatus("");
      if (problem && (problem.status === 400 || problem.status === 422)) setErrors(Object.fromEntries(problem.errors.map(({ field }) => [field, field === "scenario_range_percentage_points" ? messages.scenarioRange : field === "target_amount" || field === "initial_principal" ? messages.moneyInput : messages.decimalInput])));
    }
    setSubmitting(false);
    return "done" as const;
  };

  const updateValue = (name: TargetFieldName, value: string) => {
    setValues((current) => ({ ...current, [name]: value }));
    // The currency only labels the amounts; nothing to recalculate.
    if (name === "currency") return;
    latest.current += 1;
    setStale(true);
    setSubmitting(false);
    setFailure("");
    setStatus("");
    setErrors({});
  };

  const save = useCallback(
    () => !submitting && saveTargetSession({ values, result: sample ? null : result, stale }),
    [submitting, values, result, sample, stale],
  );

  return { values, updateValue, result, sample, stale, submitting, errors, failure, status, save, calculate };
}
