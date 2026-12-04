# Innovation

## What is genuinely new here

**Operations research you can lose at.** Mixed-integer programming is normally delivered as a batch
job and a spreadsheet. Here the solver sits behind a mission you can fail, with a replay timeline,
a difficulty setting that changes real constraint values, and a debrief that scores the decision.
The game layer is not a skin over a solver; it is the thing that makes a non-specialist willing to
engage with a 6,870-variable integer program.

**The solver is held to account.** Most tools that embed a solver display whatever it returns. This
one re-derives the entire physical schedule independently before a human is allowed to approve the
plan, and refuses the plan if any leg, capacity draw, landed cost, deadline or cash limit fails to
reconcile. Six distinct tampering attacks are tested. The verification stamp is issued by the
verifier, not asserted by its caller.

**Honest uncertainty.** The system distinguishes between what a solver proved and what it merely
found. "Optimal" appears only when HiGHS proved optimality; otherwise the interface says "feasible
incumbent, optimality not proven". Survival probability is labelled model-conditional. Because the
model has integer decisions, classical LP shadow prices are deliberately *not* shown - the
sensitivity sweep perturbs an input and re-solves the whole integer program instead, which is the
correct technique and the slower one.

**The seam between operations and treasury.** The cascade engine and the general ledger are the same
simulation. That produces results a single-discipline tool cannot: losing a supplier *raises*
short-horizon cash, because the procurement outflow disappears while revenue collapses. An
operations tool would miss the cash effect; a finance tool would miss the cause. This divergence is
asserted in the test suite precisely because it is counter-intuitive and correct.

**A full numerical product with no server.** The entire stack - integer programming, Monte Carlo,
financial modelling, persistence, approvals, audit, export - runs in a browser tab from a static
host. No API key, no backend, no account, no cost. The WebAssembly solver resolves under a GitHub
Pages project subpath and solves in a Web Worker.

## What was deliberately not done

Ambition was spent on making fewer things real rather than more things visible. Multi-hop routing
beyond one transfer warehouse, copula-correlated continuous inputs, cross-product substitution
cascades, per-supplier multi-currency and cross-tab live sync were all specified and then deferred,
each with its reason recorded in the relevant `.kiro/specs/*/tasks.md`. No interface control points
at a feature that does not exist.
