# Devpost submission package — Kiroween 2026 (Frankenstein)

Copy-paste ready submission material for **CHAOS//CONTROL: APOCALYPSE PROTOCOL**.
All claims below match verified measurements in this repository; external URLs and personal eligibility fields are explicitly marked where owner input is required.

---

## Project Title

`CHAOS//CONTROL: APOCALYPSE PROTOCOL`

## Tagline (Elevator Pitch)

`Don't predict the apocalypse. Rehearse it.`

## Category

**Frankenstein**

## Built With

`typescript`, `react`, `react-router`, `vite`, `highs`, `webassembly`, `web-workers`, `indexeddb`, `pglite`, `postgresql`, `drizzle-orm`, `zod`, `vitest`, `fast-check`, `playwright`, `kiro`

## Links to Supply on Devpost

- **GitHub Repository:** `https://github.com/eshaanvgupta/chaos-control-agent-native` (MIT License)
- **Public Live Deployment URL (Kiroween Edition):** `<OWNER ACTION: deploy dist-pages/ to a separate static host/repo using pnpm build:pages:root or --repo=... without overwriting the November 2026 Builder.io site>`
- **Original November 2026 Builder.io Deployment (preserved for comparison):** `https://eshaanvgupta.github.io/chaos-control-agent-native/`
- **YouTube Demo Video URL:** `<OWNER ACTION: upload submission/kiroween/media/kiroween-demo.mp4 (and kiroween-demo.srt captions) to YouTube and paste the public URL>`

---

## Inspiration & The Problem

Operational disruptions rarely arrive as isolated single-node glitches. A key supplier drops, warehouse stock depletes, customer deliveries miss deadlines, revenue recognition slips, late penalties accrue, emergency sourcing burns cash, and tight liquidity blocks the next replenishment order. Traditional operations dashboards describe what already broke—they do not tell you how many days of cash remain, which supplier is actually load-bearing, or which recovery plan minimizes loss across uncertain futures.

Answering those questions usually requires six-figure consulting engagements or heavy enterprise solvers. **CHAOS//CONTROL: APOCALYPSE PROTOCOL** puts a deterministic supply-chain digital twin, a real mixed-integer optimizer, a Monte Carlo risk simulator, and an integer-cent accounting ledger inside an interactive game-like war room that runs completely in a browser tab—with zero backend dependencies, zero paid services, and zero API keys required.

## Why It Fits the Frankenstein Category

The project stitches together six distinct computational disciplines into one unified simulation where every seam is load-bearing and tested:

1. **Game Engine Interaction Model** — 8 playable crisis missions × 3 difficulties that alter real constraint parameters (opening cash, service floors, collection lags, crisis severity, duration, and recovery rates), a scrubbable 14-day replay timeline, and mission debrief scoring.
2. **Mixed-Integer Programming (HiGHS 1.16 WebAssembly)** — Solves a time-indexed integer program (6,870 integer variables and 487 constraints on the seeded 240-order dataset) inside a browser Web Worker across 8 selectable objectives, exposing real solver status, MIP gap, constraint residuals, and binding rows.
3. **Quantitative Monte Carlo Simulation** — Evaluates recovery policies across 100 to 10,000 seeded futures in a Web Worker using inverse-CDF sampling across 6 distribution families (uniform, triangular, truncated normal, truncated lognormal, Bernoulli, categorical), reporting VaR 95%, Conditional VaR 95%, cash fan charts, and model-conditional survival probability.
4. **Integer-Cent Financial Survival Ledger** — Separates revenue recognition from cash collection via dated receivables, tracks procurement, transport, handling, fixed overhead, penalties, and negative-balance interest, and reconciles to **0 cents** daily cash discrepancy across all 8 missions.
5. **Network Science** — Exact directed Brandes betweenness centrality and Herfindahl-style capacity concentration on an interactive SVG digital twin.
6. **Governed Human-in-the-Loop Intelligence** — Six deterministic specialists (SENTINEL, TACTICIAN, ORACLE, TREASURER, WARDEN, COMMANDER) computed from live state, paired with revision-bound plan approvals where no agent may approve its own plan and execution updates only the internal simulation.

## What It Does

