# CHAOS//CONTROL: APOCALYPSE PROTOCOL

**Don't predict the apocalypse. Rehearse it.**

*Every business has a breaking point. Find yours before reality does.*

A playable business crisis simulator with real operations research underneath. Break your own
supply chain on purpose, watch the damage cascade into the bank balance, then let a mixed-integer
solver prove the cheapest way out - and tell you honestly when there isn't one.

Repository: https://github.com/eshaanvgupta/chaos-control-agent-native
Browser demo (November 2026 Builder.io build, preserved untouched): https://eshaanvgupta.github.io/chaos-control-agent-native/
Demo walkthrough video (local MP4): [`submission/kiroween/media/kiroween-demo.mp4`](submission/kiroween/media/kiroween-demo.mp4) ([captions](submission/kiroween/media/kiroween-demo.srt))

> **Disclosure.** This is an evolution of CHAOS//CONTROL, built in November 2026 for the Builder.io
> Agent-Native Hackathon, from baseline commit `fe70f15`. The Kiroween 2026 work was developed on
> `kiroween-apocalypse-protocol` and merged into `main` via PR #1 (`2e2f54c`). The `gh-pages`
> public deployment above still serves the November build untouched.
> See [`submission/kiroween/DEVELOPMENT_DISCLOSURE.md`](submission/kiroween/DEVELOPMENT_DISCLOSURE.md).

![Command center](docs/screenshots/command-center.png)

> Screenshots in this guide and the [screenshots directory](docs/screenshots/) come from the application running on localhost.

## The problem

Disruption does not arrive one failure at a time. A supplier misses a release, inventory thins,
fulfilment slips, revenue defers, penalties accrue, emergency sourcing raises cost, liquidity
drains, and the next purchase order cannot be placed. Dashboards describe the present. They cannot
tell you how many days of cash remain, which supplier is actually load-bearing, or which recovery
plan minimises the loss.

## The solution

Eight engines sharing one simulation:

| Engine | What it does |
| --- | --- |
| **Apocalypse** | 24 configurable crises across 6 categories, cascading through a directed operational graph with liquidity feedback and a full cause-and-effect trace |
| **Optimization** | HiGHS 1.16 WebAssembly solving a time-indexed integer program, 8 objectives, real solver status, independently re-verified before approval |
| **Monte Carlo** | 100-10,000 seeded futures over 6 distribution families, with VaR, Conditional VaR and percentile fans |
| **Financial survival** | Integer-cent ledger separating revenue recognition from collection; reconciles to **0 cents** across all 8 missions |
| **Digital twin** | Interactive dependency graph with exact directed Brandes betweenness and capacity concentration |
| **Intelligence council** | Six deterministic specialists computing from live model state |
| **Missions** | 8 scenarios x 3 difficulties that change real model parameters, not labels |
| **Data hangar** | CSV/JSON import with validation, referential integrity and formula-injection defence |

## Quick start - no backend, no API key

```sh
git clone https://github.com/eshaanvgupta/chaos-control-agent-native.git
cd chaos-control-agent-native
pnpm install --frozen-lockfile
pnpm build:pages
pnpm preview:pages --port 4174 --strictPort
# http://127.0.0.1:4174/chaos-control-agent-native/
```

For separate root-path static hosting (`/`), run `pnpm build:pages:root`. See [`docs/GITHUB_PAGES.md`](docs/GITHUB_PAGES.md).

Everything numerical works in the browser: missions, crisis injection, the integer solver, Monte
Carlo, the financial model, branching, approvals, simulated execution, import, export and reports.

### Full local application

```sh
pnpm dev        # http://localhost:8080
```

Adds PostgreSQL (PGlite), authentication, the server agent runtime and the Agent-Native console.
Node 22.22+ and pnpm 10.29.1. No API key is required for any numerical feature.

Full instructions: [`submission/kiroween/INSTALLATION.md`](submission/kiroween/INSTALLATION.md).
Five-minute tour: [`submission/kiroween/JUDGE_QUICKSTART.md`](submission/kiroween/JUDGE_QUICKSTART.md).

## Architecture

One domain layer in `lib/`, imported unchanged by both editions. The browser build aliases the
framework's action hooks to an IndexedDB store, so there is no second copy of the engine to drift.

```
lib/            model, engine, optimizer*, rehearsal/   (pure domain, no UI or server imports)
app/            shared React interface, used by both editions
server/ actions/ Agent-Native actions, PostgreSQL, Node solver runtime
pages/          static edition: IndexedDB store, Web Worker solver
.kiro/          6 specifications, 10 steering documents, 2 agents, hooks
```

