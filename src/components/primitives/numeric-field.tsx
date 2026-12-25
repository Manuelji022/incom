import type { ComponentProps } from "react";

import { Field, FieldLabel } from "@/components/primitives/field";
import { DecimalInput } from "@/components/primitives/decimal-input";

type NumericFieldProps = {
  id: string;
  label: string;
  unit: string;
  value: string;
  error?: string;
} & Omit<ComponentProps<typeof DecimalInput>, "id" | "value" | "type">;

function NumericField({ id, label, unit, value, error, onChange, ...restInputProps }: NumericFieldProps) {
  const formatValue = (value: string) => {
    const normalized = value.replaceAll(",", "");
    const [integer, ...fractionParts] = normalized.split(".");
    // Keep a useful leading zero while the user enters a fractional amount,
    // and preserve the fractional digits (including trailing zeroes).
    const whole = integer || (fractionParts.length ? "0" : "");
    const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return fractionParts.length ? `${grouped}.${fractionParts.join("")}` : grouped;
  };
  const errorId = error ? `${id}-error` : undefined;

  return (
    <Field invalid={!!error}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <div className="relative">
        <DecimalInput
          {...restInputProps}
          id={id}
          placeholder="0.00"
          value={formatValue(value)}
          onChange={(event) => {
            const next = event.currentTarget.value.replaceAll(",", "");
            onChange?.({ ...event, currentTarget: { value: next }, target: { value: next } } as typeof event);
          }}
          onWheel={(event) => event.currentTarget.blur()}
          aria-describedby={errorId}
          aria-invalid={!!error}
          unitSpace="wide"
          className="font-semibold tracking-[-0.03em] text-heading"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 end-3 flex items-center text-sm text-tertiary-foreground"
        >
          {unit}
        </span>
      </div>
      {error ? <p id={errorId} className="text-sm text-danger-foreground">{error}</p> : null}
    </Field>
  );
}

export { NumericField };
