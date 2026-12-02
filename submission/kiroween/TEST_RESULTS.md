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

Playwright specs exist at `tests/e2e/journeys.spec.ts`, `tests/pages/demo.spec.ts` and
`tests/pages/byok.spec.ts`. **These were not executed in the Kiroween session** because the
Playwright browser binaries are not installed in this environment. This is stated plainly rather
than reported as a pass. To run them:

```bash
pnpm exec playwright install chromium
pnpm test:e2e
```

See `LIMITATIONS.md`.
