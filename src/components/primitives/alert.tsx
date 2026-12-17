import type { ComponentProps } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const alertVariants = cva("group/alert relative rounded-md border text-sm", {
  variants: {
    variant: {
      default: "border-border-subtle bg-card text-card-foreground",
      destructive: "border-danger-border-default bg-container text-danger-foreground",
      info: "flex items-start gap-2 border-brand-border-subtle bg-brand-subtle px-3 py-2.5 leading-5 text-on-brand-subtle-foreground",
    },
    size: {
      default: "",
      sm: "rounded p-2 text-xs",
      banner: "px-3 py-2",
      panel: "space-y-2 p-4",
    },
  },
  defaultVariants: { variant: "default" },
});

export function Alert({
  className,
  variant,
  size,
  animated,
  ...props
}: ComponentProps<"div"> & VariantProps<typeof alertVariants> & { animated?: boolean }) {
  return (
    <div data-slot="alert" role="alert" className={cn(alertVariants({ variant, size }), animated && "animated-alert bg-transparent", className)} {...props} />
  );
}
