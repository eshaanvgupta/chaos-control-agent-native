# CHAOS//CONTROL: APOCALYPSE PROTOCOL

**Don't predict the apocalypse. Rehearse it.**

A supplier misses a delivery. Which orders can still ship, how much cash will recovery consume, and what happens if customers pay late? CHAOS//CONTROL lets an operations team test those decisions against a synthetic business before approving a recovery plan.

**Kiroween 2026 · Frankenstein.** The project combines a playable supply-chain network, integer optimization, Monte Carlo simulation and an accrual-and-cash ledger. Each recommendation traces back to inventory, orders, capacity or a financial calculation.

[Watch the 31-second walkthrough](submission/kiroween/media/local-walkthrough.webm)

![Financial war room showing how operating events change the cash balance](docs/screenshots/financial-war-room.png)

## Run locally

Use Node.js 22.22 or newer and pnpm 10.29.1. From a terminal:

```sh
git clone --branch kiroween-apocalypse-protocol https://github.com/eshaanvgupta/chaos-control-agent-native.git
cd chaos-control-agent-native
pnpm install --frozen-lockfile
pnpm dev
```

Open the [full application on localhost](http://localhost:8080/). Guest workspaces use local PostgreSQL through PGlite. All numerical features run without a model provider or API key. In Windows PowerShell, use `pnpm.cmd` if script execution policy blocks `pnpm`.

For the standalone browser edition, run the following after installation. This edition stores workspaces in IndexedDB and runs the optimizer and stochastic simulations in Web Workers.

```sh
pnpm build:pages
pnpm preview:pages --port 4174 --strictPort
```

[Open the browser edition on localhost](http://127.0.0.1:4174/chaos-control-agent-native/)

## Judge quick-start

1. Select **Run guided demonstration**. It starts a compound crisis, compares three policies and samples 100 futures. The seed appears beside the result.
2. Open **Financial war room**. Follow the difference between earned revenue and collected cash. **Cascade replay** shows which operational events produced the change.
3. Open **Strategy lab** and select **Solve recovery model**. Compare the schedule with the greedy baseline and inspect the objective, solver status, constraint residual and independent verification.
4. Select **Review & approve**, approve the stored plan, then execute it. The report records the resulting changes. Execution affects only the simulated business.

To try your own assumptions, choose one of eight missions, change the difficulty, or import records through **Data hangar**. The original operations workspace also supports branching, replay, undo and report export.

## What the models calculate

| Question | Method |
| --- | --- |
| Where does disruption spread? | 24 configurable disruption types change supplier releases, routes, inventory, demand or payments. A bounded daily simulation traces effects on fulfillment and liquidity. |
| Which recovery schedule fits? | HiGHS solves an integer program over order, route and departure day. Eight objectives cover service, cost, profit, exposure and liquidity. Checks enforce capacity, stock, dates, service targets and spending limits before execution. |
| How often does a policy survive? | Evaluate a fixed policy over 100 to 10,000 seeded futures. Inspect service breaches, cash depletion, loss percentiles and expected shortfall. Survival depends on the selected assumptions and thresholds. |
| Can the business pay its bills? | An integer-cent ledger tracks operations, receivables, collections, expenses and ending cash. Six deterministic specialist views explain the results. |

Rehearsals follow one product corridor at a time. The optimizer supports direct routes or one intermediate warehouse. A sensitivity sweep changes one input and re-solves. The seeded data is synthetic.

## Verification

On Windows, 99 unit, integration and property tests, 10 browser-edition journeys and 3 full-server journeys passed. The full-server tests cover guest entry, authorization, cross-workspace isolation and human approval of a verified integer plan. The seeded balanced benchmark reached optimality with 6,870 variables and 487 constraints. In the independent transportation example, the expected and computed cost were both 18,000 cents. A 14-day, 10,000-sample run took 2.69 seconds in Node on the development machine.

```sh
pnpm typecheck
pnpm test
pnpm agent-native:doctor
pnpm build
pnpm build:pages
pnpm exec playwright test --config playwright.pages.config.ts
# With pnpm dev running in another terminal:
pnpm test:e2e
```

The December 4 production dependency audit reported zero critical, 33 high, 18 moderate and two low advisories. Runtime reachability of the remaining findings needs review before a public server deployment.

## How Kiro contributed

Kiro CLI independently checked three benchmark families from their inputs and expected constraints, without source access. A separate read-only review found a weakness in how plan verification was recorded. The implementation was corrected and regression tests were added. The active Kiro profiles and test hooks live under [`.kiro/agents`](.kiro/agents/). The development revision preserves the [Kiro session log](https://github.com/eshaanvgupta/chaos-control-agent-native/blob/b7b9abde066b016ac4d9791d3270b09bd654ab41/docs/KIRO_DEVELOPMENT_LOG.md) and the [original specs and steering files](https://github.com/eshaanvgupta/chaos-control-agent-native/tree/b7b9abde066b016ac4d9791d3270b09bd654ab41/.kiro).

## Origin and licensing

Eshaan Gupta built the original CHAOS//CONTROL for the November 2026 Builder.io Agent-Native Hackathon. The [original revision](https://github.com/eshaanvgupta/chaos-control-agent-native/tree/fe70f1518bc56253ca0268f82953e2fa49653fe2) already included the operational twin, CSV imports, greedy allocation, approvals and browser persistence. The Kiroween branch adds the integer solver, cascading rehearsals, stochastic analysis, integrated financial statements and specialist views. Claude Code and Codex contributed implementation and testing. The earlier GitHub Pages deployment serves the November version.

The owner has yet to grant an open-source license for the original application code. Licensing and organizer eligibility remain open submission requirements. Third-party packages retain their own licenses and notices. The Builder.io Agent-Native Chat scaffold, Core, AgentKit, Toolkit, HiGHS, React, Vite, Zod, Papa Parse, Tabler Icons and Vitest use MIT licenses. Drizzle ORM, PGlite and Playwright use Apache-2.0. The self-hosted Bungee, Space Grotesk, IBM Plex Mono and Inter fonts use SIL OFL 1.1.
