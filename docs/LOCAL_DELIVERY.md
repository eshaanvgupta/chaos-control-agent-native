# CHAOS//CONTROL: APOCALYPSE PROTOCOL

## Run on this Windows machine

Open http://localhost:8080/ for the Agent-Native application with local PGlite, or http://127.0.0.1:4174/chaos-control-agent-native/ for the compiled browser edition with IndexedDB. Choose **Run guided demonstration**. To try an approved recovery, open Strategy lab, solve the recovery model, review the evidence, approve and execute. Execution changes the model only.

From the existing checkout, `pnpm.cmd dev` starts the full application. For the standalone edition run `pnpm.cmd build:pages` followed by `pnpm.cmd preview:pages --port 4174 --strictPort`. A fresh installation uses `pnpm.cmd install --frozen-lockfile`. Node 24 and pnpm 10.29.1 were used on Windows. The branch is `kiroween-apocalypse-protocol`, based on `fe70f1518bc56253ca0268f82953e2fa49653fe2` of the original Builder.io project. Run `git rev-parse HEAD` for the checked-out revision.

## Local verification on December 4, 2026

| Check | Observed result |
|---|---|
| Frozen install, TypeScript, native build, static build | Passed |
| Agent-Native doctor | Clean |
| Vitest | 99 passed across 9 files, including model, property, database and benchmark tests |
| Browser edition, Chromium | 10 passed, including actual worker/WASM solve, sensitivity sweep, import, mobile navigation, cancellation and rerun |
| Native server, Chromium and HTTP | 3 passed, including guest-to-approval workflow, rejection of unauthorized execution and cross-workspace access, and an approved integer schedule |
| Seeded balanced integer benchmark | 6,870 variables, 487 constraints, optimal, zero reported gap; 0.73 seconds wall time on the Node run |
| Seeded 10,000-scenario rehearsal | 2.687 seconds in Node, 14 days, SKU-01, Apocalypse Protocol, Commander difficulty, seed 42 |
| Financial checks | Ledger reconciles across all eight missions. [Mathematical validation](MATHEMATICAL_VALIDATION.md) |
| Production dependency audit | 0 critical, 33 high, 18 moderate, 2 low after patching Better Auth, its adapter and cross-spawn |

## Delivered functionality and bounds

The original operational twin, CSV import, three greedy recovery strategies, revision-bound approvals, execution, branching, audit, undo and optional model integration remain available. The new laboratory adds eight synthetic missions, three difficulties, 24 disruption types, replay, cause-and-effect inspection, six specialist views, financial statements, seeded stochastic analysis and data export. HiGHS solves bounded integer transport models with eight objectives and independently checked allocations. The benchmark compares a common initial state across alternatives.

A rehearsal models one product corridor. The optimizer considers direct routes and routes with one intermediate warehouse. Monte Carlo evaluates fixed policies. Survival is the observed fraction meeting configured thresholds under the input distributions. A paid model-provider inference, public hosted backend and large-scale multi-user deployment were outside local verification. [Model and implementation limits](../submission/kiroween/LIMITATIONS.md)

## Evidence and handoff

- [31-second local walkthrough](../submission/kiroween/media/local-walkthrough.webm), [solver screenshot](screenshots/solver-evidence.png), [Monte Carlo screenshot](screenshots/monte-carlo.png).
- [Kiro development log](KIRO_DEVELOPMENT_LOG.md) records earlier independent arithmetic and verification reviews. Codex integrated and tested the implementation. The final localhost pass used no delegated agents.
- [Submission checklist](../submission/kiroween/SUBMISSION_CHECKLIST.md) and [judge quick-start](../submission/kiroween/JUDGE_QUICKSTART.md). External release still needs owner approval for licensing, publication of a separate build, public video and entry, and confirmation of eligibility and rights for the pre-existing work. The original public site serves the November build.
