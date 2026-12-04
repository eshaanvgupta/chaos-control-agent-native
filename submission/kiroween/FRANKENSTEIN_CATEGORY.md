# Why this is a Frankenstein project

The Frankenstein category asks for parts that do not belong together. This project sutures together
six disciplines that normally live in different industries, different buildings and different
budgets.

| Part | Where it normally lives | What it does here |
| --- | --- | --- |
| Game engine interaction model | Entertainment software | Mission briefings, difficulty presets, a scrubbable replay timeline with play/pause/step/rewind, scoring, a debrief screen |
| Mixed-integer programming | Operations research, airline and logistics planning | HiGHS WASM solving a time-indexed recovery program with 6,870 integer variables |
| Monte Carlo risk simulation | Quantitative finance, actuarial science | 10,000 seeded futures with VaR and Conditional VaR |
| Double-entry financial modelling | Corporate treasury and accounting | Integer-cent ledger reconciling to zero across every mission |
| Network science | Academic graph theory | Exact directed Brandes betweenness and capacity concentration over the supply graph |
| Supply chain digital twin | Enterprise resilience software | The operational graph everything else runs on |

## Why the stitching is the point, not decoration

Each organ feeds the next, and the seams are where the value is:

- The **cascade engine** produces the damaged state that the **optimizer** must recover from. The
  optimizer is not solving a textbook problem; it is solving the wreckage the game produced.
- The **optimizer's** plan is scored by the **financial engine**, so an operationally clever plan
  that destroys liquidity is visibly bad rather than quietly bad.
- The **Monte Carlo engine** takes the recovery policy and asks whether it survives uncertainty,
  turning a single deterministic answer into a distribution with a tail.
- **Network science** explains *why* the cascade spread the way it did, by naming the node the
  shortest paths actually run through.
- The **game layer** is what makes an operations research model something a CFO will sit in front
  of for twenty minutes. A solver status line is not a product; a mission you can lose is.

## The monster is alive

The join is load-bearing and tested, not cosmetic. The financial identity reconciles to zero cents
across all eight missions. The solver's output is independently re-derived against the physical
model before a human may approve it. A disruption injected in the game layer measurably moves the
cash balance in the accounting layer. Three benchmark results were confirmed by a Kiro agent that
was denied access to the source code.

It is a strategy game bolted to a solver bolted to a general ledger, and the bolts hold.
