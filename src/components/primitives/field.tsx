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

function FieldSet({ className = "", ...props }: ComponentProps<"fieldset">) {
  return (
    <fieldset
      data-slot="field-set"
      className={cn("flex min-w-0 flex-col gap-5", className)}
      {...props}
    />
  );
}

function FieldGroup({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="field-group"
      className={cn("group/field-group flex w-full flex-col gap-5", className)}
      {...props}
    />
  );
}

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

function FieldContent({ className = "", ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="field-content"
      className={cn("flex min-w-0 flex-1 flex-col gap-2", className)}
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

export { Field, FieldContent, FieldDescription, FieldError, FieldGroup, FieldLabel, FieldSet };
export type { FieldProps, FieldOrientation };
