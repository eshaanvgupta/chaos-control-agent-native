# CHAOS//CONTROL: APOCALYPSE PROTOCOL

**Don't predict the apocalypse. Rehearse it.**

*Every business has a breaking point. Find yours before reality does.*

**CHAOS//CONTROL: APOCALYPSE PROTOCOL** is a playable business crisis simulator powered by real operations research, stochastic simulation, and integer-cent financial accounting—running natively in a browser tab with **zero backend, zero paid services, and zero API keys required**. Break your own supply chain on purpose, trace the cascade directly into your cash balance, solve the mathematically optimal recovery schedule with HiGHS WebAssembly, and stress-test your strategy across thousands of uncertain futures.

- **Repository:** https://github.com/eshaanvgupta/chaos-control-agent-native
- **License:** [MIT License](LICENSE)
- **Category:** Kiroween 2026 — **Frankenstein**
- **Walkthrough Video (2m 44s, 1080p):** [Watch `kiroween-demo.mp4`](submission/kiroween/media/kiroween-demo.mp4) ([Captions `.srt`](submission/kiroween/media/kiroween-demo.srt))
- **Original November 2026 Builder.io Browser Demo (preserved on `gh-pages`):** https://eshaanvgupta.github.io/chaos-control-agent-native/

![Command center](docs/screenshots/command-center.png)

---

## Why It Stands Out (Frankenstein Architecture)

CHAOS//CONTROL stitches together six distinct computational engines into one tightly integrated operational simulator where every seam is load-bearing, mathematically verified, and playable:

| Engine | What It Delivers |
| --- | --- |
| **Apocalypse Cascade Engine** | 24 configurable disruptions across 6 categories propagating deterministically over a directed operational graph with multiplicative severity composition, liquidity feedback into procurement, and a day-by-day cause-and-effect trace. |
| **HiGHS 1.16 WebAssembly MIP Solver** | Solves a time-indexed integer program (**6,870 binary/integer variables, 487 constraints** on the seeded 240-order dataset) in a Web Worker across **8 selectable objectives** (`balanced`, `cost`, `service`, `profit`, `exposure`, `backorders`, `liquidity`, `risk`), surfacing exact solver status, optimality gap, constraint residuals, binding constraints, and an 8-point perturb-and-re-solve sensitivity sweep. |
| **Independent Physical Verifier** | Re-derives every allocation leg-by-leg directly from the snapshot—checking stock conservation, supplier release limits, dated lane capacity, warehouse throughput, storage headroom, deadlines, service floors, and spend limits—issuing its own verification stamp (`verifyAllocations`) before a human can approve any plan. |
| **Stochastic Monte Carlo Engine** | Runs **100 to 10,000 seeded futures** off the main thread in a Web Worker with live progress and cancellation, using inverse-CDF sampling over 6 distribution families (uniform, triangular, truncated normal, truncated lognormal, Bernoulli, categorical) to compute percentile cash fans, VaR 95%, Conditional VaR 95%, and scenario replay. |
| **Integer-Cent Financial War Room** | Separates revenue recognition from cash collection via a dated receivables ledger, tracks procurement, transport, handling, fixed overhead, penalties, and negative-balance interest, and reconciles daily cash flows to **0 cents** across all 8 missions. |
| **Interactive Digital Twin & Intelligence Council** | Live SVG operational network with exact directed Brandes betweenness centrality, Herfindahl capacity concentration, 8 reproducible missions × 3 difficulties, CSV/JSON Data Hangar with formula-injection neutralization, and **6 deterministic specialists** (SENTINEL, TACTICIAN, ORACLE, TREASURER, WARDEN, COMMANDER). |

![Strategy Lab Solver Evidence](docs/screenshots/solver-evidence.png)

---

## Verified Mathematics, Benchmarks & Test Suite

Every quantitative claim in CHAOS//CONTROL is backed by executable tests against independently derived hand calculations, closed-form equations, and exhaustive enumeration:

