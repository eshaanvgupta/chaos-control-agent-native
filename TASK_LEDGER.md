# Task ledger

Resumable record of the CHAOS//CONTROL: APOCALYPSE PROTOCOL work. Branch
`kiroween-apocalypse-protocol`, baseline `fe70f1518bc56253ca0268f82953e2fa49653fe2`.

Legend: **[x]** done and verified · **[~]** done, not fully verified · **[!]** blocked on the owner
· **[ ]** not done.

## Completed

- [x] Inspect repository, record baseline commit and verification state (32 tests, both builds
      failing).
- [x] Confirm Kiro availability: `kiro-cli 3.8.1`, authenticated, headless verified.
- [x] **Write `app/components/rehearsal/rehearsal.css`** - imported but absent; broke both builds.
- [x] **Write `app/components/chaos/OptimizerPanel.tsx` + `optimizer.css`** - imported but absent.
- [x] Fix four strict-mode type errors (`override`, `exactOptionalPropertyTypes`, dead comparison).
- [x] **Fix the HiGHS `threads` option** that made every solve return "Solver error". The optimizer
      had never worked. (`2515345`)
- [x] `tests/fixtures.ts` - hand-checkable benchmark snapshots.
- [x] `tests/benchmarks.test.ts` - 12 problems with independently derived answers, one by
      exhaustive enumeration of 432 integer plans.
- [x] `tests/optimizer.test.ts` - 25 tests: statuses, 8 objectives, limits, 6 tampering attacks,
      5 adversarial boundary tests.
- [x] `tests/rehearsal.test.ts` - 16 tests: 24 crises, 8 missions, 3 difficulties, Monte Carlo.
- [x] `tests/properties.test.ts` - 11 fast-check invariants, ~14,000 cases at `FC_RUNS=1500`.
- [x] `tests/performance.test.ts` - measured runtimes to `.tmp/performance.json`.
- [x] Kiro session: verify benchmark B1 independently. Matched.
- [x] Kiro session: verify benchmark B2 independently. Matched.
- [x] Kiro session: verify VaR/CVaR/percentiles independently. Matched to the last digit.
- [x] Kiro session: adversarial review of the approval gate. 6 findings; 1 accepted, 5 rejected
      with documented reasons.
- [x] **Make `verifyAllocations` issue its own verification stamp** (accepted Kiro finding).
- [x] `.kiro/specs/` - 6 specifications, 18 files.
- [x] `.kiro/steering/` - 10 documents.
- [x] `.kiro/hooks/` + agent `hooks` blocks; valid event names established by control experiment.
- [x] Tighten both Kiro agents to least privilege; both validate against 3.8.1.
- [x] `docs/MATHEMATICAL_VALIDATION.md`, `docs/PERFORMANCE.md`, `docs/KIRO_USAGE.md`,
      `docs/KIRO_DEVELOPMENT_LOG.md`, `docs/KIROWEEN_SUBMISSION.md`.
- [x] `submission/kiroween/` - 22 documents.
- [x] `LICENSE.proposed` - prepared, not applied.
- [x] README rewritten for the new product identity.
- [x] Dependency audit; confirmed no vulnerable package reaches the static bundle.

- [x] `tests/pages/apocalypse.spec.ts` - browser end-to-end for the new screens. 9 Playwright
      tests pass against the real static build (solver, sweep, cascade, Monte Carlo, finance,
      council, debrief, mobile layout).
- [x] Capture and visually inspect 8 screenshots of the running application. Two defects found and
      fixed: `.cc dl` specificity collapsing the solver-evidence grid, and a malformed `+-67.5 pp`
      delta in the benchmark sentence. Both now have regression assertions.
- [x] Raise the HiGHS time limit from 4s to 12s so the browser edition can prove optimality. The
      WebAssembly worker needs ~9.7s on the 240-order dataset where Node needs ~0.7s; at 4s the
      browser honestly reported "Time limit reached" instead of "Optimal".

## Not done this session

- [ ] **Run the full-application end-to-end suite** (`tests/e2e/journeys.spec.ts`). It needs the
      Agent-Native dev server and a database. The browser-edition suites were run instead.
- [ ] **Record the demonstration video.** Script and storyboard are ready in
      `submission/kiroween/`. No footage has been shot and none has been fabricated.
- [ ] Move the three-policy trajectory recomputation off the main thread. Imperceptible at the
      seeded dataset size (4.4 ms each); would matter for a large import.

## Blocked on the owner

- [!] **Apply an open-source licence.** Blocker for Kiroween. `LICENSE.proposed` is ready; applying
      it grants irrevocable rights over the owner's November 2026 work, so it is the owner's call.
      See `submission/kiroween/LICENSE_REVIEW.md`.
- [!] **Deploy the branch.** Publishing externally needs authorisation, and the original Builder.io
      deployment must not be overwritten. Build artefacts and instructions are ready.
- [!] **Confirm Kiroween eligibility** against https://kiroween.devpost.com/rules. The rules were
      not retrieved in this session, so nothing in this repository asserts eligibility, a deadline,
      a video length or a category requirement.
- [!] **Confirm Builder.io hackathon terms** permit open-sourcing and resubmitting this work.

## Deferred by design

Each is recorded with its reason in the relevant `.kiro/specs/*/tasks.md`:
multi-intermediate-hop routing, copula-correlated continuous inputs, cross-product substitution
cascades, per-supplier multi-currency, specialist-to-specialist negotiation, cross-tab live sync.

## How to resume

```bash
git checkout kiroween-apocalypse-protocol
pnpm install --frozen-lockfile
pnpm typecheck && pnpm test          # expect clean, 99 passing
pnpm build && pnpm build:pages       # expect both to succeed
pnpm vitest run tests/benchmarks.test.ts   # regenerates .tmp/validation.json
```
