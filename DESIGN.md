---
version: alpha
name: Olive Capital
description: Warm, playful product look for a compound-interest planner. The projected result leads; the plan is edited inside the headline sentence.

colors:
  # Primitives. Scale names only; components never use these directly.
  # Source: Paper file "Olive capital", page "01 · Kitchen sink", artboard 01 Colour.
  gray-0: "#FFFFFF"
  gray-50: "#FAFAFA"
  gray-100: "#F2F2F2"
  gray-150: "#EBEBEB"
  gray-200: "#E6E6E6"
  gray-400: "#A8A8A8"
  gray-600: "#4D4D4D"
  gray-800: "#383838"
  gray-850: "#454545"
  gray-950: "#171717"
  dark-gray-50: "#EDEDED"
  dark-gray-100: "#DEDEDE"
  dark-gray-150: "#C9C9C9"
  dark-gray-300: "#A1A1A1"
  dark-gray-500: "#878787"
  dark-gray-750: "#2E2E2E"
  dark-gray-800: "#292929"
  dark-gray-850: "#1F1F1F"
  dark-gray-900: "#1A1A1A"
  dark-gray-950: "#111111"
  dark-gray-1000: "#0A0A0A"
  black-a06: "#0000000F"
  black-a08: "#00000014"
  black-a10: "#0000001A"
  black-a12: "#0000001F"
  black-a20: "#00000033"
  black-a40: "#00000066"
  black-a50: "#00000080"
  white-a06: "#FFFFFF0F"
  white-a08: "#FFFFFF14"
  white-a12: "#FFFFFF1F"
  white-a14: "#FFFFFF24"
  white-a24: "#FFFFFF3D"
  white-a45: "#FFFFFF73"
  cobalt-300: "#9DB3F2"
  cobalt-600: "#3D63C9"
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
  school-bus-500: "#FFC300"
  school-bus-700: "#8A6400"

  light:
    page: "{colors.gray-50}"
    shell: "{colors.gray-50}"
    container: "{colors.gray-0}"
    card: "{colors.gray-0}"
    sunken: "{colors.gray-100}"
    component: "{colors.gray-100}"
    component-hover: "{colors.gray-150}"
    component-active: "{colors.gray-200}"
    transparent-hover: "{colors.black-a06}"
    transparent-active: "{colors.black-a10}"
    scrim: "{colors.black-a40}"
    disabled: "{colors.gray-100}"
    primary-foreground: "{colors.gray-950}"
    secondary-foreground: "{colors.gray-600}"
    tertiary-foreground: "{colors.gray-600}"
    disabled-foreground: "{colors.gray-400}"
    brand-solid: "{colors.gray-950}"
    brand-solid-hover: "{colors.gray-800}"
    brand-solid-active: "{colors.gray-850}"
    brand-subtle: "{colors.gray-150}"
    brand-subtle-hover: "{colors.gray-200}"
    brand-foreground: "{colors.gray-950}"
    on-brand-solid-foreground: "{colors.gray-50}"
    on-brand-subtle-foreground: "{colors.gray-950}"
    positive-foreground: "{colors.fern-600}"
    warning-foreground: "{colors.amber-700}"
    danger-solid: "{colors.crimson-600}"
    danger-solid-hover: "{colors.crimson-700}"
    danger-solid-active: "{colors.crimson-800}"
    danger-subtle: "{colors.crimson-50}"
    danger-foreground: "{colors.crimson-600}"
    on-danger-solid-foreground: "{colors.gray-0}"
    border-subtle: "{colors.black-a08}"
    border-default: "{colors.black-a12}"
    border-strong: "{colors.black-a20}"
    control-border: "{colors.black-a50}"
    brand-border-default: "{colors.gray-950}"
    brand-border-subtle: "{colors.black-a20}"
    brand-border-focus: "{colors.gray-950}"
    danger-border-default: "{colors.crimson-border}"
    outlook-low-solid: "{colors.cobalt-600}"
    outlook-low-on-solid: "{colors.gray-0}"
    outlook-low-foreground: "{colors.cobalt-600}"
    outlook-expected-solid: "{colors.fern-600}"
    outlook-expected-on-solid: "{colors.gray-0}"
    outlook-expected-foreground: "{colors.fern-600}"
    outlook-high-solid: "{colors.school-bus-500}"
    outlook-high-on-solid: "{colors.gray-950}"
    outlook-high-foreground: "{colors.school-bus-700}"
    outlook-low-marker: "{colors.cobalt-600}"
    outlook-expected-marker: "{colors.fern-600}"
    outlook-high-marker: "{colors.school-bus-500}"

  dark:
    page: "{colors.dark-gray-950}"
    shell: "{colors.dark-gray-950}"
    container: "{colors.dark-gray-900}"
    card: "{colors.dark-gray-900}"
    sunken: "{colors.dark-gray-1000}"
    component: "{colors.dark-gray-850}"
    component-hover: "{colors.dark-gray-800}"
    component-active: "{colors.dark-gray-750}"
    transparent-hover: "{colors.white-a06}"
    transparent-active: "{colors.white-a12}"
    scrim: "{colors.black-a40}"
    disabled: "{colors.dark-gray-850}"
    primary-foreground: "{colors.dark-gray-50}"
    secondary-foreground: "{colors.dark-gray-300}"
    tertiary-foreground: "{colors.dark-gray-300}"
    disabled-foreground: "{colors.dark-gray-500}"
    brand-solid: "{colors.dark-gray-50}"
    brand-solid-hover: "{colors.dark-gray-100}"
    brand-solid-active: "{colors.dark-gray-150}"
    brand-subtle: "{colors.dark-gray-800}"
    brand-subtle-hover: "{colors.dark-gray-750}"
    brand-foreground: "{colors.dark-gray-50}"
    on-brand-solid-foreground: "{colors.gray-950}"
    on-brand-subtle-foreground: "{colors.dark-gray-50}"
    positive-foreground: "{colors.fern-300}"
    warning-foreground: "{colors.amber-300}"
    danger-solid: "{colors.crimson-400}"
    danger-solid-hover: "{colors.crimson-450}"
    danger-solid-active: "{colors.crimson-500}"
    danger-subtle: "{colors.crimson-950}"
    danger-foreground: "{colors.crimson-300}"
    on-danger-solid-foreground: "{colors.gray-950}"
    border-subtle: "{colors.white-a08}"
    border-default: "{colors.white-a14}"
    border-strong: "{colors.white-a24}"
    control-border: "{colors.white-a45}"
    brand-border-default: "{colors.dark-gray-50}"
    brand-border-subtle: "{colors.white-a24}"
    brand-border-focus: "{colors.dark-gray-50}"
    danger-border-default: "{colors.crimson-border-dark}"
    outlook-low-solid: "{colors.cobalt-600}"
    outlook-low-on-solid: "{colors.gray-0}"
    outlook-low-foreground: "{colors.cobalt-300}"
    outlook-expected-solid: "{colors.fern-600}"
    outlook-expected-on-solid: "{colors.gray-0}"
    outlook-expected-foreground: "{colors.fern-300}"
    outlook-high-solid: "{colors.school-bus-500}"
    outlook-high-on-solid: "{colors.gray-950}"
    outlook-high-foreground: "{colors.school-bus-500}"
    outlook-low-marker: "{colors.cobalt-300}"
    outlook-expected-marker: "{colors.fern-300}"
    outlook-high-marker: "{colors.school-bus-500}"