Details: [`submission/kiroween/TECHNICAL_ARCHITECTURE.md`](submission/kiroween/TECHNICAL_ARCHITECTURE.md),
[`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Mathematical methods

A time-indexed integer program with one column per (order, route, departure day), solved by HiGHS.
Constraints cover stock conservation, supplier release limits, per-day route and warehouse
capacity, storage headroom, deadlines, horizon, a service floor and a spend ceiling of
min(budget, cash - reserve). Weighted goal programming normalises across units before combining.

Because the model has integer decisions, classical LP shadow prices are deliberately **not**
reported. Sensitivity perturbs one input and re-solves the whole program.

Monte Carlo uses inverse-CDF sampling over uniform, triangular, truncated normal, truncated
lognormal, Bernoulli and categorical distributions, with a per-sample seeded stream.

Full derivations: [`docs/MATHEMATICAL_VALIDATION.md`](docs/MATHEMATICAL_VALIDATION.md).

## Verified results

| Benchmark | Independent answer | Model output |
| --- | --- | --- |
| Transportation | 18,000 c (by hand, confirmed by Kiro) | 18,000 c, Optimal |
| Supplier allocation | 18,500 c (by hand, confirmed by Kiro) | 18,500 c, Optimal |
| Routing | 300 c (exhaustive enumeration, 432 plans) | 300 c, Optimal |
| VaR / CVaR at 95% | 94 / 97 (closed form, confirmed by Kiro) | 94 / 97 |
| Daily cash identity, 8 missions | 0 c discrepancy | 0 c |

Solver on the seeded 240-order dataset (Node): **Optimal**, 6,870 integer variables, 487 constraints, MIP
gap 0, maximum row residual 0, independent re-verification passed, 589.3 ms solver runtime (`balanced`), 739.7 ms (`service`).

Measured timings and bundle sizes: [`docs/PERFORMANCE.md`](docs/PERFORMANCE.md). No Lighthouse
score or scalability projection is claimed anywhere in this project.

## Kiro usage

`kiro-cli 3.8.1`, installed and authenticated. Six specifications, ten steering documents, and
hooks whose valid event names were established by a control experiment rather than assumed. Kiro
independently verified three benchmark families **with no access to the source code**, and a
read-only review agent found a real weakness in the plan approval gate that was fixed. Kiro wrote
no application code.

[`docs/KIRO_USAGE.md`](docs/KIRO_USAGE.md) ·
[`docs/KIRO_DEVELOPMENT_LOG.md`](docs/KIRO_DEVELOPMENT_LOG.md)

## Security boundaries

Approval and execution are separate human steps; no agent may approve a plan. Plans are
revision-bound and re-derived from the snapshot before they are applied. Execution is idempotent
and affects the internal simulation only - **no real purchase, payment or shipment is ever
issued**. Imported CSV is untrusted data, with formula injection neutralised on import and export.

[`docs/SECURITY.md`](docs/SECURITY.md) · [`.kiro/steering/security.md`](.kiro/steering/security.md)

## Testing

```sh
pnpm typecheck                                                 # strict, clean
pnpm test                                                      # 99 tests in 9 files
FC_RUNS=1500 pnpm vitest run tests/properties.test.ts          # ~14,000 generated cases
pnpm vitest run tests/benchmarks.test.ts                       # mathematical validation
pnpm vitest run tests/performance.test.ts                      # writes .tmp/performance.json
pnpm build && pnpm build:pages                                 # server and static builds
pnpm preview:pages --port 4174 --strictPort
# http://127.0.0.1:4174/chaos-control-agent-native/
pnpm exec playwright test --config playwright.pages.config.ts  # 10 browser tests, all passing
# With pnpm dev running on http://localhost:8080:
pnpm test:e2e                                                  # 3 full-server journeys, all passing
```

## Limitations

The [demo walkthrough](submission/kiroween/media/kiroween-demo.mp4) (and earlier [31-second walkthrough](submission/kiroween/media/local-walkthrough.webm)) shows the functioning application, HiGHS solve, Monte Carlo risk results, financial reconciliation, human approval, and Kiro evidence. Three full-server journeys and ten browser-edition journeys passed on Windows. Routing is
limited to one intermediate warehouse; correlation is per-event occurrence only; corridors are
single-product; no real FX is implied. Survival probability is **model-conditional**, not a
calibrated forecast. All shipped datasets are synthetic.

Full list: [`submission/kiroween/LIMITATIONS.md`](submission/kiroween/LIMITATIONS.md).
Open work: [`TASK_LEDGER.md`](TASK_LEDGER.md).

## Licensing status

**This repository has no licence file, which is an open blocker.** A proposed MIT text is prepared
at [`LICENSE.proposed`](LICENSE.proposed) but deliberately not applied, because licensing grants
irrevocable rights over the author's pre-existing November 2026 work. See
[`submission/kiroween/LICENSE_REVIEW.md`](submission/kiroween/LICENSE_REVIEW.md).

Third-party notices: [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md). Fonts (Bungee, Space
Grotesk, IBM Plex Mono, Inter) are self-hosted under the SIL Open Font License 1.1. HiGHS is MIT.

## Attribution

Original CHAOS//CONTROL built by Eshaan Gupta for the Builder.io Agent-Native Hackathon, November
2026, from the Agent-Native Chat scaffold v0.226.0. Kiroween 2026 evolution developed with Claude
Opus 5 (Claude Code) as the implementation agent and Kiro CLI 3.8.1 as an independent verifier.
