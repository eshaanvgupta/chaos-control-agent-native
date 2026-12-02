# Limitations

Stated plainly, because a limit found by a judge instead of the author costs more than it saves.

## Not verified in this session

- **Playwright end-to-end suites were not run.** The browser binaries are not installed in this
  environment. The specs exist and are unmodified; they are not claimed as passing.
- **No screenshots were captured from a running browser in this session,** so the repository's
  screenshot directory still holds images from the November 2026 build. The December interface
  changes - the Strategy Laboratory and the rehearsal console - are therefore not pictured.
- **No demonstration video was produced.** The script and storyboard are written and ready to
  shoot; no footage exists, and none has been faked.
- **The branch has not been deployed.** Publishing requires the owner's authorisation. Build
  artefacts and exact instructions are provided instead of a false claim of a live URL.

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
  At 4.4 ms each this is imperceptible on the seeded dataset, but a substantially larger import
  would need this moved to a worker.
- **No cross-tab live sync.** Concurrent tabs are kept safe by a revision guard rather than
  synchronised, so a second tab needs a manual refresh.
- **Model size ceiling.** The builder refuses datasets beyond 40,000 decision columns with an
  actionable message. A large import with distant deadlines will hit it.
- **58 dependency advisories**, all transitive through the framework and dev tooling, none reaching
  the static bundle (verified). They need upstream releases to clear.

## Scope limits

- **All datasets are synthetic** and labelled as such. No real company data ships with this project.
- **The financial model is management accounting,** not statutory reporting.
- **There are no users, customers or revenue.** Nothing here should be read as traction.

## Licensing

The repository still has **no open-source licence file**, which is a submission blocker. A proposed
MIT licence is prepared at `LICENSE.proposed` but has deliberately **not** been applied, because
granting irrevocable rights over the owner's pre-existing work requires the owner's explicit
authorisation. See `LICENSE_REVIEW.md`.
