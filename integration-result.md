# Integrated unslop stack result

## Branch tips

Stack ancestry is preserved with no squash/rebase/force update:

- `unslop/01-cleanup`: `421d53bb3890d63748bbc76a66b3dd749265745b`
- `unslop/02-portfolio`: `cb1105dfd34ffb96a04b2a4e1c42245821b62133`
- `unslop/03-calculator`: `dc74b5bec0d1702db26908bf9da904e565cb594b`
- `unslop/04-navigation`: `572a339c74c86c0c03ba23d2b4c2dc2ef1df079e`
- `unslop/05-platform`: `78815dcf4bc01c50e8572f98710d6e29e293c4ff`

## Applied commits

- Portfolio: `33a34b40e65b33c2a4ba8b26b2887af79fef6174` as `75a21b5`; verified `167f7ac0a155eb0e7d808267d14817f25a858acb` is its descendant and applied it as `377d63e`. Added cleanup reconciliation `cb1105d`.
- Calculator: `6ee750fc745c78c9deb6955e9ee4f51ddaf10d6b` as `00e1fe4`; applied authorized follow-ups `f1e1cb2e59c3c1a68d77e720d385245299f09a22` and `193408d5e5adab3e696718ac1682fd3d74ea88ce` as `897a36d` and `157d482`. Fixed the integrated decimal utility import in `dc74b5b`.
- Navigation: `8f84b07`, `15d9852`, `a44d38b`, `97985c7`, `19f01db`, in order, as `2b97d07`, `a4c0745`, `f8043dd`, `34765a5`, `7f20a3c`. Added B3-9/10 interaction fixes and exact V5-12 regression in `572a339`.
- Platform: `72692f1` and `3ec18fa` as `69ae55c` and `45387d2`. Added an exact menu transfer-count regression in `78815dc`.

## Conflict decisions

- Portfolio overlap: retained the cleanup-edited compact helpers and styles while preserving decimal-comma input, invalid-storage write blocking, locale-aware cents, invalid-target blur validation, duplicate-safe undo, half-cent/on-target behavior, and original-payload backup. Removed an unnecessary second portfolio parse/helper, deprecated `DEMO_FUNDS` alias, unsupported field/table props, and redundant FieldError variant from the older portfolio patch. Kept #53 mobile breakpoint behavior and all verified portfolio fixes.
- Calculator overlap: retained cleanup's shared projection bounds/field helper instead of restoring duplicated value controls. Kept target precision/display and locale work plus the calculator follow-ups. Corrected the follow-up's stale feature-local decimal import to the shared `@/lib/decimal-input` module.
- Navigation: merged URL mode precedence, saved-mode fallback for ordinary links, and `popstate` behavior that defaults a plain history entry to projection. A first integrated test exposed that applying saved-mode fallback to `popstate` incorrectly reopened target; corrected that distinction. Sample hint now explicitly requests Recalculate.
- Platform: kept cleanup's primitive APIs and current table/sticky semantics; ported only the defined shadow primitive, mobile panel-radius correction, scoped tbody row fills, and explicit locale prop to the not-found screen. Kept parent Open Graph metadata and localized request-rendered global 404 behavior. Updated generated theme CSS to match integrated `DESIGN.md`.

## Verification

- Portfolio focused tests: `pnpm exec vitest run tests/portfolio-rebalancing.test.ts tests/portfolio-tracker.test.tsx --maxWorkers=1` — 2 files, 45 tests passed. Scoped ESLint, `next typegen` + `tsc --noEmit --pretty false`, and `git diff --check` passed.
- Calculator focused suites (the seven assigned calculator suites) — 7 files, 103 tests passed. Scoped ESLint, typecheck, and generated Next types passed.
- Navigation/target focused suites after integration — `tests/target-planner.test.tsx` and `tests/projection-sentence.test.tsx`: 2 files, 43 tests passed. The full seven-file navigation command passed after correcting the Back/popstate mode issue — 7 files, 69 tests.
- Final `pnpm lint`, `pnpm typecheck`, `pnpm ds:theme`, `git diff --check`, and `pnpm exec vitest run --pool=threads --maxWorkers=1` passed. Full suite: 15 files, 186 tests.
- `pnpm build` passed on integrated `unslop/05-platform` with one page-data worker. Production `next start -p 3190` smoke checks: `/en` 200; `/es/foo.bar` 404 with `lang=es` and Spanish 404 heading in returned HTML; `/foo.bar` 404; `/en` HTML contained all checked Open Graph fields (type, site name, locale, image URL/alt/width/height, title/description). Server was stopped afterward.
- `pnpm ds:theme` regenerated `src/app/theme.generated.css`; the generated output was committed. Final working tree is clean.

## Remaining verification / follow-up

- Production build and HTTP smoke checks passed, but ISR cache HIT/STALE timing and exact New Year rollover were not tested with a controlled clock. Hourly ISR is bounded staleness, not a guarantee of midnight-exact rollover.
- Production browser client navigation, no-JS/hydration, theme first-paint capture, and rapid exit/reopen animation/focus still need the final UI review's browser coverage. Raw production HTML verified localized 404 output, not those interactive behaviors.
- V5-25 remaining flagged sites were inspected; current assertions exercise state/request/focus outcomes rather than being clear no-ops, so they were left intact. V5-12 now requires the exact two-transfer menu preview while the fixture has four off-target funds.
- B2-5/6 localized target error mappings remain implemented by the navigation controller path; no duplicate controller wrappers were added. Calculator/form-boundary copy refactoring was not needed for this integrated stack.
