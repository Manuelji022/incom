import type { ComponentMeta } from "@/components/component-meta";

export const buttonMeta = {
  component: "Button",
  parts: ["buttonVariants"],
  whenNotToUse: [
    {
      // target-results.tsx restyles Button into scenario cards with aria-pressed.
      when: "Choosing one option from a set (scenarios, outlooks, frequencies)",
      why: "A Button announces an action; a choice needs radio semantics so arrow keys move the selection and screen readers say 'selected, 2 of 3'.",
      instead: "<OutlookPicker> for outlooks, <SegmentedControl> for short option sets",
    },
    {
      // compound-input-sidebar.tsx and target-planner.tsx pass min-h-12 through className.
      when: "Making a button taller or shorter through className (min-h-*, h-*, px-*, text-*)",
      why: "The size scale keeps heights and tap targets consistent; a one-off height drifts from every other button.",
      instead: 'size="lg" for a 48px button, size="sm" or "xs" for compact rows; className only for layout (w-full, margins)',
    },
    {
      when: "Navigating to another page",
      why: "Navigation must be a link so it can open in a new tab and shows its URL.",
      instead: '<Link> from next/link, styled with buttonVariants({ variant }) when it must look like a button',
    },
  ],
  limits: {
    // Longest label today: "Descargar copia de seguridad" (28).
    maxLabelChars: 28,
    maxPerView: { prop: "variant", value: "default", max: 1, includeWhenOmitted: true },
  },
  aliases: ["CTA", "action", "submit", "icon button"],
  // projection-chart.tsx and projection-scenario-view.tsx style raw <button>s as "Retry" links.
  replaces: ["button"],
  example: '<Button type="submit" disabled={submitting} className="w-full">{submitting ? text.calculating : text.calculate}</Button>',
} satisfies ComponentMeta;