| Verification Check | Verified Result |
| --- | --- |
| **TypeScript Strict Check** (`pnpm typecheck` & `pages/tsconfig.json`) | Clean (`0` errors, strict mode + `exactOptionalPropertyTypes`) |
| **Agent-Native Guardrails** (`pnpm agent-native:doctor`) | Clean — zero findings |
| **Automated Test Suite** (`pnpm test`) | **99 / 99 tests passed** across 9 test files |
| **Property-Based Invariants** (`FC_RUNS=1500`) | **11 / 11 properties passed** (~14,000 generated operational networks) |
| **Mathematical Benchmarks** (`tests/benchmarks.test.ts`) | **12 / 12 agreed**: Transportation (`18,000 c`, Optimal), Supplier allocation (`18,500 c`, Optimal), Routing (`300 c`, verified against exhaustive enumeration of all **432 integer plans**), Working capital (`36 units` / `9,000 c`), Transshipment (`4,000 c`), 11 closed-form distribution quantiles, VaR/CVaR (`94` / `97`), and **0-cent** daily cash reconciliation across all 8 missions |
| **Seeded 240-Order MIP Performance** (`tests/performance.test.ts`) | **Optimal**, `0` MIP gap, `0` row residual, **6,870** variables, **487** constraints (`589.3 ms` solver in Node for `balanced`, `3.6 ms` single cascade trajectory, `393.7 ms` for 5,000 Monte Carlo samples) |
| **Standalone Browser Edition E2E** (`playwright.pages.config.ts`) | **10 / 10 Playwright tests passed** against `dist-pages` (verifying HTTP 200 `.wasm`/`.js`/`.css`/worker asset loads, live browser HiGHS solve, approval & simulated execution, 8-point sensitivity sweep, Monte Carlo worker, Financial War Room, WARDEN `$0.00` discrepancy, BYOK session privacy, IndexedDB persistence, and 390px mobile layout) |
| **Full-Server E2E** (`pnpm test:e2e`) | **3 / 3 Playwright tests passed** against live Agent-Native server + PGlite (guest flow, HTTP 403 unapproved execution & cross-workspace isolation, guided rehearsal + approved HiGHS plan execution) |

![Monte Carlo Stochastic Futures](docs/screenshots/monte-carlo.png)

![Financial War Room](docs/screenshots/financial-war-room.png)

---

## Quick Start — Zero Backend, Zero API Key

Requires Node.js `>=22.22.0` and `pnpm@10.29.1`.

### Standalone Browser Edition (IndexedDB + Web Workers + HiGHS WASM)

```sh
git clone https://github.com/eshaanvgupta/chaos-control-agent-native.git
cd chaos-control-agent-native
pnpm install --frozen-lockfile
pnpm build:pages
pnpm preview:pages --port 4174 --strictPort
# Open http://127.0.0.1:4174/chaos-control-agent-native/
```

For deploying the standalone static browser build cleanly to a separate root static host (Netlify Drop, Vercel, Cloudflare Pages) or a separate GitHub Pages repository without affecting the original November 2026 `gh-pages` deployment:

```sh
# Build for root static hosting (/):
pnpm build:pages:root

# Or build & deploy to a separate GitHub Pages repository:
pnpm build:pages -- --base=/chaos-control-apocalypse-protocol/
node scripts/deploy-pages.mjs --repo=<owner>/<separate-repo>
```

### Full Local Application (Agent-Native + PGlite + Optional Local Ollama)

```sh
pnpm dev        # Opens http://localhost:8080/
```

### Five-Minute Tour

