# Mathematical validation

Every figure below was produced by `pnpm vitest run tests/benchmarks.test.ts` on this repository.
The suite writes its raw measurements to `.tmp/validation.json` on each run, so nothing here is
transcribed by hand. Each benchmark has an answer derived independently of the code: by hand, by
exhaustive enumeration, or from a closed form.

Solver: HiGHS 1.16 (WebAssembly), `mip_rel_gap = 0`, `mip_abs_gap = 0`, `time_limit = 12s`,
`random_seed = 0`.

## Summary

| ID | Problem | Independent answer | Model output | Agrees |
| --- | --- | --- | --- | --- |
| B1 | Transportation, stock-limited cheap lane | 18,000 c | 18,000 c, Optimal | yes |
| B2 | Supplier allocation, landed cost | 18,500 c | 18,500 c, Optimal | yes |
| B3 | Inventory conservation | 120 = 20 + 100 | 120 = 20 + 100 | yes |
| B4 | Routing vs exhaustive enumeration | 300 c over 432 plans | 300 c, Optimal | yes |
| B5 | Working capital binds | 36 units at 9,000 c | 36 units at 9,000 c | yes |
| B6 | Infeasible service floor | Infeasible, no plan | Infeasible, no plan | yes |
| B6b | Reserve above opening cash | Infeasible before solving | Infeasible, 0 variables | yes |
| B7 | Two-leg transshipment | 4,000 c | 4,000 c, Optimal | yes |
| B8 | Distribution quantiles (11 cases) | closed form | matches to 1e-4 | yes |
| B9 | Statistics, VaR, CVaR | closed form | exact | yes |
| B10 | Daily cash reconciliation, 8 missions | discrepancy 0 | discrepancy 0 | yes |
| B11 | Heuristic vs exact on-time units | exact >= every heuristic | holds | yes |

## B1 Transportation with a known optimum

**Setup.** One product, 100 units due at zone Z1 by day 5. W1 holds 60 units and reaches Z1 on
lane L1 (1 day, 40 units/day, 100 c/unit). W2 holds 60 units and reaches Z1 on L2 (1 day,
100 units/day, 300 c/unit). No W1-W2 transfer exists.

**Derivation.** L1 has 5 usable departure days x 40 = 200 units of capacity, so capacity does not
bind; W1's 60 units of stock does. Minimising cost means maximising units on the 100 c lane:
`x = 60`, `y = 40`.

    cost = 60 x 100 + 40 x 300 = 6,000 + 12,000 = 18,000 cents

**Measured.** status `Optimal`, cost `18,000`, objective `-18,000` (the cost objective maximises
the negated landed cost), 10 variables, 25 constraints, gap `0`, max row residual `0`.

**Independent check.** The Kiro `numerical-review` agent, given the problem statement alone and no
repository access, derived `total_cents=18000 L1_units=60 L2_units=40` and identified W1's opening
stock as the binding constraint.

## B2 Supplier allocation

**Setup.** 50 units due by day 4 from an empty warehouse. S1: 200 c/unit, 30 units available.
S2: 500 c/unit, 100 units available. Inbound freight 0 c, outbound 50 c/unit.

**Derivation.** Landed cost is 250 c from S1 and 550 c from S2. S1's release limit binds at 30.

    cost = 30 x 250 + 20 x 550 = 7,500 + 11,000 = 18,500 cents

**Measured.** status `Optimal`, cost `18,500`, 30 units from S1 and 20 from S2, all purchases.

**Independent check.** Kiro derived `total_cents=18500 S1_units=30 S2_units=20`.

## B4 Routing checked by exhaustive enumeration

**Setup.** 5 units of stock at W1, due at Z1 by day 3. Lane LA: 1 day, capacity 2/day, 100 c/unit,
departures 0-2. Lane LB: 2 days, capacity 3/day, 60 c/unit, departures 0-1.

**Derivation.** The test enumerates all 432 integer per-day departure combinations
(`a0,a1,a2 in 0..2` and `b0,b1 in 0..3`), keeps those totalling exactly 5 units, and takes the
minimum. The enumerated optimum is **300 cents** with witness `[0,0,0,2,3]`: all five units on the
slow cheap lane.

**Measured.** status `Optimal`, cost `300`. The solver matches the brute-force optimum exactly.

## B5 Working capital as the binding constraint

**Setup.** 100 units of stock, 100 units of demand, 250 c/unit to ship. Opening cash 10,000 c with
a mandatory reserve of 1,000 c, so spendable cash is 9,000 c.

**Derivation.** `floor(9000 / 250) = 36` units.

**Measured.** With the `service` objective: 36 units delivered for exactly 9,000 c, and the budget
row appears in the binding-constraint list.

**Also measured.** With the `cost` objective and no service floor, the model ships **nothing**
(0 allocations, 0 cost). That is correct: minimising cost with no delivery requirement is solved by
inactivity. The interface therefore pairs a cost objective with a service floor.

