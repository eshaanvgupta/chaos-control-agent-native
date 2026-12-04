# Submission checklist

Legend: **[done]** verified · **[partial]** done but not fully verified · **[blocked]** needs the
author · **[no]** not done.

## Product

| Item | Status | Evidence |
| --- | --- | --- |
| Application installs | [done] | `pnpm install --frozen-lockfile` |
| Application builds (server) | [done] | `pnpm build` - "Build complete." |
| Application builds (static) | [done] | `pnpm build:pages` - built in 1.43 s |
| Type checking clean | [done] | `pnpm typecheck` - no diagnostics |
| Original workflows still function | [done] | 32 pre-existing tests still pass |
| Mathematical optimizer operational | [done] | Optimal, gap 0, 6,870 vars - `docs/PERFORMANCE.md` |
| Optimizer results independently validated | [done] | 12 benchmarks - `docs/MATHEMATICAL_VALIDATION.md` |
| Cascading crisis engine functions | [done] | 24 crises traced and measured - `tests/rehearsal.test.ts` |
| Monte Carlo functions | [done] | 100-10,000 samples, reproducible |
| Financial calculations reconcile | [done] | 0-cent discrepancy, 8 missions |
| Digital twin reacts to simulation events | [done] | Node and lane state driven by the event trace |
| Specialist workflows produce evidence | [done] | Six panels computed from live state |
| Browser build works with no paid key | [done] | Static edition, solver in a Web Worker |
| Missions playable end to end | [done] | 8 missions x 3 difficulties, all simulate |
| Business data import functions | [done] | Pre-existing, covered by `tests/engine.test.ts` |
| Approvals and execution secure | [done] | 6 governance tests in `tests/integration.test.ts` |
| Decision history and exports function | [done] | Pre-existing audit, undo, replay, JSON/CSV |
| No non-functional major buttons | [done] | Both missing components written; build proves no dead imports |
| No placeholder metrics | [done] | Every figure traces to a model calculation |
| No fabricated AI conversations | [done] | Deterministic panels labelled as such |
| No invented performance claims | [done] | All numbers measured; `docs/PERFORMANCE.md` |

## Testing

| Item | Status | Evidence |
| --- | --- | --- |
| Unit tests | [done] | 99 passing in 9 files |
| Property-based tests | [done] | 11 properties, ~14,000 cases at `FC_RUNS=1500` |
| Integration tests | [done] | 6, against real PGlite |
| Mathematical benchmarks | [done] | 12, one by exhaustive enumeration |
| Performance measurements | [done] | `.tmp/performance.json` |
| Browser end-to-end | [done] | 10 Playwright tests pass against the real static build |
| Visual screenshot inspection | [done] | 8 screenshots captured and inspected; 2 defects found and fixed |
| Full-application end-to-end | [no] | `tests/e2e/journeys.spec.ts` needs the dev server and a database |

## Kiro

| Item | Status | Evidence |
| --- | --- | --- |
| Kiro available and authenticated | [done] | `kiro-cli 3.8.1`, `whoami` succeeds |
| Non-interactive delegation used | [done] | 5 sessions logged |
| Least privilege enforced | [done] | `--trust-tools=` / `fs_read`; never `--trust-all-tools` |
| `.kiro/specs` (6) | [done] | 18 files |
| `.kiro/steering` (10) | [done] | 10 documents |
| `.kiro/hooks` configured and validated | [done] | Event names established by control experiment |
| Agents validate against installed version | [done] | `agent validate` exit 0 for both |
| Kiro performed real work | [done] | 3 verifications + 1 accepted code change |
| Usage and log documented | [done] | `docs/KIRO_USAGE.md`, `docs/KIRO_DEVELOPMENT_LOG.md` |
| No fabricated Kiro evidence | [done] | Every session transcribed from a real run |

## Documentation and submission

| Item | Status | Evidence |
| --- | --- | --- |
| README updated | [done] | Product identity, architecture, verification, limits |
| Architecture documentation | [done] | `TECHNICAL_ARCHITECTURE.md`, `.kiro/specs/*/design.md` |
| Mathematical methods documented | [done] | `docs/MATHEMATICAL_VALIDATION.md` |
| Judge quick-start | [done] | `JUDGE_QUICKSTART.md` |
| Submission package (22 files) | [done] | `submission/kiroween/` |
| Reuse disclosed | [done] | `DEVELOPMENT_DISCLOSURE.md`, `PREEXISTING_CODE.md` |
| Baseline commit recorded | [done] | `fe70f1518bc5...` |
| Limitations stated | [done] | `LIMITATIONS.md` |
| Task ledger | [done] | `TASK_LEDGER.md` at the repository root |

## Outstanding - author action required

| # | Item | Status | Why it is not done |
| --- | --- | --- | --- |
| 1 | **Apply an open-source licence** | [blocked] | Grants irrevocable rights over the author's pre-existing work. `LICENSE.proposed` is ready. |
| 2 | **Deploy the branch** | [blocked] | Publishing externally needs the owner's authorisation. The original deployment must not be overwritten. |
| 3 | Publish the video on YouTube and enter its public URL | Owner action | [Local recording](media/local-walkthrough.webm), 31.56 seconds. |
| 4 | Run the full local suite | Done | Three Playwright journeys passed with PGlite. |
| 5 | Confirm eligibility and disclose the original project | Owner action | Frankenstein permits combining different technologies. The new-project clause requires disclosure of prior work. Organizer eligibility remains unconfirmed. |
| 6 | **Confirm Builder.io hackathon terms allow this** | [blocked] | Author's knowledge, not verifiable from the repository. |

**DEPLOYMENT_STATUS: not deployed.** No public URL exists for the
`kiroween-apocalypse-protocol` branch at the time of writing.

The published deadline is December 4, 2026 at 2 pm Pacific (December 5 at 3:30 am IST). The rules require a public application URL, public licensed GitHub repository with root .kiro, public YouTube video and Kiro usage write-up. [Official rules](https://kiroween.devpost.com/rules)
