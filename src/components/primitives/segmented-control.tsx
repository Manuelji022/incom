"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { RadioGroup, RadioGroupItem } from "@/components/primitives/radio-group";
import { cn } from "@/lib/utils";

type SegmentedControlOption<Value extends string = string> = {
  value: Value;
  label: ReactNode;
  disabled?: boolean;
};

type SegmentedControlProps<Value extends string = string> = Omit<
  ComponentProps<"fieldset">,
  "children" | "onChange" | "name" | "defaultValue"
> & {
  label: ReactNode;
  name?: string;
  options: readonly SegmentedControlOption<Value>[];
  value?: Value;
  defaultValue?: Value;
  onValueChange?: (value: Value) => void;
  required?: boolean;
  optional?: boolean;
  optionalLabel?: string;
};

function SegmentedControl<Value extends string = string>({
  label,
  name,
  options,
  value,
  defaultValue,
  onValueChange,
  required,
  optional = false,
  optionalLabel = "Optional",
  disabled,
  className,
  "aria-invalid": ariaInvalid,
  "aria-describedby": ariaDescribedBy,
  ...props
}: SegmentedControlProps<Value>) {
  const groupId = useId();

  return (
    <fieldset
      {...props}
      disabled={disabled}
      data-slot="segmented-control"
      className={cn("min-w-0", className)}
    >
      <legend id={groupId} className="mb-2 w-full text-sm font-medium leading-5 text-primary-foreground">
        <span className="flex items-center justify-between gap-3">
          <span>{label}</span>
          {optional ? (
            <span className="shrink-0 text-xs font-normal text-tertiary-foreground">
              {optionalLabel}
            </span>
          ) : null}
        </span>
      </legend>
      <RadioGroup
        aria-labelledby={groupId}
        aria-invalid={ariaInvalid}
        aria-describedby={ariaDescribedBy}
        name={name ?? groupId}
        value={value}
        defaultValue={defaultValue}
        onValueChange={(next) => {
          const option = options.find(({ value }) => value === next);
          if (option) onValueChange?.(option.value);
        }}
        required={required}
        disabled={disabled}
      >
        {options.map((option) => (
          <RadioGroupItem key={option.value} value={option.value} disabled={option.disabled}>
            {option.label}
          </RadioGroupItem>
        ))}
      </RadioGroup>
    </fieldset>
  );
}

export { SegmentedControl };
export type { SegmentedControlOption, SegmentedControlProps };
