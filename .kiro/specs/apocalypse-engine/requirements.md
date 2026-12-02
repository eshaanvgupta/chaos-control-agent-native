# Apocalypse (cascade) engine - requirements

- R1 Model the operational network as a directed graph of suppliers, warehouses, routes and demand
  zones with explicit capacities, costs, delays and operational states.
- R2 Offer at least 24 configurable disruptions across supplier, logistics, infrastructure, demand,
  financial and external categories.
- R3 Every crisis SHALL carry severity, start day, duration, occurrence probability, daily recovery
  rate, affected entity and correlation group.
- R4 Propagate a disruption through supply, inventory, fulfilment, revenue, cost and liquidity, and
  allow restricted liquidity to feed back into later procurement.
- R5 Terminate: a bounded horizon with discrete day-ordered events and no unbounded queue.
- R6 Record a cause-and-effect trace for every changed node so the cascade is explainable.
- R7 Support pause, resume, step, rewind and replay.
- R8 Reject a crisis target outside the selected product corridor.

## Acceptance criteria
- A1 All 24 crises appear in the cascade trace with their own severity.
- A2 Each crisis measurably changes the business outcome, or the reason it cannot is documented.
- A3 Severity decays at the configured recovery rate and respects the start day.
- A4 Correlated events occur together or not at all.
- A5 A supplier failure demonstrably reduces deliveries, revenue and profit and raises penalties.
