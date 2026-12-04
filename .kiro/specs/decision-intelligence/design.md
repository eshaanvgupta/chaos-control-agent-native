# Decision intelligence - technical design

## Two clearly separated tiers
1. Deterministic specialists. Pure functions over the current snapshot and trajectory. They run with
   no API key and no network. Each panel shows the role, the computed evidence and the next action.
   WARDEN independently recomputes the daily cash identity and reports the maximum discrepancy, so
   its panel is a live assertion rather than prose.
2. Optional model-backed chat. The framework agent runtime, a local Ollama model, or a session-only
   user key. Never required for simulation, optimization or financial analysis.

The interface labels tier 1 as deterministic specialist findings. No placeholder conversation is ever
rendered as if a model had produced it.

## Permission model
Actions are the only data path, each with a Zod schema and an owner-scoped query. Governance is
enforced server-side, not in the interface:
- approve-plan rejects a non-human caller;
- apply-approved-plan requires approved and not rejected;
- execution requires plan.baseRevision to equal workspace.revision;
- an applied plan returns idempotently;
- a stored plan is re-derived and compared before it is applied.

## Untrusted input
CSV cells are neutralized against spreadsheet formula injection on import and export. Imported
records are schema-validated and referentially checked before they become a snapshot. Model output
is rendered as text and never evaluated.
