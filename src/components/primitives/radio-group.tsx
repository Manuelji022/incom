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

export function RadioGroupItem({ className, children, ...props }: ComponentProps<typeof RadioGroupPrimitive.Item>) {
  return (
    <RadioGroupPrimitive.Item
      data-slot="radio-group-item"
      className={cn(
        "relative flex min-h-9 min-w-0 cursor-pointer items-center justify-center rounded-md px-1.5 text-center text-sm font-medium leading-tight text-secondary-foreground transition-colors hover:bg-component-hover hover:text-primary-foreground",
        // Paper draws the option at 36px. An invisible hit area takes it to 44px tall: the track's 4px padding holds the
        // extra height, and inset-x-0 gives the pseudo-element a width (an empty absolute box with no width is 0px wide).
        "before:absolute before:inset-x-0 before:-inset-y-1 before:content-['']",
        "data-checked:bg-brand-subtle data-checked:text-on-brand-subtle-foreground data-checked:font-semibold data-checked:ring-1 data-checked:ring-brand-border-default data-checked:hover:bg-brand-subtle data-checked:hover:text-on-brand-subtle-foreground",
        "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-brand-border-focus disabled:cursor-not-allowed disabled:opacity-50 forced-colors:data-checked:outline forced-colors:data-checked:outline-2",
        className,
      )}
      {...props}
    >
      {/* Paper selects the option in semibold, so a hidden semibold copy reserves its width and the label does not shift. */}
      <span className="grid justify-items-center">
        <span aria-hidden="true" className="invisible col-start-1 row-start-1 font-semibold">
          {children}
        </span>
        <span className="col-start-1 row-start-1">{children}</span>
      </span>
    </RadioGroupPrimitive.Item>
  );
}
