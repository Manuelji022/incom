import type { ComponentProps } from "react";
import { Slot } from "radix-ui";
import { cn } from "@/lib/utils";

export function Card({ className, asChild, size, ...props }: ComponentProps<"div"> & { asChild?: boolean; size?: "chart" }) {
  const Component = asChild ? Slot.Root : "div";

  return (
    <Component
      data-slot="card"
      className={cn(
        "rounded-xl border border-border-default bg-card text-card-foreground",
        size === "chart" && "rounded-sm border-border-subtle p-2 sm:p-3",
        className,
      )}
      {...props}
    />
  );
}
