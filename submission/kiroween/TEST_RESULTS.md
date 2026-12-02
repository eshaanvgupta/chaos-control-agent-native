# Test results

All commands run from the repository root on branch `kiroween-apocalypse-protocol`.

## Unit, property and benchmark suites

```
$ pnpm test
 Test Files  9 passed (9)
      Tests  99 passed (99)
   Duration  ~4.0 s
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
   Duration  5.30 s
```

~14,000 generated cases. Default is 500 runs per property; `FC_RUNS` overrides it.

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
$ pnpm build        # Agent-Native / Nitro -> .output   : Build complete.
$ pnpm build:pages  # static browser edition -> dist-pages : built in 1.43 s
```

Both succeed. Neither did at the start of this work.

## Dependency audit

```
$ pnpm audit
58 advisories: 4 low | 18 moderate | 32 high | 4 critical
```

Every advisory is in a transitive dependency of the Agent-Native framework or of development
tooling (`node-pty > node-gyp > tar`, `oxfmt > tinypool`, `@agent-native/core > better-auth`,
`@modelcontextprotocol/client > cross-spawn`). None is a direct dependency of this project, and
resolving them requires upstream framework releases rather than a change here. Taking a breaking
major upgrade of the framework to silence them was rejected as a worse trade.

**Verified not to reach users of the static edition.** Grepping the built bundle for each
vulnerable package returns zero matches:

```
better-auth -> 0 files   node-pty  -> 0 files   cross-spawn -> 0 files
tinypool    -> 0 files   postgres  -> 0 files   drizzle     -> 0 files
```

## Browser end-to-end

Run against the real static build served from `dist-pages`, headless Chromium:

```
$ pnpm build:pages && pnpm preview:pages
$ pnpm exec playwright test --config playwright.pages.config.ts

  ok 1 apocalypse.spec.ts > landing page loads and offers no-key entry (1.2s)
  ok 2 apocalypse.spec.ts > Strategy lab solves a real integer program and reports honest solver evidence (12.8s)
  ok 3 apocalypse.spec.ts > sensitivity sweep re-solves every perturbation (35.0s)
  ok 4 apocalypse.spec.ts > cascade replay, Monte Carlo, financial war room and council all compute (1.9s)
  ok 5 apocalypse.spec.ts > mobile layout does not overflow on the new screens (2.5s)
  ok 6 byok.spec.ts > BYOK: verified start, direct analysis, no saved keys, disconnect, refresh (1.6s)
  ok 7 byok.spec.ts > rejected keys are safe, provider changes clear keys, cancel never starts (0.6s)
  ok 8 demo.spec.ts > Pages demo: crisis, approval, execution, branch, import, reload and setup (3.0s)
  ok 9 demo.spec.ts > Pages workspace persists in IndexedDB and survives reload (0.7s)

  9 passed (1.0m)
```

`tests/pages/apocalypse.spec.ts` was written for this submission and covers the new screens. What
the nine specs verify between them, against the real browser build with no backend:

1. Landing page loads with no page errors and no failed requests.
2. Guest workspace opens with no sign-up.
3. A mission starts.
4. A crisis is injected and the digital twin updates.
5. The HiGHS integer program solves **in the browser**, reporting `OPTIMAL`, gap 0.0000%, 6,870
   decision variables, 487 constraints, residual `0.00e+0` and independent re-verification `Passed`.
6. The claim line matches the status exactly - "Proven optimal" appears only when proven.
7. The benchmark table carries the exact row alongside no-intervention and all three heuristics.
8. The comparison sentence is a well-formed signed delta (a regression guard for a real bug found
   by inspecting a screenshot: it had rendered `+-67.5 pp`).
9. The sensitivity sweep re-solves all eight perturbations.
10. Cascade replay steps the timeline and the inspected day changes.
11. Monte Carlo completes in a Web Worker and shows its sample count and seed.
12. Conditional survival and CVaR 95% are reported.
13. The financial war room renders the statement and the cash waterfall.
14. WARDEN reports a **$0.00** cash-reconciliation discrepancy.
15. The mission debrief resolves to achieved or missed.
16. A plan is approved and executed, and execution survives a reload.
17. A future is forked and remains isolated.
18. CSV import validates references and quantities and creates a workspace.
19. A report exports as CSV.
20. The workspace persists in IndexedDB and survives a reload.
21. No screen overflows horizontally at a 390px viewport.

The repository also carries `tests/e2e/journeys.spec.ts` for the full server application. It was
not run in this session, because it requires the Agent-Native dev server and a database.

Screenshots captured from these runs are in `docs/screenshots/` and were visually inspected; see
`LIMITATIONS.md` for what inspection found.
