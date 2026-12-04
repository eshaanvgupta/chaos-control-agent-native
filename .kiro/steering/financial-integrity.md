# Steering: financial accounting integrity

- Money is integer minor currency units. No floating-point money anywhere.
- Round once, at the point of use. Never accumulate rounded values and never round a running total.
- Revenue recognition and cash collection are separate events with separate ledgers.
- Procurement spend moves cash. Cost of goods sold moves profit. A unit is never charged to both as
  if they were the same event.
- Every simulated day must satisfy, exactly:
  `closing cash = opening cash + collections + financing - procurement - transport - fixed
  - handling - penalties - interest - emergency`.
- Closing receivables must equal recognized revenue minus cash collected.
- Assert safe-integer bounds each day and abort rather than silently lose precision.
- A display currency conversion is a presentation of the USD model. Do not imply a real FX rate
  unless real rates are supplied.
