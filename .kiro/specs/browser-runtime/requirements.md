# Browser runtime - requirements

- R1 A static build SHALL run the full numerical product with no backend and no paid key.
- R2 Mission selection, crisis simulation, network visualization, mixed-integer optimization, Monte
  Carlo analysis, financial modelling, branching, approvals, simulated execution, import, export,
  reports and persistence SHALL all work in the browser edition.
- R3 Workspace state SHALL persist locally and survive a reload.
- R4 Concurrent tabs SHALL NOT overwrite the same model revision.
- R5 Repository-relative asset URLs SHALL resolve correctly under a project subpath.
- R6 Heavy computation SHALL run in Web Workers.
- R7 Differences between the local and browser editions SHALL be documented, not hidden.

## Acceptance criteria
- A1 The static build loads and starts a mission with no first-party API call.
- A2 The HiGHS WebAssembly solver loads from a repository-relative URL and solves.
- A3 A read-modify-write transaction prevents a stale tab from clobbering a newer revision.
- A4 Reload restores the workspace, plans, branches and audit history.
