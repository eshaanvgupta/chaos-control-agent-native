# Measured performance

All numbers below were produced by `pnpm vitest run tests/performance.test.ts`, which writes
`.tmp/performance.json`. They describe one machine (Windows 11, Node 24, this repository's
lockfile) and are reported as observations, not as targets or guarantees. No Lighthouse score or
scalability claim is made anywhere in this project.

Dataset: the seeded demonstration business - 18 SKUs, 3 warehouses, 4 suppliers, 240 order lines.

## Deterministic greedy allocation

| Strategy | Runtime | Allocation lines | On-time service |
| --- | --- | --- | --- |
| ECONOMY | 23.4 ms | 200 | 72.1% |
| BALANCED | 21.4 ms | 268 | 98.8% |
| RESCUE | 14.0 ms | 268 | 98.8% |

## Mixed-integer optimization (HiGHS WebAssembly)

Model size is identical across objectives: **6,870 integer decision variables, 487 constraints**.
Every run below reported MIP gap `0`.

| Objective | Status | Solver time (Node) | Allocation lines | On-time service |
| --- | --- | --- | --- | --- |
| balanced | Optimal | 589.3 ms | 259 | 98.3% |
| cost | Optimal | 53.6 ms | 0 | 0% |
| service | Optimal | 514.8 ms | 253 | 97.9% |
| profit | Optimal | 333.8 ms | 258 | 98.3% |

### The browser is roughly 13x slower than Node on the same model

Measured in headless Chromium against the static build, same 240-order dataset, `balanced`
objective: **9,672.9 ms**, status `Optimal`, gap `0.0000%`, residual `0.00e+0`, 237 allocation
lines, independent re-verification `Passed`.

The solver time limit is therefore **12 seconds**, not 4. At a 4-second limit the browser returned
a feasible incumbent and correctly reported `Time limit reached`; the honest status was right, but
the product is far more convincing when the solver can finish the proof. The client-side worker
timeout remains 30 seconds, so the work is still bounded. This difference between editions is real
and is reported rather than averaged away.

The `cost` row solves in a tenth of the time and ships nothing because it was run with no service
floor; minimising cost with no delivery requirement is solved by inactivity. It is included rather
than hidden because it is the honest measurement of that configuration.

## Cascade engine

A single 14-day trajectory over the full dataset: **3.6 ms**.

## Monte Carlo

| Samples | Total | Per sample |
| --- | --- | --- |
| 100 | 19.5 ms | 0.195 ms |
| 500 | 41.8 ms | 0.084 ms |
| 1,000 | 81.1 ms | 0.081 ms |
| 5,000 | 393.7 ms | 0.079 ms |

Cost is close to linear in the sample count, and per-sample cost *falls* as the fixed preparation
step amortises. The test asserts that per-sample cost at 5,000 stays within 6x of the 100-sample
figure, so a future regression into superlinear behaviour fails the build.

10,000 samples is offered in the interface and runs in a Web Worker with progress and cancellation;
the automated measurement stops at 5,000 to keep the suite fast.

## Static browser bundle

`pnpm build:pages`, built in 1.28 s. Total `dist-pages` ~5.18 MB.

| Asset | Raw | Gzip |
| --- | --- | --- |
| HiGHS solver WebAssembly | 3,985.9 kB | 1,374.5 kB |
| Entry JavaScript | 593.1 kB | 183.6 kB |
| Rehearsal chunk (lazy) | 56.0 kB | 17.7 kB |
| Optimizer panel chunk (lazy) | 15.2 kB | 4.9 kB |
| Monte Carlo worker (lazy) | 110.3 kB | - |
| Solver worker (lazy) | 201.2 kB | - |

The solver WebAssembly and both workers are lazy chunks: they are not in the entry path, so the
landing page and mission selection load without them.

## What is responsive and what blocks

- Monte Carlo runs in a Web Worker with progress reporting and real cancellation. The interface
  stays interactive.
- The mixed-integer solve also runs in a Web Worker in the browser edition, with a 30-second client
  timeout and a 12-second solver time limit.
- Three policy trajectories are recomputed synchronously when scenario assumptions change. At 3.6 ms
  each this is imperceptible on the seeded dataset, but it is main-thread work and would need to
  move to a worker for a substantially larger import.
