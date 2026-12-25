# Calculator precision/display follow-up

Base: `6ee750fc745c78c9deb6955e9ee4f51ddaf10d6b`.

## Findings and changes

- The four-fractional-digit percentage ceiling is a genuine upstream constraint, not an undocumented local restriction. Fetched `/openapi.json`; `CompoundInterestProjectionRequest` declares percentage string patterns ending in `(?:\\.[0-9]{1,4})?` for expected return, fee, inflation, and scenario range. Two bounded live probes sent `expected_annual_return_percent` values `7.12345` and `0.07501`; both returned HTTP 422 with `VALIDATION_ERROR` and a field error quoting `^-?(?:0|[1-9][0-9]*)(?:\\.[0-9]{1,4})?$`. Kept the form/proxy cap, noted the upstream source beside the strict proxy validator, and covered a fifth fractional digit in form and proxy regressions.
- Target sentence amounts now use exact digit grouping, preserving all fractional digits and the locale decimal/grouping policy rather than rounding through `Number` to cents. Principal and target values remain unchanged in the request payload. The formatter uses `BigInt` only for the integer grouping and retains the fractional text exactly, including digits beyond the usual currency precision.
- Decimal normalization now turns signed zero (including `-0`, `-0,0000`, and zeroes with leading zeroes) into canonical `0`. Genuine negatives and decimal-comma normalization are unchanged. Display formatting goes through the same normalization so a signed zero is not shown as negative.

## Regression evidence

Before the change, target amount `123456.78900` was visible/accessibly named as `€123,456.79` while `targetInputFromValues` preserved and submitted `123456.78900`; `0.00` and `0.0000` were also preserved instead of canonicalized. Afterward, the Spanish rendered sentence shows `12.345,6789` for the target, shows the negative-zero principal as `0 €`, and target-input assertions preserve a >2-decimal target while canonicalizing negative zero to `0`.

Focused tests: `pnpm exec vitest run tests/projection-form.test.ts tests/calculator-regressions.test.ts tests/calculator-output-regressions.test.tsx tests/compound-interest-target.test.ts tests/target-planner.test.tsx --maxWorkers=1` — 5 files, 92 tests passed. Scoped ESLint on all changed source/test files passed; `pnpm exec next typegen && pnpm exec tsc --noEmit` passed; `git diff --check` passed. No build/full suite was run.

## Deferred ownership

B2-10 copy and B2-5/6 target localization remain with the navigation worker; this follow-up did not edit controllers/planner/navigation/shared i18n or target-i18n. No other review items were changed.

## Commits

- Follow-up commit SHA: `f1e1cb2e59c3c1a68d77e720d385245299f09a22`.