fonts:
  sans: "var(--font-geist), ui-sans-serif, system-ui, sans-serif"

typography:
  caption: { fontFamily: sans, fontSize: 13px, fontWeight: 500, lineHeight: 1.4 }
  label: { fontFamily: sans, fontSize: 14px, fontWeight: 500, lineHeight: 1.4 }
  body-sm: { fontFamily: sans, fontSize: 15px, fontWeight: 500, lineHeight: 1.45 }
  body: { fontFamily: sans, fontSize: 17px, fontWeight: 400, lineHeight: 1.5 }
  title: { fontFamily: sans, fontSize: 20px, fontWeight: 600, lineHeight: 1.3, letterSpacing: -0.02em }
  stat: { fontFamily: sans, fontSize: 24px, fontWeight: 600, lineHeight: 1.2, letterSpacing: -0.03em }
  heading: { fontFamily: sans, fontSize: 40px, fontWeight: 600, lineHeight: 1.1, letterSpacing: -0.035em }
  sentence: { fontFamily: sans, fontSize: 48px, fontWeight: 600, lineHeight: 1.28, letterSpacing: -0.035em }
  figure: { fontFamily: sans, fontSize: 196px, fontWeight: 600, lineHeight: 0.92, letterSpacing: -0.055em }

rounded:
  sm: 6px
  card: 28px
  panel: 32px
  full: 9999px

shadows:
  raised: "0 0 0 1px {colors.border-subtle}, 0 8px 24px -12px {colors.black-a12}"
  floating: "0 0 0 1px {colors.border-subtle}, 0 16px 48px -12px {colors.black-a50}"

