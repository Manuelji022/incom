"use client";

import { useState, type ComponentProps } from "react";

import { Field, FieldLabel } from "@/components/primitives/field";
import { DecimalInput } from "@/components/primitives/decimal-input";

type NumericFieldProps = {
  id: string;
  label: string;
  name: string;
  unit: string;
  error?: string;
} & Omit<ComponentProps<typeof DecimalInput>, "id" | "name" | "type" | "variant">;

function NumericField({
  id,
  label,
  name,
  unit,
  defaultValue,
  error,
  disabled,
  onWheel,
  onChange,
  value: controlledValue,
  "aria-describedby": ariaDescribedBy,
  ...restInputProps
}: NumericFieldProps) {
  const [uncontrolledValue, setUncontrolledValue] = useState(String(defaultValue ?? ""));
  const rawValue = String(controlledValue ?? uncontrolledValue);
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [ariaDescribedBy, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <Field invalid={!!error}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="relative">
        <DecimalInput
          {...restInputProps}
          id={id}
          name={`${name}-display`}
          placeholder="0.00"
          value={rawValue}
          onChange={(event) => {
            const next = event.currentTarget.value;
            if (controlledValue === undefined) setUncontrolledValue(next);
            onChange?.({ ...event, currentTarget: { value: next }, target: { value: next } } as typeof event);
          }}
          disabled={disabled}
          onWheel={(event) => {
            onWheel?.(event);
            event.currentTarget.blur();
          }}
          aria-describedby={describedBy}
          aria-invalid={!!error}
          unitSpace="wide"
          className="font-semibold tracking-[-0.03em] text-heading"
        />
        <input type="hidden" name={name} value={rawValue} />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-sm text-tertiary-foreground"
        >
          {unit}
        </span>
      </div>
      {error ? <p id={errorId} role="alert" className="text-sm text-danger-foreground">{error}</p> : null}
    </Field>
  );
}

export { NumericField };
export type { NumericFieldProps };