- **Rehearse Compound Crises:** Inject any of 24 disruption types across 6 categories (Supplier, Logistics, Infrastructure, Demand, Financial, External), inspect multiplicative severity propagation, and trace day-by-day node cause-and-effect in Cascade Replay.
- **Solve & Verify Recovery Plans:** Run HiGHS WebAssembly in Strategy Lab to compute optimal/feasible integer recovery schedules, compare the exact solver side-by-side against no-intervention and three greedy baselines on the identical snapshot, and run an 8-point perturb-and-re-solve Sensitivity Sweep (deliberately avoiding misleading LP shadow prices for integer decisions).
- **Quantify Tail Risk:** Simulate 100–10,000 seeded stochastic futures, inspect percentile bands and loss histograms, and replay the worst-case or median sampled trajectory event by event.
- **Verify Financial Consequences:** Follow the cash-vs-receivables divergence, opening-to-closing cash waterfall, and daily financial statement, backed by WARDEN's live cash-identity reconciliation check.
- **Approve & Execute Safely:** Review a solved, independently physically re-derived plan (`verifyAllocations`), approve it as a human operator, execute it idempotently against the internal model, fork counterfactual branches, import CSV/JSON operational tables with formula-injection neutralization, and export CSV/JSON reports.

## How We Built It & Genuine Kiro Contributions

- **Core Stack:** TypeScript (strict mode with `exactOptionalPropertyTypes`), React 19, React Router 8, Vite 8, HiGHS 1.16 WebAssembly, Zod 4, Agent-Native 0.226 (PGlite/PostgreSQL + Drizzle ORM for the full app; IndexedDB alias store for the static browser edition), Vitest 4, fast-check 4, and Playwright.
- **Kiro CLI 3.8.1 Specifications, Steering & Hooks:** Six specification suites (`.kiro/specs/`, 18 files), ten engineering/mathematical steering documents (`.kiro/steering/`), validated hooks (`.kiro/hooks/README.md` with schema-tested event names `agentSpawn` and `stop`), and two least-privilege custom agents (`.kiro/agents/numerical-review.json` and `verification-review.json`).
- **Genuine Kiro Independent Verification:**
  - `numerical-review` (with `tools: []` and repository reads explicitly denied) independently verified transportation (B1: 18,000 c), supplier allocation (B2: 18,500 c), and VaR/CVaR/percentile risk math (B9: VaR95 = 94, CVaR95 = 97, sd = 1.4142135623730951) from problem statements alone.
  - `verification-review` (read-only) audited the plan approval gate across 10 attack prompts and identified a genuine design weakness: `evidence.verified` had been set by the caller (`solveModel`) rather than by the independent physical verifier (`verifyAllocations`). That finding was accepted and fixed in commit `f1a2d7b` alongside 5 adversarial boundary tests.
  - Kiro wrote no application code; implementation and testing were directed by the human author with AI coding assistance (Claude Code / Codex / Antigravity).

## Transparent Disclosure: Original Builder.io Project vs. New Kiroween 2026 Work

This submission transparently discloses its pre-existing foundation:

- **Original Project (November 9–10, 2026):** `CHAOS//CONTROL` was originally created by Eshaan Gupta for the **Builder.io Agent-Native Hackathon** from baseline commit `fe70f1518bc56253ca0268f82953e2fa49653fe2` (`2026-11-10`). That baseline is preserved untouched in git history and on the original `gh-pages` live demo (`https://eshaanvgupta.github.io/chaos-control-agent-native/`).
  - *Existing Builder.io baseline capabilities:* Agent-Native Chat scaffold v0.226.0, core domain schemas (`lib/model.ts`), 3 greedy heuristic allocators (`lib/engine.ts`), seeded 240-order dataset (`lib/seed.ts`), CSV import/export (`lib/import.ts`), PGlite persistence & revision-bound approvals (`server/lib/operations.ts`, `actions/*.ts`), SVG digital twin & Command Center UI (`app/components/chaos/Network.tsx`, `DataHangar.tsx`, `app/routes/_index.tsx`, `control.tsx`), static IndexedDB demo shell (`pages/*`), optional BYOK/Ollama setup, and 32 original tests across 4 files.
