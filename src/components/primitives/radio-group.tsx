"use client";

import type { ComponentProps } from "react";
import { RadioGroup as RadioGroupPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

export function RadioGroup({ className, ...props }: ComponentProps<typeof RadioGroupPrimitive.Root>) {
  return (
    <RadioGroupPrimitive.Root
      data-slot="radio-group"
      className={cn("grid w-full auto-cols-fr grid-flow-col gap-1 rounded-lg border border-border-subtle bg-sunken p-1", className)}
      {...props}
    />
  );
}

export function RadioGroupItem({ className, ...props }: ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-item"
      className={cn(
        "flex min-h-9 min-w-0 cursor-pointer items-center justify-center rounded-md px-1.5 text-center text-sm font-medium leading-tight text-secondary-foreground transition-colors hover:bg-component-hover hover:text-primary-foreground",
        "data-checked:bg-brand-subtle data-checked:text-on-brand-subtle-foreground data-checked:font-semibold data-checked:shadow-default data-checked:ring-1 data-checked:ring-brand-border-default data-checked:hover:bg-brand-subtle data-checked:hover:text-on-brand-subtle-foreground",
        "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-border-focus disabled:cursor-not-allowed disabled:opacity-50 forced-colors:data-checked:outline forced-colors:data-checked:outline-2",
        className,
      )}
      {...props}
    />
  );
}
