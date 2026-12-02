# Decision intelligence - requirements

- R1 Provide six differentiated specialists: SENTINEL (risk detection), TACTICIAN (recovery
  planning), ORACLE (stochastic forecasting), TREASURER (financial intelligence), WARDEN
  (independent verification), COMMANDER (decision synthesis).
- R2 Every specialist finding SHALL be derived from actual model state and cite its evidence.
- R3 Deterministic, no-key analysis SHALL be the default. Model-backed chat is optional.
- R4 Deterministic analysis SHALL be distinguishable from language-model output. A simulated chatbot
  reply SHALL NEVER be presented as real model output.
- R5 Agents SHALL use typed tools and explicit action schemas within a defined permission model.
- R6 Imported data and model output SHALL be treated as untrusted. No agent may run arbitrary
  commands or reach unrestricted database tools.
- R7 No agent may approve its own plan. Approval and execution stay separate human steps.
- R8 Execution SHALL affect the internal simulation only. No real procurement, payment or shipment.

## Acceptance criteria
- A1 An agent caller attempting to approve a plan is rejected with a human-approval error.
- A2 Executing an unapproved plan is rejected.
- A3 A stale approval against an older revision is rejected.
- A4 Repeated execution is idempotent and cannot duplicate shipments or financial events.
- A5 Every specialist panel shows a number traceable to the current snapshot.
