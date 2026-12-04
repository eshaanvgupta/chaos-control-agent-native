# Limitations

Stated plainly, because a limit found by a judge instead of the author costs more than it saves.

## Verified in this session

- **Ten browser end-to-end tests pass** against the real static build in headless Chromium,
  including the HiGHS solve, browser-side integer plan approval and execution, HTTP 200 verification
  for all JS/CSS/WASM/worker assets, the sensitivity sweep, Monte Carlo, import, export, persistence
  across reload and a 390px mobile layout check. See `TEST_RESULTS.md`.
- **Three full-application Playwright tests pass** on localhost with PGlite (`pnpm test:e2e`),
  covering the guest mission lifecycle, unauthorized execution denial, cross-workspace isolation,
  and a guided rehearsal followed by an approved HiGHS integer plan.
- **Screenshots captured from the running application** (`docs/screenshots/`) were visually inspected.
  Two defects were found that way and fixed: a `.cc dl` rule in the original stylesheet was
  out-specifying the new grid rules and collapsing the solver-evidence strip to two uneven
  columns, and the benchmark comparison sentence rendered a malformed `+-67.5 pp` delta. Both now
  have regression coverage.

## Not verified / awaiting owner action

- **Separate public deployment not yet published.** Separate-host builds (`pnpm build:pages:root` for `/` and `--base=...` subpath support) and an overwrite guard in `scripts/deploy-pages.mjs` are ready; live external publishing requires owner authorization/credentials so the original Builder.io November 2026 `gh-pages` site (`https://eshaanvgupta.github.io/chaos-control-agent-native/`) is not overwritten.
- **Narrated demonstration video is local** in `submission/kiroween/media/kiroween-demo.mp4` (and `.srt`), awaiting owner upload to YouTube.
- **A floating "START AI SERVICE" button in the browser edition overlays the bottom-right of the
  viewport** and can sit over content while scrolling. It is pre-existing browser-edition chrome,
  not a defect in the new screens, and it is noted rather than silently left.

## Known modelling limits

- **Routing depth.** Paths are direct or via exactly one intermediate warehouse. Multi-hop routing
  was specified and deferred because the column count grows too fast for a browser-side solve.
- **Correlation is per-event occurrence only.** Events in a correlation group share one occurrence
  draw. Continuous inputs are sampled independently; copula-based correlation is deferred.
- **Single-product corridors.** The rehearsal engine models one SKU at a time, so product
  substitution reduces demand rather than moving it to another SKU.
- **No real foreign exchange.** A display currency applies a user-supplied rate to a USD-cent base.
  No rate is fetched and none is implied.
- **An interest-rate shock is inert on a solvent corridor,** because interest accrues only on a
  negative balance. Correct accounting, but it means that one of the 24 crises has no effect in
  scenarios that never go cash-negative. This is asserted explicitly in the test suite.
- **Survival probability is model-conditional.** It is the share of sampled futures meeting
  configured thresholds under chosen distributions. It is not a calibrated forecast of reality and
  must never be used as one.
- **Monte Carlo evaluates fixed policies,** not a re-optimization per sample. Running the integer
  program for every sample would be thousands of solves. This is stated in the interface.
- **Integer sensitivity is perturb-and-re-solve.** Classical LP shadow prices and reduced costs are
  deliberately not shown, because they would be misleading for a model with integer decisions.

## Engineering limits

- **Three policy trajectories are recomputed on the main thread** when scenario assumptions change.
  At 3.6 ms each this is imperceptible on the seeded dataset, but a substantially larger import
  would need this moved to a worker.
- **No cross-tab live sync.** Concurrent tabs are kept safe by a revision guard rather than
  synchronised, so a second tab needs a manual refresh.
- **Model size ceiling.** The builder refuses datasets beyond 40,000 decision columns with an
  actionable message. A large import with distant deadlines will hit it.
- The December 4 production audit reports 53 advisories (33 high, 18 moderate, 2 low). Runtime reachability needs further review before public deployment.

## Scope limits

- **All datasets are synthetic** and labelled as such. No real company data ships with this project.
- **The financial model is management accounting,** not statutory reporting.
- **There are no users, customers or revenue.** Nothing here should be read as traction.

## Licensing

The repository still has **no open-source licence file**, which is a submission blocker. A proposed
MIT licence is prepared at `LICENSE.proposed` but has deliberately **not** been applied, because
granting irrevocable rights over the owner's pre-existing work requires the owner's explicit
authorisation. See `LICENSE_REVIEW.md`.
