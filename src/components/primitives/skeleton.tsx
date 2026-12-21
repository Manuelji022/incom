import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

export function Skeleton({ className, variant = "default", ...props }: ComponentProps<"div"> & { variant?: "default" | "chart" | "group" }) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn("rounded-md bg-muted motion-safe:animate-pulse", variant === "chart" && "bg-card", variant === "group" && "rounded-none bg-transparent", className)}
      {...props}
    />
  );
}
