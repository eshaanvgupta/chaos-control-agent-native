# Demonstration video script

Target length: under three minutes. Every shot is of the working application; nothing is mocked.
Recorded walkthrough: [`media/kiroween-demo.mp4`](media/kiroween-demo.mp4) (`2m 44s`, 1920x1080, with [`media/kiroween-demo.srt`](media/kiroween-demo.srt) captions; plus earlier [`media/local-walkthrough.webm`](media/local-walkthrough.webm)).

---

**0:00-0:15 - The problem**

> Your business is on fire. Traditional dashboards tell you what went wrong. CHAOS//CONTROL lets
> you rehearse what happens next.

*Shot: the landing page, network background animating. Cut to the Command Center with live KPIs.*

---

**0:15-0:40 - Break it on purpose**

> This is an operational digital twin: suppliers, warehouses, routes, demand, and cash. Let's lose
> a supplier.

*Shot: Crisis room. Select Supplier bankruptcy, severity to maximum, inject. Cut to the digital
twin as nodes change state. Open the Cascade inspector and scroll the day-by-day trail.*

> The damage doesn't stop at the warehouse. It reaches the bank balance.

---

**0:40-1:05 - Real optimization, not a heuristic**

> Most tools guess. This one solves.

*Shot: Strategy lab. Press SOLVE RECOVERY MODEL. Solver evidence panel fills in.*

> Six thousand eight hundred and seventy integer variables. Four hundred and eighty-seven
> constraints. HiGHS proved optimality, gap zero, and the plan was independently re-verified
> against the physical model before anyone can approve it.

*Shot: the Strategy benchmark table.*

> And here's the honest part. The greedy heuristic fulfils more total units and costs less. The
> exact model maximises *on-time* units and refuses to buy a late delivery. We show you both.

---

**1:05-1:30 - Thousands of futures**

*Shot: Future explorer. Set 1,000 samples, run. Progress bar, then the fan chart.*

> One thousand seeded futures. Here's the distribution of loss, the 95th-percentile Value at Risk,
> and the conditional tail. Click any outcome and replay exactly what happened in it.

*Shot: click the worst-case sample, show its event log.*

---

**1:30-1:50 - The money**

*Shot: Financial war room. Cash trajectory, waterfall, statement.*

> Revenue recognition separate from collection. Penalties on overdue units. Interest only on a
> negative balance. The daily ledger reconciles to zero cents across every mission.

---

**1:50-2:10 - Specialists and governance**

*Shot: Intelligence council, six panels.*

> Six specialists, each computing from live model state. WARDEN independently recomputes the cash
> identity and reports the discrepancy. No agent can approve its own plan.

*Shot: approve a plan, execute it, open the Decision vault audit trail.*

> Approval and execution are separate human steps. Everything happens inside the simulation.

---

**2:10-2:30 - The result**

*Shot: Mission debrief, before-and-after figures.*

> Service recovered, cost measured, cash protected. Replay the mission with a different strategy
> and compare.

---

**2:30-2:50 - Kiro**

*Shot: `.kiro/specs` tree, then a terminal running
`kiro-cli chat --no-interactive --trust-tools= --agent numerical-review`.*

> Six Kiro specifications, ten steering documents, validated hooks. And Kiro did real work: a
> verification agent with no access to the source code independently confirmed three benchmark
> results, and a read-only review agent found a genuine weakness in our approval gate that we
> fixed.

*Shot: `docs/KIRO_DEVELOPMENT_LOG.md` scrolling past the findings table.*

---

**2:50-3:00 - Close**

> CHAOS//CONTROL. Don't predict the apocalypse. Rehearse it.

*Shot: logo on black.*
