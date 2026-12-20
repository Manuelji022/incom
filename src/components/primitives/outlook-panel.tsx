import type { ComponentProps } from "react";

import type { Outlook } from "@/components/primitives/outlook-picker";

const toneClasses: Record<Outlook, string> = {
  low: "bg-outlook-low-solid text-outlook-low-on-solid",
  expected: "bg-outlook-expected-solid text-outlook-expected-on-solid",
  high: "bg-outlook-high-solid text-outlook-high-on-solid",
};

const variantClasses = {
  default: "",
  // The growth panel: card radius and padding on small screens, panel radius and roomier gaps from sm.
  panel: "gap-4 rounded-card p-5 sm:gap-8 sm:rounded-panel sm:p-10",
};

type OutlookPanelProps = ComponentProps<"section"> & {
  tone: Outlook;
  variant?: keyof typeof variantClasses;
};

/** The coloured surface for one outlook. Recolours smoothly when `tone` changes; children draw in `currentColor`. */
function OutlookPanel({ tone, variant = "default", className = "", ...props }: OutlookPanelProps) {
  return (
    <section
      data-slot="outlook-panel"
      className={`relative overflow-hidden rounded-panel transition-colors duration-(--duration-recolor) ease-out ${toneClasses[tone]} ${variantClasses[variant]} ${className}`}
      {...props}
    />
  );
}

export { OutlookPanel };
export type { OutlookPanelProps };
