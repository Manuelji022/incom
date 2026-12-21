"use client";

import type { ComponentProps } from "react";
import { Collapsible as CollapsiblePrimitive } from "radix-ui";

import { cn } from "@/lib/utils";

export const Collapsible = CollapsiblePrimitive.Root;
export const CollapsibleTrigger = CollapsiblePrimitive.Trigger;
type CollapsibleContentProps = ComponentProps<typeof CollapsiblePrimitive.Content> & {
  /** `advanced` stacks the optional fields with 20px gaps and a 16px top offset that drops on desktop. */
  variant?: "default" | "advanced";
};

const contentVariants = {
  default: "",
  advanced: "space-y-5 pt-4 lg:pt-0",
};

function CollapsibleContent({ variant = "default", className = "", ...props }: CollapsibleContentProps) {
  return <CollapsiblePrimitive.Content className={cn(contentVariants[variant], className)} {...props} />;
}

export { CollapsibleContent };
export type { CollapsibleContentProps };