motion:
  ease-out: { timingFunction: "cubic-bezier(0.23, 1, 0.32, 1)" }
  ease-in-out: { timingFunction: "cubic-bezier(0.77, 0, 0.175, 1)" }
  recolor: { duration: 400ms, timingFunction: "cubic-bezier(0.23, 1, 0.32, 1)" }

zIndex:
  # Stacking. Local layers (raised, sticky) stay below every overlay; the menu sheet (35) and its scrim (30) stay under the header.
  raised: 10
  sticky: 20
  action-bar: 25
  menu-scrim: 30
  menu: 35
  header: 40
  scrim: 40
  popover: 50
  sheet: 50
  dialog: 50
  # The skip link must stay reachable above the header and every overlay.
  skip-link: 60

---

# Olive Capital design system

The theme is generated from the front matter above: edit it, then run `node scripts/ds-theme.mts`. Never edit `src/app/theme.generated.css` by hand. Prefer semantic roles; some chart and picker details use alpha primitives directly. Dark mode generally uses the same roles pointing at other primitives.

## Overview

A warm, playful planner: off-white page, ink type, big rounded white cards and one bold colour per outlook. The projected balance is the most important value on every screen and leads it. The plan is edited inside the headline sentence, so a coloured marker under a value means "you can change this".

## Colors

Surfaces
- **page**: The app background. Use: body, full-width bands.
- **shell**: Available for chrome that frames the page; currently unused.
- **container**: Raised white surface. Use: cards, the stepper card, popovers.
- **card**: Same job as container, kept for existing call sites. Use: summary cards.
- **sunken**: Recessed areas. Use: wells and tracks inside a card.
- **component**: Filled controls. Use: chips, secondary buttons, input fills, bar tracks.
- **component-hover / component-active**: Hover and pressed state of `component`.
- **transparent-hover / transparent-active**: Hover and pressed state for controls with no fill (ghost buttons, rows).
- **disabled**: Fill of a disabled control.
- **scrim**: Dimming behind dialogs, sheets and the touch stepper.

Content
- **primary-foreground**: Body text, headings and the result figure.
- **secondary-foreground**: Supporting text, field labels, hints, status lines.
- **tertiary-foreground**: Metadata, counters, timestamps. Same value as secondary today; it keeps its own job so the two can split later.
- **disabled-foreground**: Text of disabled controls.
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

Geist is the primary typeface; components also use bold and monospace where appropriate. Figures that update use `tabular-nums`.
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

Tailwind's default spacing scale. Shared page frames use a 90rem maximum with responsive gutters; individual full-width layouts may extend beyond it.

## Elevation & Depth

- **raised**: Cards. A hairline ring plus a soft drop.
- **floating**: The stepper card and anything above the page.
- There is no `shadow-default`. Use `shadow-raised` or `shadow-floating`; a class that names no token draws no shadow at all.

## Stacking

Use these tokens with `z-(--z-name)`, never a raw `z-<n>`. Lower first.
- **raised** (10) and **sticky** (20): Layers inside a component, such as the focus lift of a button or a sticky table header. They never leave their container.
- **action-bar** (25): A floating bar of page actions, such as the pending changes on the projection page. Everything that opens covers it.
- **menu-scrim** (30) and **menu** (35): The navigation sheet. Both sit under the header so it stays live and undimmed.
- **header** (40): Sticky header band.
- **scrim** (40): Dimming behind the touch stepper sheet.
- **popover**, **sheet**, **dialog** (50): Stepper card and sheet, and modal dialogs.
- **skip-link** (60): The skip-to-content link, above the header and every overlay.

## Shapes

- **sm** 6px: Inline value highlights and small fields.
- **card** 28px: Cards. **panel** 32px: The outlook chart panel.
- **full**: Pills, chips, swatches and round buttons.

## Motion

- **recolor** 400ms ease-out: Recolouring the page when the outlook changes.
- Hover, press and colour changes on controls run 150ms with `duration-150` and `ease-out`. There is no token for that yet; the old `fast` token had no users and was removed.
- Every animation has a `prefers-reduced-motion` path.

## Components

- **Out-of-date result**: While edited values are not calculated yet, the result figure and its year use `disabled-foreground` and return to `primary-foreground` with the new result. The page says so in words too ("2 changes").
- Folder: `src/components/` (including `primitives/`). Every component there is part of the system.
- Product code composes these; it doesn't restyle them. `className` is for layout (width, margins, grid placement).