- **New Kiroween 2026 Functionality (December 2026, merged to `main` via PR #1):**
  - *HiGHS WebAssembly Mixed-Integer Optimizer:* Time-indexed MIP formulation (`lib/optimizer-model.ts`), solver driver with real status/gap/residual mapping (`lib/optimizer.ts`), 8 objectives & sensitivity perturbations (`lib/optimizer-settings.ts`), independent leg-by-leg physical re-verifier (`lib/optimizer-verify.ts`), browser Web Worker & Node runtime (`lib/optimizer-browser.worker.ts`, `lib/optimizer-client.ts`, `server/lib/optimizer-runtime.ts`, `actions/solve-recovery-plan.ts`), and Strategy Laboratory UI (`app/components/chaos/OptimizerPanel.tsx`, `optimizer.css`). Fixed the pre-existing `threads` option bug that had prevented HiGHS from solving (`2515345`) and implemented the missing UI/CSS layers (`e5ffc40`).
  - *Apocalypse Cascade, Monte Carlo & Financial Survival Engines:* `lib/rehearsal/*` (24 disruption types, 8 missions × 3 difficulties, multiplicative severity, liquidity feedback, 6 inverse-CDF distribution families, Web Worker Monte Carlo with cancellation, integer-cent accrual vs. cash ledger) and the Rehearsal Console UI (`app/components/rehearsal/*`).
  - *Validation & Kiro Governance:* 12 independent mathematical benchmarks (`tests/benchmarks.test.ts`, `docs/MATHEMATICAL_VALIDATION.md`), 11 `fast-check` property invariants (~14,000 generated cases, `tests/properties.test.ts`), optimizer/rehearsal/performance suites (99 Vitest tests across 9 files), 10 browser-edition Playwright tests (`tests/pages/`), 3 full-server Playwright tests (`tests/e2e/`), and the `.kiro/` specs/steering/agents/hooks.

## Honest Verification & Known Limitations

- **Verified Results:** Strict TypeScript (`pnpm typecheck`) clean; `pnpm agent-native:doctor` clean; 99/99 Vitest tests passing across 9 files; 11/11 `fast-check` property tests passing at `FC_RUNS=1500`; 12/12 mathematical benchmarks matching independent hand/enumerated/closed-form answers; 10/10 Playwright browser-edition tests passing against `dist-pages` (verifying `.wasm`/`.js`/`.css`/worker HTTP 200 loading and browser integer-plan approval/execution); 3/3 full-server Playwright journeys passing against PGlite.
- **Explicit Bounds & Limitations:** Shipped datasets are synthetic; survival probabilities are model-conditional rather than calibrated real-world forecasts; routing supports direct and 1-intermediate-warehouse paths (multi-hop deferred); display currency uses user-supplied rates with no live FX; Monte Carlo evaluates fixed policies rather than re-solving a MIP per sample; execution updates the internal simulation only. See [`LIMITATIONS.md`](LIMITATIONS.md) for the complete list.

---

## Best Student Project Award — Application Details

> **Eligibility Notice (No Invented Personal Data):** This repository contains no verified proof of student enrollment, institution name, graduation year, or student ID. Before selecting the **Best Student Project** track on Devpost, the entrant (`eshaanvgupta`) must personally confirm current enrollment at an accredited educational institution and provide authentic team/student verification details directly in the Devpost form.

If the entrant confirms eligibility, the factual technical case for Best Student Project is:

1. **Graduate-Level Operations Research Built From First Principles:** A time-indexed integer program (6,870 decision variables, 487 constraints) solved locally in WebAssembly, 8 normalized goal/single objectives, an independent physical schedule re-verifier (`verifyAllocations`), and perturb-and-re-solve integer sensitivity instead of invalid LP duals.
2. **Rigorous Quantitative Finance & Stochastic Modeling:** Inverse-CDF sampling with bisection over truncated normal/lognormal supports (no endpoint mass piling), empirical VaR/CVaR with fractional tail-mass weighting, and exact integer-cent accrual-vs.-cash accounting reconciling to 0 cents across all 8 missions.
3. **Verifiable Engineering Discipline:** 12 mathematical benchmarks (including exhaustive enumeration of 432 integer departure plans), ~14,000 property-based test cases, adversarial security testing on the approval boundary, and zero-key browser accessibility as an interactive teaching instrument for supply-chain and risk students.

## Best Startup Project Guidance

See [`STARTUP_AWARD.md`](STARTUP_AWARD.md) — there is no registered company, customer, revenue, or funding, so do not submit to startup awards requiring existing entity/traction eligibility.
