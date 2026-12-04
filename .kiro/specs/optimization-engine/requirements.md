# Optimization engine - requirements

## Purpose
Replace greedy-only recovery allocation with a real mathematical optimizer, while keeping the
greedy allocator as a benchmark and fallback.

## Functional requirements
- R1 The engine SHALL build a time-indexed integer program over sourcing, dated route departures,
  warehouse handling and delivery decisions.
- R2 The engine SHALL support eight user-selectable objectives: balanced, cost, service, profit,
  exposure, backorders, liquidity, risk.
- R3 The engine SHALL enforce stock conservation, supplier release limits, per-day route capacity,
  per-day warehouse handling, storage headroom, order deadlines, the planning horizon, a minimum
  on-time service floor, and a spend ceiling equal to min(budget, cash - reserve).
- R4 The engine SHALL account for allocations already committed on the snapshot so that in-transit
  inventory and reserved capacity are never resold.
- R5 The engine SHALL expose the real solver status: Optimal, Feasible, Infeasible, Unbounded,
  Time limit reached, Solver error.
- R6 The engine SHALL report objective value, runtime, variable and constraint counts, MIP gap,
  maximum row residual and binding constraints where the solver supplies them.
- R7 The engine SHALL independently re-derive the physical schedule from the solver output before a
  plan may be approved, and SHALL refuse the plan if any check fails.
- R8 The engine SHALL offer a controlled perturbation sweep over budget, supplier capacity, route
  capacity, demand, cost, lead time and service target.

## Non-functional requirements
- N1 No paid API key, hosted solver or network call.
- N2 Must run in a browser Web Worker and in Node.
- N3 Monetary values are integer USD cents; quantities are integers.
- N4 A bounded model: refuse datasets beyond the documented decision-variable ceiling.

## Acceptance criteria
- A1 A transportation problem with a hand-calculated optimum returns that exact cost.
- A2 A routing problem small enough to enumerate returns the enumerated optimum.
- A3 An over-constrained problem returns Infeasible and no plan.
- A4 Spend never exceeds min(budget, cash - reserve) in any solve.
- A5 The word "optimal" is never shown for a status HiGHS did not prove optimal.
- A6 Plan-tampering attacks are refused by verification.
