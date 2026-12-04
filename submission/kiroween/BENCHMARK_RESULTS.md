# Benchmark results

Produced by `pnpm vitest run tests/benchmarks.test.ts` and `tests/performance.test.ts`, which write
`.tmp/validation.json` and `.tmp/performance.json`. Full derivations in
`docs/MATHEMATICAL_VALIDATION.md`; full timings in `docs/PERFORMANCE.md`.

## Mathematical validation - 12 of 12 agree

| ID | Problem | Independent answer | Model | Method of independent derivation |
| --- | --- | --- | --- | --- |
| B1 | Transportation | 18,000 c | 18,000 c, Optimal | By hand; confirmed by Kiro |
| B2 | Supplier allocation | 18,500 c | 18,500 c, Optimal | By hand; confirmed by Kiro |
| B3 | Inventory conservation | 120 = 20 + 100 | identical | Accounting identity |
| B4 | Routing | 300 c | 300 c, Optimal | **Exhaustive enumeration of 432 integer plans** |
| B5 | Working capital | 36 units, 9,000 c | identical | By hand |
| B6 | Infeasible service floor | Infeasible | Infeasible, no plan | By construction |
| B6b | Reserve above cash | Infeasible | Infeasible, 0 variables | By construction |
| B7 | Two-leg transshipment | 4,000 c | 4,000 c, Optimal | By hand |
| B8 | 11 distribution quantiles | closed form | matches to 1e-4 | Closed form |
| B9 | Statistics, VaR, CVaR | 94 / 97 | 94 / 97 | Closed form; confirmed by Kiro |
| B10 | Daily cash identity, 8 missions | 0 c discrepancy | 0 c | Accounting identity |
| B11 | Heuristic vs exact | exact >= heuristic on-time | holds | Objective definition |

## Recovery strategy comparison

Identical snapshot (240 orders), identical budget (5,000,000 c), identical 14-day horizon.

| Strategy | On-time service | Recovery cost | Fulfilled units | Runtime |
| --- | --- | --- | --- | --- |
| No intervention | baseline | 0 c | 0 | 0 ms |
| Greedy ECONOMY | 72.1% | 118,960 c | 403 | 16.2 ms |
| Greedy BALANCED | 98.8% | 327,040 c | 709 | 23.6 ms |
| Greedy RESCUE | 98.8% | 341,620 c | 709 | 15.6 ms |
| MIP, `service` objective | 97.9% | 780,350 c | 696, all on time | 739.7 ms |
| MIP, `balanced` objective | 98.3% | - | 259 lines | 589.3 ms |
| MIP, `profit` objective | 98.3% | - | 258 lines | 333.8 ms |

**Reported against our own interest.** The greedy heuristic fulfils more total units (709 vs 696)
and costs less than the exact model under the `service` objective. The reason is that the
mixed-integer model maximises *on-time* units and forbids any arrival past the deadline, so it will
not buy a late delivery to inflate a count, and the `service` objective prices cost at zero. The
assertion that actually follows from the objective - no heuristic delivers more on-time units than
the exact model - is what the test checks, and it holds. Choosing `balanced` or `cost` with a
service floor is what trades the two off.

## Solver characteristics on the seeded dataset

6,870 integer decision variables, 487 constraints, MIP gap 0, maximum row residual 0, independent
re-verification passed on every run.

## Monte Carlo scaling

| Samples | Total | Per sample |
| --- | --- | --- |
| 100 | 19.5 ms | 0.195 ms |
| 500 | 41.8 ms | 0.084 ms |
| 1,000 | 81.1 ms | 0.081 ms |
| 5,000 | 393.7 ms | 0.079 ms |

Close to linear; per-sample cost falls as fixed preparation amortises.

## Static bundle

`dist-pages` ~5.3 MB total, built in 1.28 s. HiGHS WASM 3,985.9 kB (1,374.5 kB gzip) and both
workers are lazy chunks outside the entry path. Entry JavaScript 593.1 kB (183.6 kB gzip).

**No Lighthouse score, scalability projection or performance claim appears anywhere in this
project that was not measured on the machine described in `docs/PERFORMANCE.md`.**
