# Kiro development log

A record of every Kiro session run against this project, what it was asked, what it returned, and
what was done with the result. Outputs are quoted in condensed form; no session has been invented
and no transcript has been embellished.

Environment for all sessions: `kiro-cli 3.8.1`, authenticated, Windows 11, run from the repository
root on branch `kiroween-apocalypse-protocol`.

---

## Session 1 - capability probe

**Command**

```bash
kiro-cli chat --no-interactive --trust-tools= "Reply with exactly: KIRO_HEADLESS_OK"
```

**Output** `KIRO_HEADLESS_OK` (exit 0)

**Outcome** Confirmed headless operation and an authenticated session before any work was
delegated, so the rest of the log describes real runs.

---

## Session 2 - independent verification of benchmark B1 (transportation)

**Agent** `numerical-review` (no tools, repository reads denied)

**Asked** The B1 problem statement only: one product, 100 units due at Z1 by day 5; W1 holds 60 and
reaches Z1 at 100 c/unit on a 40/day lane; W2 holds 60 and reaches Z1 at 300 c/unit on a 100/day
lane; no transfer between warehouses. Asked for the minimum cost, the split, and the binding
constraint. The expected answer was **not** supplied.

**Returned**

```
ANSWER: total_cents=18000 L1_units=60 L2_units=40
```

Kiro also identified the binding constraint correctly: "W1's opening stock of 60 units (combined
with the absence of a W1-W2 transfer lane)", and noted that L1's 200 units of day-capacity is not
binding.

**Outcome** Matches the hand derivation and the HiGHS result exactly. Recorded in
`docs/MATHEMATICAL_VALIDATION.md` B1. No code change required.

---

## Session 3 - independent verification of benchmark B2 (supplier allocation)

**Agent** `numerical-review`

**Asked** The B2 problem statement only: 50 units due by day 4 from an empty warehouse; S1 at
200 c with 30 units available; S2 at 500 c with 100 available; inbound freight 0, outbound 50.

**Returned**

```
ANSWER: total_cents=18500 S1_units=30 S2_units=20
```

with the landed costs derived independently as 250 c and 550 c, and a constraint-by-constraint
feasibility check.

**Outcome** Matches. Recorded as B2. No code change required.

---

## Session 4 - independent verification of risk statistics (benchmark B9)

**Agent** `numerical-review`

**Asked** Value at Risk and Conditional Value at Risk at 95% for the integers 0..99 under a stated
empirical inverse-CDF definition, plus mean, median, population standard deviation and the 5th,
25th, 75th and 95th percentiles of `[1,2,3,4,5]` under linear interpolation at `(n-1)q`.

**Returned**

```
ANSWER_A: var95=94 cvar95=97
ANSWER_B: mean=3 median=3 sd=1.4142135623730951 p5=1.2 p25=2 p75=4 p95=4.8
```

**Outcome** Every value matches the implementation to the last digit, including the floating-point
representation of the standard deviation. Recorded as B9. No code change required.

---

## Session 5 - adversarial review of the plan verification boundary

**Agent** `verification-review` (read-only, scoped to the domain trees, write and shell denied)

**Asked** To read `lib/optimizer-verify.ts`, `lib/optimizer-settings.ts` and `lib/model.ts` in full
and answer PASS or FINDING against ten specific attacks on `verifyAllocations`, which is the gate a
plan must clear before a human may approve it.

**Returned** PASS on arrival-and-deadline enforcement and on landed-cost recomputation. Six
FINDINGs, plus one UNPROVEN.

**Review of each finding.** Kiro's findings were assessed against the real call paths rather than
accepted on sight.

