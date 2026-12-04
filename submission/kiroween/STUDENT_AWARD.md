# Best Student Project - positioning

## Status: eligibility NOT verified

This document prepares the case. It does **not** assert eligibility.

The author has not supplied, and this repository does not contain, any evidence of current student
enrolment. **No student status has been verified, and none is claimed.** Submitting for this award
requires all team members to attend a recognized institution and provide the requested profiles and student details privately on Devpost. [Official rules](https://kiroween.devpost.com/rules)

Nothing here should be read as a claim of student status. No enrolment document, institution name
or student identifier has been fabricated.

## If the author is eligible, the case is

**It demonstrates graduate-level operations research, implemented rather than described.**

- A time-indexed integer program with 6,870 decision variables and 487 constraints, formulated
  from scratch over a real operational graph, solved with HiGHS.
- Eight objective functions including weighted goal programming with correct normalisation across
  incommensurable units.
- A deliberate, documented decision *not* to report LP shadow prices for a model with integer
  decisions, replaced by perturb-and-re-solve sensitivity. Knowing why the easy answer is wrong is
  the graduate-level part.
- Monte Carlo with inverse-CDF sampling over six distribution families, including correctly
  truncated normal and lognormal with no mass piling at the endpoints.
- Empirical Value at Risk and Conditional Value at Risk with fractional boundary mass, so the tail
  average stays correct when the tail count is not an integer.
- Exact directed Brandes betweenness centrality over the supply graph.

**It shows engineering discipline, not just a demo.**

- 99 tests, including 11 property-based invariants over ~14,000 generated cases.
- 12 benchmark problems with answers derived independently of the code - one by exhaustive
  enumeration of all 432 integer departure plans.
- A security boundary that re-derives the solver's output independently, with six tampering attacks
  tested.
- Defects found and fixed in the author's own prior work, disclosed rather than hidden.

**It is a teaching instrument.** Free, no key, no install for the static edition. A student can
make a model infeasible and watch it say so; set a cost objective with no service floor and
discover the optimum is to ship nothing; perturb a budget and watch the binding constraint move.

## What is deliberately absent

No institution is named. No enrolment is asserted. No academic affiliation is implied by the
project's documentation.
