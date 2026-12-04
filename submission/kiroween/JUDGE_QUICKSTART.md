# Judge quick start

**Fastest path: five minutes, no installation, no account, no API key.**

## If a hosted build is available

See `DEPLOYMENT_STATUS` in `SUBMISSION_CHECKLIST.md` for whether a separate Kiroween deployment has been published. Note that `https://eshaanvgupta.github.io/chaos-control-agent-native/` (`gh-pages` branch) still serves the November 2026 Builder.io version untouched; use a separate deployment URL (if listed) or the local path below.

## Local, from a clean machine

```bash
git clone https://github.com/eshaanvgupta/chaos-control-agent-native.git
cd chaos-control-agent-native
corepack enable && pnpm install --frozen-lockfile
pnpm build:pages && pnpm preview:pages
```

Open http://127.0.0.1:4173/chaos-control-agent-native/.

## The five-minute tour

1. **Landing page.** Press **ENTER THE APOCALYPSE**. No sign-up appears, because there is none.
2. **Command Center.** Every number on this screen is computed from the live snapshot. Note the
   on-time service and revenue-at-risk figures.
3. **Survival lab -> Run guided demo.** One click. It runs three recovery policies over the same
   crisis schedule and samples 100 seeded futures. Watch the cascade replay with the timeline
   scrubber; open the **Cascade inspector** to see why each node changed.
4. **Crisis room.** Pick any of the 24 disruptions, set severity and duration, and inject it. The
   digital twin and every KPI respond.
5. **Strategy lab.** Press **SOLVE RECOVERY MODEL**. This runs HiGHS in a Web Worker. Read the
   **Solver evidence** panel: status, objective value, MIP gap, maximum row residual, variable and
   constraint counts, binding constraints, and whether independent re-verification passed. Then
   read the **Strategy benchmark** table, which compares the exact model against no intervention
   and the three greedy strategies on an identical snapshot.
6. **Press RUN SENSITIVITY SWEEP.** Seven controlled perturbations, each re-solving the full integer
   program. Watch a configuration flip to `Infeasible` and note that the tool says so.
7. **Future explorer.** Run Monte Carlo at 1,000 samples. Inspect the fan chart, the loss histogram
   and the worst-case sample; click into any sampled scenario and replay its events.
8. **Financial war room.** Cash trajectory, waterfall, full statement, daily ledger.
9. **Intelligence council.** Six specialists. Look at **WARDEN**: it independently recomputes the
   daily cash identity and reports the maximum discrepancy. It should read zero.
10. **Approve and execute.** Approve a solved plan, execute it, then open the **Decision vault** to
    see the audit trail, and try **Undo**.

## What to look for if you are checking for honesty

- The word "optimal" appears only when HiGHS proved it. Try a configuration that returns
  `Feasible` and watch the wording change.
- Set the objective to **Minimize recovery cost** with a service floor of 0. The model correctly
  ships nothing. That is not a bug, and the benchmark table shows it plainly.
- The benchmark table shows the greedy heuristic beating the exact model on total fulfilled units
  and on cost. The documentation explains why rather than hiding the row.

## Verify the mathematics yourself

```bash
pnpm vitest run tests/benchmarks.test.ts
```

Twelve problems with independently derived answers, including one checked against exhaustive
enumeration of all 432 integer departure plans. Full working in `docs/MATHEMATICAL_VALIDATION.md`.
