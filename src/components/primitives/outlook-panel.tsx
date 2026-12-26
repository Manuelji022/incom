import type { ComponentProps } from "react";

import type { Outlook } from "@/components/primitives/outlook-picker";

const toneClasses: Record<Outlook, string> = {
  low: "bg-outlook-low-solid text-outlook-low-on-solid",
  expected: "bg-outlook-expected-solid text-outlook-expected-on-solid",
  high: "bg-outlook-high-solid text-outlook-high-on-solid",
};

type OutlookPanelProps = ComponentProps<"section"> & {
  tone: Outlook;
};

/** The coloured surface for one outlook. Recolours smoothly when `tone` changes; children draw in `currentColor`. */
function OutlookPanel({ tone, className = "", ...props }: OutlookPanelProps) {
  return (
    <section
      data-slot="outlook-panel"
      className={`relative gap-4 overflow-hidden rounded-card p-5 transition-colors duration-(--duration-recolor) ease-out sm:rounded-panel sm:gap-8 sm:p-10 ${toneClasses[tone]} ${className}`}
      {...props}
    />
  );
}

export { OutlookPanel };
