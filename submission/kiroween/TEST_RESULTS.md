# Test results

All commands run from the repository root on `main` (merged from `kiroween-apocalypse-protocol` via PR #1).

## Unit, property and benchmark suites

```
$ pnpm test
 Test Files  9 passed (9)
      Tests  99 passed (99)
   Duration  5.23 s
```

| File | Tests | Covers |
| --- | --- | --- |
| `tests/engine.test.ts` | 12 | Greedy allocation invariants, crisis injection, imports (pre-existing) |
| `tests/integration.test.ts` | 6 | PostgreSQL persistence, governance, concurrency, branching (pre-existing) |
| `tests/ollama.test.ts` | 6 | Local model setup helper (pre-existing) |
| `tests/session-ai.test.ts` | 5 | Session-only key handling (pre-existing) |
| `tests/benchmarks.test.ts` | 12 | Mathematical validation against independently derived answers |
| `tests/optimizer.test.ts` | 25 | Solver status, 8 objectives, limits, tampering refusal, adversarial boundary |
| `tests/rehearsal.test.ts` | 16 | 24 crises, 8 missions, 3 difficulties, cascade, Monte Carlo |
| `tests/properties.test.ts` | 11 | fast-check invariants over generated snapshots |
| `tests/performance.test.ts` | 3 | Measured runtimes, written to `.tmp/performance.json` |

Before this work: 32 tests in 4 files. After: **99 tests in 9 files.**

## Property-based testing

```
$ FC_RUNS=1500 pnpm vitest run tests/properties.test.ts
 Test Files  1 passed (1)
      Tests  11 passed (11)
   Duration  4.11 s
```

~14,000 generated cases. The suite requests 1,500 cases per randomized property.

Invariants asserted over randomly generated operational networks:

1. Every physical, capacity, deadline and budget constraint holds in any produced plan.
2. Inventory and supplier capacity never go negative, and stock is conserved exactly.
3. Allocation is deterministic and never mutates the snapshot it was given.
4. The successor state is schema-valid and fulfilment accounting balances.
5. No sequence of plan applications can over-deliver an order.
6. A disrupted branch never mutates its parent.
7. Reported metrics always survive independent recomputation.
8. A seed and sample index reproduce a trajectory exactly.
9. The daily cash ledger reconciles to the cent; receivables equal revenue minus collections.
10. Risk statistics stay ordered and CVaR never falls below VaR.
11. Out-of-bounds uncertainty and unsupported sample counts are refused.

## Type checking

```
$ pnpm typecheck
(clean - no diagnostics)
```

Strict mode with `exactOptionalPropertyTypes`. Four pre-existing errors were fixed to reach this.

## Builds

```
$ pnpm build            # Agent-Native / Nitro -> .output   : Build complete.
$ pnpm build:pages      # static browser edition -> dist-pages : built in 1.28 s
$ pnpm build:pages:root # root-hosted static bundle (/)       : built in 1.28 s
```

Both succeed. Neither did at the start of this work.

## Dependency audit

On December 4 the locked production graph had two critical advisories. Updating Better Auth and its Drizzle adapter to 1.7.29 and cross-spawn to 7.1.2 reduced the production audit to 0 critical, 33 high, 18 moderate and 2 low. An audit counts package advisories. Runtime reachability of the remaining findings has not been established.

## Browser end-to-end

Run against the real static build served from `dist-pages`, headless Chromium:

```
$ pnpm build:pages
$ pnpm exec playwright test --config playwright.pages.config.ts

  ok  1 tests/pages/apocalypse.spec.ts > landing page loads and offers no-key entry (657ms)
  ok  2 tests/pages/apocalypse.spec.ts > Strategy lab solves a real integer program and reports honest solver evidence (9.4s)
  ok  3 tests/pages/apocalypse.spec.ts > sensitivity sweep re-solves every perturbation (28.7s)
  ok  4 tests/pages/apocalypse.spec.ts > cascade replay, Monte Carlo, financial war room and council all compute (1.7s)
  ok  5 tests/pages/apocalypse.spec.ts > mobile layout does not overflow on the new screens (2.3s)
  ok  6 tests/pages/apocalypse.spec.ts > a mobile user can open the survival lab, cancel a large run and run again (1.3s)
  ok  7 tests/pages/byok.spec.ts > BYOK: verified start, direct analysis, no saved keys, disconnect, and refresh (1.4s)
  ok  8 tests/pages/byok.spec.ts > rejected keys are safe, provider changes clear keys, and cancel never starts a service (580ms)
  ok  9 tests/pages/demo.spec.ts > Pages demo: crisis, approval, execution, branch, import, reload and setup (2.4s)
  ok 10 tests/pages/demo.spec.ts > Pages workspace persists in IndexedDB and survives reload (543ms)

  10 passed (52.3s)
```

`tests/pages/apocalypse.spec.ts` covers the Apocalypse Protocol screens and verifies against the real static build with no backend and no API key:

1. Landing page loads with no page errors and no failed requests.
2. Guest workspace opens with no sign-up.
3. A mission starts and crisis injection updates the digital twin.
4. Every JavaScript, CSS, WebAssembly (`.wasm`), and Web Worker script loads with HTTP 200 (zero >=400 failures).
5. The HiGHS integer program solves **in the browser**, reporting `OPTIMAL`, gap `0.0000%`, 6,870 decision variables, 487 constraints, residual `0.00e+0`, and independent re-verification `Passed`, followed by human approval and simulated execution (`INTERNAL EXECUTION VERIFIED`).
6. The claim line matches the status exactly — "Proven optimal" appears only when proven.
7. The benchmark table carries the exact row alongside no-intervention and all three heuristics, with well-formed signed deltas.
8. The sensitivity sweep re-solves all eight perturbations.
9. Cascade replay steps the timeline and updates the inspected day; Monte Carlo completes in a Web Worker with sample count, seed, conditional survival, and CVaR 95%.
10. The financial war room renders the statement and cash waterfall; WARDEN reports a **$0.00** cash-reconciliation discrepancy; Mission debrief resolves to achieved or missed.
11. Plans approve/execute and persist in IndexedDB across reload, futures fork in isolation, CSV import validates references/quantities, reports export as CSV, and no screen overflows at a 390px mobile viewport.

## Full-application end-to-end

Run against the live Agent-Native server (`pnpm dev` on `http://localhost:8080`) with local PGlite:

```
$ pnpm test:e2e

  ok 1 tests/e2e/journeys.spec.ts > guest crisis -> real plans -> human approval -> execute -> report, reload, branch and CSV import (42.4s)
  ok 2 tests/e2e/journeys.spec.ts > HTTP action boundary rejects unapproved plans and cross-workspace reads (434ms)
  ok 3 tests/e2e/rehearsal.spec.ts > a guest can rehearse a compound crisis and execute a verified integer plan (24.4s)

  3 passed (1.1m)
```

Screenshots captured from these runs are in `docs/screenshots/` and were visually inspected; see
`LIMITATIONS.md` for what inspection found.
