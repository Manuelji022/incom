import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

type InputProps = ComponentProps<"input"> & {
  variant?: "default" | "bare";
  /** Tabular digits, so a column of amounts lines up. */
  tabular?: boolean;
};

function Input({ className, type, variant = "default", tabular = false, ...props }: InputProps) {
  const numericInputClass =
    type === "number"
      ? "[appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
      : "";

  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        variant === "default" && [
          "flex h-10 pointer-coarse:h-11 w-full min-w-0 rounded-md border border-control-border bg-container px-3 py-2 text-base font-normal text-primary-foreground transition-colors placeholder:text-tertiary-foreground",
          "focus-visible:border-brand-border-focus focus-visible:ring-2 focus-visible:ring-brand-border-focus",
          "aria-invalid:border-danger-border-default aria-invalid:focus-visible:border-danger-border-default aria-invalid:focus-visible:ring-danger-border-default",
          "disabled:pointer-events-none disabled:cursor-not-allowed disabled:bg-disabled disabled:text-disabled-foreground disabled:opacity-60",
          "file:me-3 file:border-0 file:bg-transparent file:text-base file:font-medium file:text-primary-foreground",
        ],
        numericInputClass,
        tabular && "tabular-nums",
        className,
      )}
      {...props}
    />
  );
}

export { Input };
export type { InputProps };
