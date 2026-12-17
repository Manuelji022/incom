---
version: alpha
name: Olive Capital
description: Warm, playful product look for a compound-interest planner. The projected result leads; the plan is edited inside the headline sentence.

colors:
  # Primitives. Scale names only; components never use these directly.
  sand-0: "#FFFFFF"
  sand-50: "#FBF7F2"
  sand-100: "#F1EBE3"
  sand-150: "#E8E1D7"
  sand-200: "#DED6CA"
  sand-400: "#B9B0A5"
  sand-600: "#6A635B"
  sand-800: "#2E2A25"
  sand-850: "#403A34"
  sand-950: "#1A1714"
  night-50: "#F5F0E9"
  night-100: "#E3DDD4"
  night-150: "#D2CBC1"
  night-300: "#B0A89D"
  night-500: "#6A635B"
  night-750: "#3C3630"
  night-800: "#322D27"
  night-850: "#28241F"
  night-900: "#1D1A17"
  night-950: "#141210"
  night-1000: "#0F0D0B"
  ink-a06: "#1A17140F"
  ink-a08: "#1A171414"
  ink-a10: "#1A17141A"
  ink-a12: "#1A17141F"
  ink-a20: "#1A171433"
  ink-a50: "#1A171480"
  white-a06: "#FFFFFF0F"
  white-a08: "#FFFFFF14"
  white-a12: "#FFFFFF1F"
  white-a14: "#FFFFFF24"
  white-a24: "#FFFFFF3D"
  white-a45: "#FFFFFF73"
  cobalt-300: "#9DB3F2"
  cobalt-600: "#3D63C9"
  school-bus-500: "#FFC300"
  school-bus-700: "#8A6400"
  fern-300: "#6CC596"
  fern-600: "#24734A"
  amber-300: "#E8A54B"
  amber-700: "#8A5300"
  crimson-50: "#F8E4E6"
  crimson-300: "#FF8A9B"
  crimson-400: "#E8687C"
  crimson-450: "#EE8090"
  crimson-500: "#F29AA7"
  crimson-600: "#A3263A"
  crimson-700: "#8E1F31"
  crimson-800: "#7A1A2A"
  crimson-border: "#D98C97"
  crimson-border-dark: "#7A3440"
  crimson-950: "#3A1D22"

  light:
    page: "{colors.sand-50}"
    shell: "{colors.sand-50}"
    container: "{colors.sand-0}"
    card: "{colors.sand-0}"
    sunken: "{colors.sand-100}"
    component: "{colors.sand-100}"
    component-hover: "{colors.sand-150}"
    component-active: "{colors.sand-200}"
    transparent-hover: "{colors.ink-a06}"
    transparent-active: "{colors.ink-a10}"
    disabled: "{colors.sand-100}"
    primary-foreground: "{colors.sand-950}"
    secondary-foreground: "{colors.sand-600}"
    tertiary-foreground: "{colors.sand-600}"
    disabled-foreground: "{colors.sand-400}"
    brand-solid: "{colors.sand-950}"
    brand-solid-hover: "{colors.sand-800}"
    brand-solid-active: "{colors.sand-850}"
    brand-subtle: "{colors.sand-150}"
    brand-subtle-hover: "{colors.sand-200}"
    brand-foreground: "{colors.sand-950}"
    on-brand-solid-foreground: "{colors.sand-50}"
    on-brand-subtle-foreground: "{colors.sand-950}"
    positive-foreground: "{colors.fern-600}"
    warning-foreground: "{colors.amber-700}"
    danger-solid: "{colors.crimson-600}"
    danger-solid-hover: "{colors.crimson-700}"
    danger-solid-active: "{colors.crimson-800}"
    danger-subtle: "{colors.crimson-50}"
    danger-foreground: "{colors.crimson-600}"
    on-danger-solid-foreground: "{colors.sand-0}"
    border-subtle: "{colors.ink-a08}"
    border-default: "{colors.ink-a12}"
    border-strong: "{colors.ink-a20}"
    control-border: "{colors.ink-a50}"
    brand-border-default: "{colors.sand-950}"
    brand-border-subtle: "{colors.ink-a20}"
    brand-border-focus: "{colors.sand-950}"
    danger-border-default: "{colors.crimson-border}"
    outlook-low-solid: "{colors.cobalt-600}"
    outlook-low-on-solid: "{colors.sand-0}"
    outlook-low-foreground: "{colors.cobalt-600}"
    outlook-expected-solid: "{colors.school-bus-500}"
    outlook-expected-on-solid: "{colors.sand-950}"
    outlook-expected-foreground: "{colors.school-bus-700}"
    outlook-high-solid: "{colors.fern-600}"
    outlook-high-on-solid: "{colors.sand-0}"
    outlook-high-foreground: "{colors.fern-600}"
    outlook-low-marker: "{colors.cobalt-600}"
    outlook-expected-marker: "{colors.school-bus-500}"
    outlook-high-marker: "{colors.fern-600}"

  dark:
    page: "{colors.night-950}"
    shell: "{colors.night-950}"
    container: "{colors.night-900}"
    card: "{colors.night-900}"
    sunken: "{colors.night-1000}"
    component: "{colors.night-850}"
    component-hover: "{colors.night-800}"
    component-active: "{colors.night-750}"
    transparent-hover: "{colors.white-a06}"
    transparent-active: "{colors.white-a12}"
    disabled: "{colors.night-850}"
    primary-foreground: "{colors.night-50}"
    secondary-foreground: "{colors.night-300}"
    tertiary-foreground: "{colors.night-300}"
    disabled-foreground: "{colors.night-500}"
    brand-solid: "{colors.night-50}"
    brand-solid-hover: "{colors.night-100}"
    brand-solid-active: "{colors.night-150}"
    brand-subtle: "{colors.night-800}"
    brand-subtle-hover: "{colors.night-750}"
    brand-foreground: "{colors.night-50}"
    on-brand-solid-foreground: "{colors.sand-950}"
    on-brand-subtle-foreground: "{colors.night-50}"
    positive-foreground: "{colors.fern-300}"
    warning-foreground: "{colors.amber-300}"
    danger-solid: "{colors.crimson-400}"
    danger-solid-hover: "{colors.crimson-450}"
    danger-solid-active: "{colors.crimson-500}"
    danger-subtle: "{colors.crimson-950}"
    danger-foreground: "{colors.crimson-300}"
    on-danger-solid-foreground: "{colors.sand-950}"
    border-subtle: "{colors.white-a08}"
    border-default: "{colors.white-a14}"
    border-strong: "{colors.white-a24}"
    control-border: "{colors.white-a45}"
    brand-border-default: "{colors.night-50}"
    brand-border-subtle: "{colors.white-a24}"
    brand-border-focus: "{colors.night-50}"
    danger-border-default: "{colors.crimson-border-dark}"
    outlook-low-solid: "{colors.cobalt-600}"
    outlook-low-on-solid: "{colors.sand-0}"
    outlook-low-foreground: "{colors.cobalt-300}"
    outlook-expected-solid: "{colors.school-bus-500}"
    outlook-expected-on-solid: "{colors.sand-950}"
    outlook-expected-foreground: "{colors.school-bus-500}"
    outlook-high-solid: "{colors.fern-600}"
    outlook-high-on-solid: "{colors.sand-0}"
    outlook-high-foreground: "{colors.fern-300}"
    outlook-low-marker: "{colors.cobalt-300}"
    outlook-expected-marker: "{colors.school-bus-500}"
    outlook-high-marker: "{colors.fern-300}"

