# Project description

## What it is

An interactive business crisis simulator and decision-intelligence platform. You take an operational
network - suppliers, warehouses, routes, demand zones, orders, cash - and deliberately break it.
The system propagates the damage through operations and into the financial statements, then uses a
real mixed-integer solver to compute the best recovery available under your constraints, and a
Monte Carlo engine to tell you how that plan behaves across thousands of uncertain futures.

## The eight engines

**Apocalypse engine.** A deterministic, day-ordered cascade simulator over a directed operational
graph. Twenty-four configurable disruptions across supplier, logistics, infrastructure, demand,
financial and external categories, each with severity, start day, duration, occurrence probability,
daily recovery rate, affected entity and correlation group. Severities compose multiplicatively, so
any number of simultaneous crises stays physically bounded. Liquidity feeds back into later
procurement through state rather than recursion, so the feedback loop is real but always
terminates. Every changed node is recorded with its cause and effect in a cascade inspector.

**Optimization engine.** HiGHS 1.16 compiled to WebAssembly, solving a time-indexed integer program
with one column per (order, route, departure day). Eight selectable objectives. Constraints cover
stock conservation, supplier release limits, per-day route and warehouse capacity, storage headroom,
deadlines, horizon, a minimum service floor and a spend ceiling of min(budget, cash - reserve).
Real solver status is surfaced - Optimal, Feasible, Infeasible, Unbounded, Time limit, Error - with
objective value, MIP gap, row residual, variable and constraint counts and binding constraints. The
original greedy allocator is retained as both fallback and benchmark.

**Monte Carlo engine.** Uniform, triangular, truncated normal, truncated lognormal, Bernoulli and
categorical distributions over demand, procurement cost, fuel, supplier delay, transport delay,
downtime, recovery duration, payment timing and cancellation. 100 to 10,000 samples in a Web Worker
with progress and cancellation. Reports percentiles, Value at Risk, Conditional Value at Risk,
expected loss, and a model-conditional survival probability - explicitly labelled as conditional,
never as a calibrated forecast.

**Financial survival engine.** Integer-cent accounting tying every operational event to a cash
movement. Revenue recognition is separate from collection through a dated receivables ledger.
Penalties accrue on overdue unit-days; interest accrues only on negative balances. The daily
identity reconciles to **zero cents** across all eight missions.

**Digital twin.** An interactive dependency graph with node inspection, exact directed Brandes
betweenness centrality, inbound concentration (a Herfindahl-style capacity share), degree, and
live disruption highlighting. Graph metrics are labelled as heuristic indicators of operational
importance, not as proof of criticality.

**Crisis intelligence council.** Six deterministic specialists - SENTINEL, TACTICIAN, ORACLE,
TREASURER, WARDEN, COMMANDER - each computing findings from live model state. WARDEN independently
recomputes the daily cash identity and reports the maximum discrepancy, so its panel is a live
assertion rather than prose. Model-backed chat is optional and visibly separate; no simulated
conversation is ever rendered as if a model produced it.

**Playable missions.** Eight reproducible scenarios from Operation Blackout to Apocalypse Protocol,
at three difficulties that change real model parameters - opening cash, service floor, collection
lag, crisis severity, duration and recovery rate - not labels.

**Data hangar.** CSV and JSON import with schema mapping, referential integrity checks, duplicate
detection, unit validation, transactional import with rollback, and spreadsheet formula
neutralisation on both import and export.

## Governance

Approval and execution are separate human steps. No agent may approve a plan. Plans are
revision-bound; a stale approval is refused. A stored plan is re-derived from the snapshot and
compared before it is applied. Execution is idempotent. Everything happens inside the simulation:
no real purchase order, payment or shipment is ever issued.

## Honesty constraints held throughout

The word "optimal" appears only where HiGHS proved optimality. Every displayed number traces to a
model calculation. Where the exact optimizer looks worse than the heuristic on a secondary metric,
the benchmark table shows it and the documentation explains why.