| # | Kiro finding | Verdict | Reasoning |
| --- | --- | --- | --- |
| 1 | Inventory row consumed twice | UNPROVEN (Kiro's own label) | Map keying prevents it. Agreed. |
| 2 | Supplier capacity ignores prior purchases | **Rejected** | `applyPlan` decrements `suppliers` into the stored snapshot, so prior purchases are already reflected. Per-day lane and dock capacity is not stored state, which is exactly why `reservedUsage` reconstructs it and supplier quantity does not need to be. |
| 3 | Dated lane capacity | PASS, with a tampered-snapshot caveat | Caveat rejected, see below. |
| 4 | Dock key mismatch between `reservedUsage` and the verifier | **Rejected** | Traced leg by leg: a one-leg allocation keys `(warehouseId, departures[0])` in both; a two-leg transfer keys `(source, departures[0])` and `(warehouseId, departures[1])` in both; a purchase charges no dock at the supplier in either. The keying agrees. |
| 5 | Arrival or horizon violation | PASS | Agreed; `minDay` is recomputed independently. |
| 6 | Spend ceiling can be raised | **Rejected** | `budgetCents` and `cashCents` are user-declared working capital, not a security control. Choosing a larger budget is the user stating a fact about their business, not an exploit. |
| 7 | Declared unit cost can disagree with the path | PASS | Agreed; recomputed from the snapshot. |
| 8 | Order over-served by resetting `fulfilled` | **Rejected** | Requires a tampered snapshot, see below. |
| 9 | Storage headroom inflated by reducing inventory | **Rejected** | Requires a tampered snapshot, see below. |
| 10 | `evidence.verified` is caller-supplied, never issued by the verifier | **Accepted** | Real design weakness. Fixed. |

**Why the tampered-snapshot findings were rejected.** Findings 2, 8, 9 and the caveats on 3 and 4
all assume a caller can hand `verifyAllocations` an arbitrary snapshot. No call path allows that:

- `solveModel` runs `validateSnapshot(request.snapshot)` before building the model;
- `executePlan` and `solveRecovery` read the snapshot from the workspace or branch row, never from
  the caller;
- the browser store reads it from IndexedDB inside a transaction;
- every mutation path (`createWorkspace`, `mutateSnapshot`, `change`, `applyPlan`) runs
  `validateSnapshot` before the snapshot is persisted;
- plan rows are written server-side by `solveRecovery`, not posted by a client.

Kiro could not see those call paths because the brief named three files. That is a limitation of
how the task was scoped, not a mistake by the agent, and the brief in
`.kiro/agents/verification-review.json` was amended afterwards to require the agent to state which
call paths it checked.

**Code change accepted (finding 10).** `evidence.verified` was written by `solveModel` *after*
`verifyAllocations` returned, so the flag was set by the caller rather than by the code that earned
it. `verifyAllocations` now clears the flag on entry and sets it only after every check has passed,
and `solveModel` no longer asserts it. Commit `f1a2d7b`.

**Regression tests added.** The rejected hypotheses were converted into tests rather than dismissed
in prose, so a future refactor that makes any of them true will fail the build:

- the stamp is withdrawn when a check fails and re-earned on an honest replay;
- `Infeasible`, `Unbounded` and `Solver error` evidence is refused;
- allocations already committed on a snapshot hold their dated lane and warehouse capacity against
  a new plan, and a hand-written plan reusing a reserved day is refused;
- two lines may not jointly exceed one supplier release limit;
- the returned plan decrements supplier capacity without mutating its input.

---

## Summary of Kiro's contribution

| Contribution | Detail |
| --- | --- |
| Independent numerical verification | 3 benchmark families (B1, B2, B9), all confirming the implementation |
| Adversarial security review | 10 attack questions against the approval gate |
| Accepted code changes | 1 (`lib/optimizer-verify.ts`, `lib/optimizer.ts`, commit `f1a2d7b`) |
| Rejected findings | 5, each with a documented reason |
| Tests added as a result | 5 adversarial boundary tests |

Kiro did not write application code. Its value here was independence: a verifier with no sight of
the implementation agreeing on three numerical results, and a reviewer finding one genuine design
weakness in the security boundary that the implementer had not noticed.
