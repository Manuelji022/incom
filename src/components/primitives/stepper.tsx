"use client";

import type { ComponentProps, KeyboardEvent, ReactNode } from "react";

import { useControllableState } from "@/hooks/use-controllable-state";

const DECIMAL_PATTERN = /^[+-]?(?:\d+(?:[.,]\d*)?|[.,]\d+)$/;

/** Parse "8", "8.5" or "8,5". Returns NaN for anything else. */
function parseDecimal(raw: string): number {
  const trimmed = raw.trim();
  return DECIMAL_PATTERN.test(trimmed) ? Number(trimmed.replace(",", ".")) : Number.NaN;
}

type StepOptions = { min?: number; max?: number; step?: number };

/** Move a raw decimal string one step up or down, clamped, keeping the caller's decimal separator. */
function stepDecimal(raw: string, direction: 1 | -1, { min = -Infinity, max = Infinity, step = 1 }: StepOptions = {}) {
  const parsed = parseDecimal(raw);
  const base = Number.isFinite(parsed) ? parsed : Number.isFinite(min) ? min : 0;
  const next = Math.min(max, Math.max(min, Math.round((base + direction * step) / step) * step));
  const text = String(Number(next.toFixed(6)));
  return raw.includes(",") ? text.replace(".", ",") : text;
}

type StepperSize = "md" | "lg";

type StepperProps = Omit<ComponentProps<"input">, "value" | "defaultValue" | "onChange" | "size" | "type" | "min" | "max" | "step" | "prefix"> & {
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Shown before the value, e.g. "€". Decorative: put the unit in the label too. */
  prefix?: ReactNode;
  /** Shown after the value, e.g. "%" or "yrs". */
  suffix?: ReactNode;
  size?: StepperSize;
  decrementLabel: string;
  incrementLabel: string;
};

const sizeClasses: Record<StepperSize, { root: string; button: string; field: string }> = {
  md: { root: "gap-2", button: "size-11 text-2xl", field: "h-11 text-stat" },
  lg: { root: "gap-3", button: "size-12 text-2xl", field: "h-14 text-stat" },
};

function Stepper({
  value,
  defaultValue = "",
  onValueChange,
  min,
  max,
  step = 1,
  prefix,
  suffix,
  size = "md",
  decrementLabel,
  incrementLabel,
  disabled,
  className = "",
  onKeyDown,
  ...inputProps
}: StepperProps) {
  const [current, setCurrent] = useControllableState({ value, defaultValue, onChange: onValueChange });
  const numeric = parseDecimal(current);
  const atMin = min !== undefined && Number.isFinite(numeric) && numeric <= min;
  const atMax = max !== undefined && Number.isFinite(numeric) && numeric >= max;
  // At a limit the buttons use aria-disabled, not disabled: a disabled button drops focus, which strands keyboard users.
  const nudge = (direction: 1 | -1) => {
    if (direction < 0 ? atMin : atMax) return;
    setCurrent(stepDecimal(current, direction, { min, max, step }));
  };
  const classes = sizeClasses[size];
  const button =
    `flex shrink-0 items-center justify-center rounded-full border border-border-default leading-none text-primary-foreground transition-[background-color,transform] duration-150 ease-out touch-manipulation ` +
    `hover:bg-component-hover active:scale-[0.97] active:bg-component-active disabled:pointer-events-none disabled:text-disabled-foreground ` +
    `aria-disabled:pointer-events-none aria-disabled:text-disabled-foreground ` +
    `focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-border-focus ${classes.button}`;

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(event);
    if (event.defaultPrevented) return;
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      nudge(event.key === "ArrowUp" ? 1 : -1);
    }
  };

  return (
    <div data-slot="stepper" className={`flex items-center ${classes.root} ${className}`}>
      <button type="button" className={button} onClick={() => nudge(-1)} disabled={disabled} aria-disabled={atMin || undefined} aria-label={decrementLabel}>
        −
      </button>
      <div className={`flex min-w-0 flex-1 items-center justify-center gap-1 rounded-2xl bg-component px-3 font-semibold text-primary-foreground focus-within:outline-2 focus-within:outline-brand-border-focus ${classes.field}`}>
        {prefix ? <span aria-hidden="true">{prefix}</span> : null}
        <input
          {...inputProps}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          disabled={disabled}
          value={current}
          onChange={(event) => setCurrent(event.target.value)}
          onKeyDown={handleKeyDown}
          className="min-w-[1ch] max-w-full bg-transparent text-center tabular-nums outline-none [field-sizing:content]"
        />
        {suffix ? <span aria-hidden="true" className="text-[0.65em] text-secondary-foreground">{suffix}</span> : null}
      </div>
      <button type="button" className={button} onClick={() => nudge(1)} disabled={disabled} aria-disabled={atMax || undefined} aria-label={incrementLabel}>
        +
      </button>
    </div>
  );
}

export { Stepper, parseDecimal, stepDecimal };
export type { StepperProps, StepperSize };
