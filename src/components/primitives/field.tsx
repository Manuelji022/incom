import type { ComponentProps } from "react";
import { cva } from "class-variance-authority";
import { Label } from "@/components/primitives/label";
import { cn } from "@/lib/utils";

type FieldOrientation = "vertical" | "horizontal" | "responsive";

type FieldProps = ComponentProps<"div"> & {
  orientation?: FieldOrientation;
  invalid?: boolean;
  disabled?: boolean;
};

const fieldVariants = cva(
  "group/field flex w-full gap-2.5 data-[invalid=true]:text-danger-foreground data-[disabled=true]:opacity-60",
  {
    variants: {
      orientation: {
        vertical: "flex-col",
        horizontal: "flex-col sm:flex-row sm:items-center sm:gap-6",
        responsive: "flex-col sm:flex-row sm:items-start sm:gap-6",
      },
    },
    defaultVariants: { orientation: "vertical" },
  },
);

function Field({
  className = "",
  orientation = "vertical",
  invalid = false,
  disabled = false,
  ...props
}: FieldProps) {
  return (
    <div
      role="group"
      data-slot="field"
      data-orientation={orientation}
      data-invalid={invalid || undefined}
      data-disabled={disabled || undefined}
      className={cn(fieldVariants({ orientation }), className)}
      {...props}
    />
  );
}

function FieldLabel({ className = "", ...props }: ComponentProps<"label">) {
  return (
    <Label
      data-slot="field-label"
      className={cn("group/field-label w-fit group-data-[disabled=true]/field:cursor-not-allowed", className)}
      {...props}
    />
  );
}

function FieldDescription({ className = "", ...props }: ComponentProps<"p">) {
  return (
    <p
      data-slot="field-description"
      className={cn("text-sm leading-5 text-secondary-foreground", className)}
      {...props}
    />
  );
}

function FieldError({ variant = "default", className = "", ...props }: ComponentProps<"p"> & { variant?: "default" | "compact" }) {
  return (
    <p
      role="alert"
      data-slot="field-error"
      className={cn("text-sm leading-5 text-danger-foreground", variant === "compact" && "text-xs font-normal", className)}
      {...props}
    />
  );
}

export { Field, FieldDescription, FieldError, FieldLabel };
export type { FieldProps, FieldOrientation };