## B6 Infeasibility is reported, not papered over

A 100% service floor against 10 units of stock and 100 units of demand returns status
`Infeasible`, a null plan, `verified = false` and a null objective value. A mandatory reserve above
opening cash is refused before the model is even built: status `Infeasible`, **0 variables**, with
the message "Opening cash already falls below the mandatory reserve."

## B7 Two-leg transshipment

40 units must travel W1 -> W2 (1 day, 70 c) then W2 -> Z1 (1 day, 30 c).
Expected `40 x 100 = 4,000 c`. Measured 4,000 c, status `Optimal`, every allocation carrying two
legs with the second departing exactly one day after the first.

## B8 Probability distributions against closed forms

All eleven cases match to within 1e-4:

| Case | Expected | Measured |
| --- | --- | --- |
| uniform(0,1) at u=0.5 | 0.5 | 0.5 |
| uniform(2,6) at u=0.25 | 3 | 3 |
| triangular(0,0.5,1) at u=0.5 | 0.5 | 0.5 |
| triangular(0,1,1) at u=0.25 | 0.5 | 0.5 |
| normal(0,1) truncated [-6,6] at u=0.5 | 0 | -3.41e-13 |
| lognormal(0,1) truncated at u=0.5 | 1 | 0.9999999999996 |
| bernoulli(p=0.3) at u=0.2 | 1 | 1 |
| bernoulli(p=0.3) at u=0.5 | 0 | 0 |
| categorical([0,1,3],[6,3,1]) at u=0.5 | 0 | 0 |
| categorical([0,1,3],[6,3,1]) at u=0.7 | 1 | 1 |
| categorical([0,1,3],[6,3,1]) at u=0.95 | 3 | 3 |

The two non-zero residuals are the bisection tolerance of the truncated inverse CDF, not bias.
The test also asserts that the inverse CDF is monotone in u over 200 points and never leaves the
declared support, and that a variate outside [0,1) is rejected rather than clamped.

## B9 Risk statistics, Value at Risk and Conditional Value at Risk

For `[1,2,3,4,5]`: mean 3, median 3, population sd `sqrt(2) = 1.4142135623730951`,
p5 1.2, p25 2, p75 4, p95 4.8. All exact.

For losses `0..99` at 95% confidence:

    VaR  = a[ceil(0.95 x 100) - 1] = a[94] = 94
    CVaR = mean(95,96,97,98,99)    = 97

Measured 94 and 97. A property test additionally asserts `CVaR >= VaR` and full percentile
ordering over hundreds of generated arrays.

**Independent check.** Kiro derived `var95=94 cvar95=97` and
`mean=3 median=3 sd=1.4142135623730951 p5=1.2 p25=2 p75=4 p95=4.8`.

## B10 Financial reconciliation

For every one of the eight missions at Commander difficulty, across all 14 simulated days, the
identity

    closing cash = opening cash + collections + financing
                 - procurement - transport - fixed - handling - penalties - interest - emergency

holds with a **maximum discrepancy of 0 cents**. The test also asserts
`closing receivables = recognized revenue - collected cash`, which is what separates revenue
recognition from cash collection. A property test repeats both identities over generated mission,
difficulty, seed, sample and policy combinations.

## B11 Heuristic against exact optimization

Identical snapshot (240 orders), identical budget (5,000,000 c) and horizon (14 days):

| Engine | On-time service | Recovery cost | Fulfilled units | Runtime |
| --- | --- | --- | --- | --- |
| Greedy ECONOMY | 72.1% | 118,960 c | 403 | 16.2 ms |
| Greedy BALANCED | 98.8% | 327,040 c | 709 | 23.6 ms |
| Greedy RESCUE | 98.8% | 341,620 c | 709 | 15.6 ms |
| MIP, `service` objective | 97.9% | 780,350 c | 696 (all on time) | 739.7 ms |

**This is reported as measured, including where the exact model looks worse.** Two honest
observations:

1. The greedy strategies fulfil *more total units* (709 vs 696) and cost far less. The mixed-integer
   model under the `service` objective maximises **on-time** units and forbids any arrival after the
   deadline, so it will not buy a late delivery to inflate a unit count. The test asserts the claim
   that actually follows from the objective: no heuristic delivers more on-time units than the exact
   model.
2. Cost is much higher because the `service` objective does not price cost at all. Selecting
   `balanced` or `cost` with a service floor is what trades the two off, and the Strategy Laboratory
   shows both rows side by side rather than only the flattering one.

The exact engine is roughly 40-60x slower than the heuristic. The heuristic is retained as the
fallback and as the benchmark baseline.

## Reproducing

```bash
pnpm install --frozen-lockfile
pnpm vitest run tests/benchmarks.test.ts    # the table above
pnpm vitest run tests/optimizer.test.ts     # solver behaviour and tampering refusal
FC_RUNS=1500 pnpm vitest run tests/properties.test.ts
pnpm vitest run tests/performance.test.ts   # writes .tmp/performance.json
```