fonts:
  sans: "var(--font-geist), ui-sans-serif, system-ui, sans-serif"

typography:
  caption: { fontFamily: sans, fontSize: 13px, fontWeight: 500, lineHeight: 1.4 }
  label: { fontFamily: sans, fontSize: 14px, fontWeight: 500, lineHeight: 1.4 }
  body-sm: { fontFamily: sans, fontSize: 15px, fontWeight: 500, lineHeight: 1.45 }
  body: { fontFamily: sans, fontSize: 17px, fontWeight: 400, lineHeight: 1.5 }
  title: { fontFamily: sans, fontSize: 20px, fontWeight: 600, lineHeight: 1.3, letterSpacing: -0.02em }
  stat: { fontFamily: sans, fontSize: 24px, fontWeight: 600, lineHeight: 1.2, letterSpacing: -0.03em }
  heading: { fontFamily: sans, fontSize: "clamp(28px, 3vw, 40px)", fontWeight: 600, lineHeight: 1.1, letterSpacing: -0.035em }
  sentence: { fontFamily: sans, fontSize: "clamp(26px, 3.6vw, 48px)", fontWeight: 600, lineHeight: 1.28, letterSpacing: -0.035em }
  figure: { fontFamily: sans, fontSize: "clamp(56px, 13cqi, 196px)", fontWeight: 600, lineHeight: 0.92, letterSpacing: -0.055em }

rounded:
  sm: 6px
  card: 28px
  panel: 32px
  full: 9999px

shadows:
  raised: "0 0 0 1px {colors.border-subtle}, 0 8px 24px -12px {colors.ink-a12}"
  floating: "0 0 0 1px {colors.border-subtle}, 0 16px 48px -12px {colors.ink-a50}"

motion:
  ease-out: { timingFunction: "cubic-bezier(0.23, 1, 0.32, 1)" }
  ease-in-out: { timingFunction: "cubic-bezier(0.77, 0, 0.175, 1)" }
  fast: { duration: 150ms, timingFunction: "cubic-bezier(0.23, 1, 0.32, 1)" }
  recolor: { duration: 400ms, timingFunction: "cubic-bezier(0.23, 1, 0.32, 1)" }

# Old names kept working until the screens that use them migrate. Never use them in new code.
deprecated:
  colors:
    chart-balance: outlook-expected-solid
  fonts:
    display: sans
  typography:
    display: sentence
    heading-2: heading
    heading-3: heading
    heading-4: heading
    heading-5: title
    heading-6: title
    code: caption
    code-sm: caption
    code-xs: caption
  rounded:
    xs: sm
    md: sm
    lg: sm
    xl: sm
  shadows:
    default: raised
