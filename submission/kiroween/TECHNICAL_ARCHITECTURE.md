# Technical architecture

## Stack

TypeScript (strict, `exactOptionalPropertyTypes`), React 19, React Router 8, Vite 8,
Agent-Native framework 0.226, PostgreSQL via PGlite for the local edition, IndexedDB for the browser
edition, HiGHS 1.16 WebAssembly, Zod 4, Vitest 4, Playwright, fast-check 4.

## One domain, two transports

```
                     lib/  (pure domain, imported unchanged by both editions)
   model.ts  engine.ts  import.ts  seed.ts
   optimizer*.ts        rehearsal/{config,distributions,engine,risk,worker}.ts
                                  |
                 +----------------+-----------------+
                 |                                  |
     app/ + server/ + actions/             app/ + pages/
     Agent-Native actions                  pages/hooks.ts alias
     PostgreSQL / PGlite                   pages/store.ts -> IndexedDB
     Node HiGHS runtime                    Web Worker HiGHS runtime
     (full local application)              (static GitHub Pages edition)
```

`app/routes/control.tsx` is the same file in both editions. The browser build aliases
`@agent-native/core/client/hooks` to `pages/hooks.ts`, which dispatches identical action names into
an IndexedDB-backed store instead of the server. There is no second copy of the engine, so the two
editions cannot drift numerically.

`lib/` never imports from `app/`, `server/` or `pages/`. The dependency arrow points inward only.

## Optimization pipeline

```
snapshot + options + settings
  -> validateSnapshot (Zod + referential integrity)
  -> reservedUsage      (capacity already committed by existing allocations)
  -> buildModel         (CSC matrix, one column per order x route x departure day)
  -> HiGHS              (gap 0, 12s limit, seed 0, output off)
  -> incumbent checks   (integrality, row residual < 1e-5)
  -> verifyAllocations  (independent physical re-derivation; issues the verified stamp)
  -> Plan
```

`verifyAllocations` never reads the solver's own row values. It walks each allocation leg by leg
and recomputes landed cost, earliest feasible departure, arrival day and every capacity draw from
the snapshot alone. It clears `evidence.verified` on entry and sets it only on success, so the
stamp is issued by the code that earned it.

## Concurrency and integrity

| Concern | Server edition | Browser edition |
| --- | --- | --- |
| Lost update | `SELECT ... FOR UPDATE` on the workspace revision | IndexedDB read-modify-write transaction re-reading the revision |
| Stale approval | `plan.baseRevision != workspace.revision` refused | same check in the store |
| Double execution | `applied` flag returns idempotently; conditional `UPDATE` | same |
| Plan tampering | stored plan re-derived and deep-compared before apply | same |
| Cross-tenant read | every query scoped by `ownerEmail` | single-user by construction |

## Workers and code splitting

The HiGHS WebAssembly (3.99 MB raw, 1.37 MB gzip), the Monte Carlo worker (110 kB) and the solver
worker (201 kB) are lazy chunks, not in the entry path. The Rehearsal console and Optimizer panel
are `React.lazy` route-level splits.

## Security boundaries

Actions are the only data path, each with a Zod schema. Imported CSV is treated as untrusted data:
cells beginning `=`, `+`, `-`, `@` or a tab are neutralised on import and export. Model output is
rendered as text, never evaluated. Agents operate under an explicit permission model and cannot run
arbitrary commands or reach unrestricted database tools. Execution affects the internal simulation
only.