1. Click **ENTER THE APOCALYPSE** (or **Run guided demonstration**) — zero login or API key needed.
2. In **Survival lab**, step through **Cascade replay** to watch a disruption propagate from suppliers to warehouse stock, service levels, and cash.
3. Open **Strategy lab** and click **SOLVE RECOVERY MODEL** to run HiGHS WebAssembly in a Web Worker, inspect the **Solver evidence**, **Strategy benchmark**, and **Sensitivity sweep**, then **REVIEW & APPROVE** and **EXECUTE APPROVED PLAN** (execution advances only the internal simulation).
4. Explore **Stochastic futures** (100–10,000 Monte Carlo runs with scenario replay), **Financial war room**, and **Intelligence council** (including WARDEN's live `$0.00` reconciliation check).

---

## One Domain Architecture

Both editions import the exact same pure TypeScript numerical core from `lib/`—guaranteeing zero numerical drift between server and browser:

```text
lib/            model, engine, import, seed, optimizer*, rehearsal/  (pure domain)
app/            shared React interface used by both editions
server/ actions/ Agent-Native actions, PostgreSQL/PGlite, Node solver runtime
pages/          standalone browser edition: IndexedDB store + Web Worker solver
.kiro/          6 specifications (18 files), 10 steering docs, 2 least-privilege agents, hooks
```

---

## How Kiro Contributed

`kiro-cli 3.8.1` anchored specification discipline, architecture steering, and independent verification under least privilege:

- **Specifications & Steering ([`.kiro/`](.kiro/)):** 6 full specification suites (`apocalypse-engine`, `browser-runtime`, `decision-intelligence`, `financial-risk-engine`, `monte-carlo-engine`, `optimization-engine` — 18 files), 10 steering documents ([`.kiro/steering/`](.kiro/steering/)), validated agent hooks ([`.kiro/hooks/README.md`](.kiro/hooks/README.md) running benchmarks on `agentSpawn` and `pnpm typecheck` on `stop`), and 2 workspace agents ([`numerical-review.json`](.kiro/agents/numerical-review.json) and [`verification-review.json`](.kiro/agents/verification-review.json)), both passing `kiro-cli agent validate`.
- **Independent Numerical Verification:** With `tools: []` and repository read access explicitly denied, Kiro's `numerical-review` agent independently derived and confirmed the exact transportation optimum (`18,000 c`), supplier allocation optimum (`18,500 c`), and VaR/CVaR/percentile tail risk statistics (`var95=94`, `cvar95=97`, `sd=1.4142135623730951`).
- **Adversarial Security Review & Accepted Fix:** Kiro's read-only `verification-review` agent audited the plan approval gate and uncovered a genuine boundary weakness where `evidence.verified` had been set by the caller (`solveModel`) rather than by the verifier itself. In commit `f1a2d7b`, `verifyAllocations` was updated to clear and exclusively issue the verification stamp alongside 5 adversarial regression tests. Kiro wrote no application code; all implementation and testing were directed by the author with AI coding assistance (Claude Code, Codex, and Antigravity).

---

## Security & Operational Guarantees

- **Strict Human-in-the-Loop Governance:** Approval (`approve-plan`) and execution (`apply-approved-plan`) are separate human steps; non-human/agent callers are rejected from approving plans.
- **Revision-Bound & Tamper-Checked Execution:** Stored plans bind to an exact base revision, are re-derived physically from the snapshot before application, execute idempotently, and affect only the internal simulation (zero external orders, payments, or shipments leave the app).
- **Untrusted Import Protection:** Schema-bounded Zod validation, referential checks, and spreadsheet formula-injection neutralization (`=`, `+`, `-`, `@`, tab) on both CSV import and export.

---

## Attribution & Licensing

- **Original Foundation (November 2026):** Eshaan Gupta built the original `CHAOS//CONTROL` for the Builder.io Agent-Native Hackathon (baseline commit `fe70f1518bc56253ca0268f82953e2fa49653fe2`, `2026-11-10`, preserved on `gh-pages`), contributing the Agent-Native v0.226.0 scaffold, core operational digital twin, greedy heuristic allocators, CSV Data Hangar, revision-bound approvals, PGlite persistence, and browser persistence shell.
- **Kiroween 2026 Additions (December 2026, merged into `main`):** Added the HiGHS 1.16 WebAssembly mixed-integer optimization engine and Strategy Laboratory, the 24-crisis Apocalypse Cascade engine, the Web Worker Monte Carlo risk engine, the integer-cent accrual-and-cash Financial War Room, the 6-specialist Intelligence Council, 8 playable missions × 3 difficulties, comprehensive property/benchmark/E2E test suites, and `.kiro/` governance.
- **License & Third-Party Notices:** Licensed under the **[MIT License](LICENSE)** (`Copyright (c) 2026 Eshaan Gupta`). Built with open-source components: Builder.io Agent-Native Core/AgentKit/Toolkit (MIT), HiGHS 1.16 (MIT), fast-check (MIT), React (MIT), Vite (MIT), Zod (MIT), Papa Parse (MIT), Tabler Icons (MIT), Vitest (MIT), Drizzle ORM (Apache-2.0), PGlite (Apache-2.0), Playwright (Apache-2.0), and self-hosted Bungee, Space Grotesk, IBM Plex Mono, and Inter fonts (SIL OFL 1.1).
