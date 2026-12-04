# Financial risk engine - technical design

## Money representation
All monetary values are integer USD cents. Unit costs are rounded once at the point of use, never
accumulated as floats. After each simulated day the engine asserts that cash, receivables, profit,
stock value, cost and revenue are all safe integers, and throws rather than continue past the
precision limit.

## Recognition versus collection
A delivery recognizes revenue and creates a receivable on the arrival day. Cash arrives
paymentDays + sampled delay + payment-shock days later through a dated receipts ledger. The two are
therefore independent, and the identity
closing receivables = recognized revenue - collected cash is asserted in tests.

## Cost separation
Cost of goods sold is carried on the parcel at its acquired value and recognized on delivery.
Procurement spend is a cash outflow on the purchase day. The two are reported separately so a unit
is never charged twice: procurement moves cash, cost of goods sold moves profit.

## Survival definition
Survival is explicit and configurable: minimum cash never below the reserve, no cash breach during
the horizon, and on-time service at or above the target. It is reported as conditional on the model
and its inputs, never as a calibrated forecast.

## Currency
The display currency applies a user-supplied rate to a USD-cent base. The interface states that no
real exchange rate is fetched, so a converted figure is a presentation of the USD model, not an FX
calculation.
