import type { ComponentProps } from "react";
import { Label } from "@/components/primitives/label";
import { cn } from "@/lib/utils";

type FieldProps = ComponentProps<"div"> & {
  invalid?: boolean;
};

function Field({
  className = "",
  invalid = false,
  ...props
}: FieldProps) {
  return (
    <div
      role="group"
      data-slot="field"
      data-invalid={invalid || undefined}
      className={cn("flex w-full flex-col gap-2.5 data-[invalid=true]:text-danger-foreground", className)}
      {...props}
    />
  );
}

function FieldLabel({ className = "", ...props }: ComponentProps<"label">) {
  return (
    <Label
      data-slot="field-label"
      className={cn("w-fit", className)}
      {...props}
    />
  );
}

function FieldError({ className = "", ...props }: ComponentProps<"p">) {
  return (
    <p
      role="alert"
      data-slot="field-error"
      className={cn("text-xs font-normal text-danger-foreground", className)}
      {...props}
    />
  );
}

export { Field, FieldError, FieldLabel };
