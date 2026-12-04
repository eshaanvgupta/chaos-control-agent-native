# Pre-existing code

Baseline commit: `fe70f1518bc56253ca0268f82953e2fa49653fe2` on `main`, dated 2026-11-10, from the Builder.io Agent-Native
Hackathon (November 2026).

## Reused without modification

| Area | Files | Origin |
| --- | --- | --- |
| Agent-Native scaffold | `agent-native.config.ts`, `app/root.tsx`, `app/entry.*`, `app/components/layout/**`, `app/components/ui/**`, `app/i18n/**`, `server/**` plugins | `agent-native create` template, Nov 2026 |
| Domain model | `lib/model.ts` (schemas, `validateSnapshot`) | Nov 2026, extended on the branch |
| Greedy recovery allocator | `lib/engine.ts` (`optimize`, `evaluate`, `applyPlan`, `disrupt`, `risks`) | Nov 2026, retained as benchmark and fallback |
| Seeded demonstration dataset | `lib/seed.ts` - 18 SKUs, 3 warehouses, 4 suppliers, 240 orders | Nov 2026 |
| CSV import and validation | `lib/import.ts` | Nov 2026 |
| Operational actions and governance | `actions/*.ts` except `solve-recovery-plan.ts`, `server/lib/operations.ts` | Nov 2026 |
| Browser edition shell | `pages/main.tsx`, `pages/store.ts`, `pages/hooks.ts`, `pages/ui.tsx`, `pages/vite.config.ts` | Nov 2026, extended for the solver path |
| Visual identity and landing page | `app/chaos.css`, `app/routes/_index.tsx`, `app/components/chaos/Network.tsx`, `DataHangar.tsx` | Nov 2026 |
| Original test suites | `tests/engine.test.ts`, `tests/integration.test.ts`, `tests/ollama.test.ts`, `tests/session-ai.test.ts` (32 tests) | Nov 2026, all still passing |
| Deployment configuration | `Dockerfile`, `netlify.toml`, Pages workflow | Nov 2026 |

## Written for Kiroween, December 2026

| Area | Files | Lines (approx) |
| --- | --- | --- |
| Mixed-integer optimization | `lib/optimizer.ts`, `optimizer-model.ts`, `optimizer-settings.ts`, `optimizer-verify.ts`, `optimizer-client.ts`, `optimizer-browser.worker.ts`, `server/lib/optimizer-runtime.ts`, `actions/solve-recovery-plan.ts` | ~390 |
| Cascade, Monte Carlo and financial engines | `lib/rehearsal/{config,distributions,engine,risk,worker,index}.ts` | ~535 |
| Rehearsal interface | `app/components/rehearsal/*.tsx`, `files.ts` | ~515 |
| Rehearsal design system | `app/components/rehearsal/rehearsal.css` | ~190 |
| Strategy Laboratory | `app/components/chaos/OptimizerPanel.tsx`, `optimizer.css` | ~310 |
| Test suites | `tests/{benchmarks,optimizer,rehearsal,properties,performance}.test.ts`, `tests/fixtures.ts` | ~900 |
| Kiro configuration | `.kiro/**` - 2 agents, 6 specs (18 files), 10 steering documents, hooks | ~1,100 |
| Documentation | `docs/{MATHEMATICAL_VALIDATION,PERFORMANCE,KIRO_USAGE,KIRO_DEVELOPMENT_LOG,KIROWEEN_SUBMISSION}.md`, `submission/kiroween/**` | ~2,600 |

## Defects in the pre-existing branch work, found and fixed

| Defect | Effect | Fix |
| --- | --- | --- |
| `app/components/rehearsal/rehearsal.css` imported but absent | Neither edition could build | Written (`e5ffc40`) |
| `app/components/chaos/OptimizerPanel.tsx` imported but absent | Neither edition could build | Written (`e5ffc40`) |
| `threads:1` passed to the HiGHS data-only API | Every solve returned "Solver error"; the optimizer had never worked | Option removed (`2515345`) |
| `fast-check` declared but unused | No property-based testing despite the commit message | 11 properties written (`dc72d90`) |
| Four strict-mode type errors | `pnpm typecheck` failed | Fixed (`e5ffc40`) |
| `evidence.verified` set by the caller, not the verifier | A future call path could return an unearned verification stamp | Verifier now issues it (`f1a2d7b`) |

## Third-party dependencies

Full inventory and licences in `THIRD_PARTY_NOTICES.md` and `LICENSE_REVIEW.md`. The notable
addition for this work is **HiGHS 1.16** (MIT licence), used as a WebAssembly build.
