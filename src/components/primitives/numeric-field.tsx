"use client";

import { useState, type ComponentProps } from "react";

import { Field, FieldDescription, FieldLabel } from "@/components/primitives/field";
import { DecimalInput } from "@/components/primitives/decimal-input";
import { cn } from "@/lib/utils";

// The amount field in the value sheet: a semibold figure in the heading ink.
const variantClasses = {
  default: "",
  amount: "font-semibold tracking-[-0.03em] text-primary-foreground",
};

type NumericFieldProps = {
  variant?: keyof typeof variantClasses;
  id: string;
  label: string;
  name: string;
  unit: string;
  description?: string;
  optional?: boolean;
  optionalLabel?: string;
  error?: string;
} & Omit<ComponentProps<typeof DecimalInput>, "id" | "name" | "type" | "variant">;

function NumericField({
  id,
  label,
  name,
  unit,
  defaultValue,
  description,
  optional = false,
  optionalLabel = "Optional",
  error,
  variant = "default",
  className = "",
  disabled,
  onWheel,
  onChange,
  value: controlledValue,
  "aria-describedby": ariaDescribedBy,
  ...restInputProps
}: NumericFieldProps) {
  const [uncontrolledValue, setUncontrolledValue] = useState(String(defaultValue ?? ""));
  const rawValue = String(controlledValue ?? uncontrolledValue);
  const descriptionId = description ? `${id}-description` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [ariaDescribedBy, descriptionId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <Field disabled={disabled} invalid={!!error}>
      <div className="flex items-center justify-between gap-3">
        <FieldLabel htmlFor={id}>{label}</FieldLabel>
        {optional ? (
          <span className="shrink-0 text-xs font-normal text-tertiary-foreground">
            {optionalLabel}
          </span>
        ) : null}
      </div>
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
          className={cn(variantClasses[variant], className) || undefined}
        />
        <input type="hidden" name={name} value={rawValue} />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-sm text-tertiary-foreground"
        >
          {unit}
        </span>
      </div>
      {description ? (
        <FieldDescription id={descriptionId}>{description}</FieldDescription>
      ) : null}
      <p id={errorId} role="alert" className="text-sm text-danger-foreground">{error}</p>
    </Field>
  );
}

export { NumericField };
export type { NumericFieldProps };
