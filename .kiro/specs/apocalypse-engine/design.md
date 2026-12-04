# Apocalypse (cascade) engine - technical design

## Propagation model
Each simulated day computes an effective severity per active event:

    strength = max(0, severity - max(0, daysSinceEnd) * recoveryRate)

Severities affecting the same resource compose multiplicatively as independent survival factors:

    remaining = product of (1 - strength_i)
    shock     = 1 - remaining

This keeps any number of simultaneous crises inside [0,1] and never produces a negative capacity.

## Daily order of events
Capacity is resolved, then financing restrictions, then collections, then arrivals and revenue
recognition, then goods receipt, then demand release, then procurement, then dispatch, then
penalties and interest. The order is fixed, so the day is deterministic.

## Feedback loop without recursion
Liquidity feeds back through state, not through a recursive call: restricted cash lowers the
affordable procurement quantity on the same day, which lowers stock on a later day, which lowers
deliveries and revenue, which lowers cash again. Because every effect is written into the next
day's state and the horizon is bounded, there is no cycle to detect and no risk of unbounded
execution.

## Trace
trace(node, cause, effect, quantity, unit) records each change, capped at 8,000 entries with an
explicit truncation flag. The Cascade inspector filters the trace by day.

## Known modelling limit
An interest-rate shock is inert while the cash balance is positive, because interest accrues only on
a negative balance. This is correct accounting rather than a missing effect, and it is asserted as
such in the test suite.