---

# Olive Capital design system

The theme is generated from the front matter above: edit it, then run `node scripts/ds-theme.mts`. Never edit `src/app/theme.generated.css` by hand. Components use roles only; dark mode is the same roles pointing at other primitives, never `dark:` overrides.

## Overview

A warm, playful planner: off-white page, ink type, big rounded white cards and one bold colour per outlook. The projected balance is the most important value on every screen and leads it. The plan is edited inside the headline sentence, so a coloured marker under a value means "you can change this".

## Colors

Surfaces
- **page**: The app background. Use: body, full-width bands.
- **shell**: Header and footer bands. Use: chrome that frames the page.
- **container**: Raised white surface. Use: cards, the stepper card, popovers.
- **card**: Same job as container, kept for existing call sites. Use: summary cards.
- **sunken**: Recessed areas. Use: wells and tracks inside a card.
- **component**: Filled controls. Use: chips, secondary buttons, input fills, bar tracks.
- **component-hover / component-active**: Hover and pressed state of `component`.
- **transparent-hover / transparent-active**: Hover and pressed state for controls with no fill (ghost buttons, rows).
- **disabled**: Fill of a disabled control.

Content
- **primary-foreground**: Body text, headings and the result figure.
- **secondary-foreground**: Supporting text, field labels, hints, status lines.
- **tertiary-foreground**: Metadata, counters, timestamps. Same value as secondary today; it keeps its own job so the two can split later.
- **disabled-foreground**: Text of disabled controls, and the fees bar in breakdowns.
- **positive-foreground / warning-foreground / danger-foreground**: Gains, cautions and errors. Errors always pair colour with an icon and text.

Brand (ink)
- **brand-solid** (+ hover, active): Primary buttons, the selected chip, text selection.
- **on-brand-solid-foreground**: Text on `brand-solid`.
- **brand-subtle** (+ hover) and **on-brand-subtle-foreground**: Selected rows and quiet highlights.
- **brand-foreground**: Text that carries the brand; ink in light, cream in dark.

Danger
- **danger-solid** (+ hover, active) with **on-danger-solid-foreground**: Destructive buttons.
- **danger-subtle**: Error banners and field backgrounds.

Borders
- **border-subtle**: Dividers and the hairline ring on raised cards.
- **border-default**: Rules, outlines, stepper button borders.
- **border-strong**: Table and section dividers that must read at a glance.
- **control-border**: Edges of inputs that have no fill (meets 3:1).
- **brand-border-default / brand-border-subtle**: Selected and hovered outlines.
- **brand-border-focus**: Every focus ring.
- **danger-border-default**: Invalid field outlines.

Outlooks (low = Cautious, expected = Expected, high = Optimistic)
- **outlook-*-solid**: Fill of the chart panel and swatches for that outlook.
- **outlook-*-on-solid**: Text and the curve drawn on that panel.
- **outlook-*-foreground**: Small text in the outlook colour, such as labels. Passes 4.5:1 on page, container and component in both modes.
  - Avoid: Editable values in the plan sentence. They stay `primary-foreground` with an `outlook-*-marker` under them, because school-bus yellow can't be text on a light surface.
- **outlook-*-marker**: The thick highlighter stroke under each editable value in the plan sentence, coloured by the selected outlook. Decorative, so it has no text contrast requirement.

## Typography

Geist only, weights 500 and 600 (400 for body). Every size is a token; figures that update use `tabular-nums`.
- **caption** 13px: Status lines, hints, counts.
- **label** 14px: Field labels, chips, nav.
- **body-sm** 15px: Card titles, summary rows.
- **body** 17px: Lead paragraphs. Cap at 65ch.
- **title** 20px: Breakdown values, the wordmark.
- **stat** 24px: Stepper values and stat figures.
- **heading** 28–40px: Section headings.
- **sentence** 26–48px: The editable plan sentence.
- **figure** up to 196px: The projected result. Size it to its column so eight digits never overflow.

## Layout

Tailwind's default spacing scale. Content caps at 1360px. Layout of the projection page is still open.

## Elevation & Depth

- **raised**: Cards. A hairline ring plus a soft drop.
- **floating**: The stepper card and anything above the page.

## Shapes

- **sm** 6px: Inline value highlights and small fields.
- **card** 28px: Cards. **panel** 32px: The outlook chart panel.
- **full**: Pills, chips, swatches and round buttons.

## Motion

- **fast** 150ms ease-out: Hover, press and colour changes on controls.
- **recolor** 400ms ease-out: Recolouring the page when the outlook changes.
- Every animation has a `prefers-reduced-motion` path.

## Components

- Folder: `src/components/` (including `primitives/`). Every component there is part of the system.
- Each component has a `<name>.meta.ts` next to it, typed by `src/components/component-meta.ts`: when not to use it, numeric limits, and the canonical call.
- Product code composes these; it doesn't restyle them. `className` is for layout (width, margins, grid placement).
