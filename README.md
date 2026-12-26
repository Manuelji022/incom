# Olive Capital

An investment projection app built with Next.js.

## Getting started

Run the development server:

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to view the app.

## Configuration

Copy `.env.example` to `.env.local` and set these variables:

- `OLIVE_CAP_API_URL` (required): base URL of the compound-interest API, for example `https://olivecap-api.manuelji.dev/api/v1`. Projection and target calculations are sent to this external API host. Without it, projection recalculations fail with 502 and target recalculations fail with 500; the page stays on the example data.
- `SITE_URL` (optional): public origin used for canonical URLs, hreflang, the sitemap and Open Graph. Defaults to `https://olive-capital.manuelji.dev`. Set it for previews or local runs.

## Project structure

```text
src/
  app/                         Next.js pages, layouts, and route handlers
  features/
    compound-calculator/       Calculator UI and feature logic
      api/                      Projection API client and route behavior
      components/               Calculator-specific React components
      hooks/                    Calculator controllers
      lib/                      Calculator helpers and session state
      types/                    Calculator domain types
    portfolio-rebalancing/      Portfolio UI and domain logic
  hooks/                        Shared React hooks
  components/
    primitives/                 Reusable, feature-agnostic UI controls
    header.tsx                  Shared app shell components live at this level
    footer.tsx
    language-switcher.tsx
    theme-toggle.tsx
  lib/                          Utilities shared across features
  proxy.ts                      Next.js request proxy
```

Keep Next.js route files in `src/app`. Pages should compose feature entry points, and route handlers should delegate feature behavior to the owning feature folder. Add new feature code under `src/features/<feature-name>/`; keep its components, API integration, helpers, and types together. Put controls in `src/components/primitives/` only when they are reusable across features, and keep truly shared utilities in `src/lib/`. Create feature folders when they have code to hold.

## UI components

The shadcn CLI puts components in `src/components/primitives/`. Preview the
files and dependencies before adding a component:

```bash
pnpm exec shadcn add dialog --dry-run
```

Run the command without `--dry-run` to install it and decline prompts to
overwrite customized primitives such as `Button`. Adapt the new component
using the theme tokens defined in `DESIGN.md` and generated into `src/app/theme.generated.css`. The existing `pnpm lint`
command also reports shadcn design-system warnings.

## Target planning

Use the **Calculators** card in the header menu to switch calculators:
**Compound interest** opens `/{lang}?mode=projection`, and **Projection** opens
`/{lang}?mode=target` (`/en` or `/es`). Draft inputs and results are kept in the
current browser session when switching calculators or languages.

The browser posts to `/api/compound-interest/targets`; the Next.js route validates
and forwards the request to the deployed financial API's
`/api/v1/compound-interest/targets` endpoint. Money and percentages stay decimal
strings. Contribution solving, real-to-nominal target conversion, and annual
schedules are calculated exclusively by the API. The target form requires fee,
inflation and scenario-range percentages; a blank contribution increase uses the
default.

Run `pnpm test` for request/proxy and UI tests, `pnpm lint`, `pnpm typecheck`, and
`pnpm build` for the remaining checks. The target-response fixture is a captured
API response; tests mock network calls and do not require the live service.
