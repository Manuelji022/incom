"use client";

import { useState } from "react";

/**
 * Internal state by default; external state when the caller passes `value`.
 * `onChange` fires in both modes.
 */
export function useControllableState<T>({
  value,
  defaultValue,
  onChange,
}: {
  value: T | undefined;
  defaultValue: T;
  onChange?: (value: T) => void;
}) {
  const [internal, setInternal] = useState(defaultValue);
  const controlled = value !== undefined;
  const current = controlled ? value : internal;
  const setValue = (next: T) => {
    if (!controlled) setInternal(next);
    onChange?.(next);
  };
  return [current, setValue] as const;
}
