# Development disclosure

## The project is not new

CHAOS//CONTROL was built in **November 2026** for the **Builder.io Agent-Native Hackathon**. That
work is public and is not being passed off as new.

| Item | Value |
| --- | --- |
| Original repository | https://github.com/eshaanvgupta/chaos-control-agent-native |
| Original public deployment | https://eshaanvgupta.github.io/chaos-control-agent-native/ |
| Original development dates | 9-10 November 2026 |
| Original hackathon | Builder.io Agent-Native Hackathon |
| **Baseline commit for Kiroween work** | `fe70f1518bc56253ca0268f82953e2fa49653fe2` ("Add session-only bring-your-own-key browser AI and local Ollama setup", 2026-11-10) |
| Kiroween development branch | `kiroween-apocalypse-protocol` |
| Kiroween development date | 2 December 2026 |

The original baseline commit `fe70f1518bc56253ca0268f82953e2fa49653fe2` has not been force-pushed or rewritten, and the original `gh-pages` public deployment (`e0ac625`) has not been modified. The Kiroween 2026 branch `kiroween-apocalypse-protocol` was merged into `main` via PR #1 (`2e2f54c`). All original commit history and attribution is preserved.

## Who built what

**Human author:** Eshaan Gupta. Original project concept, the November 2026 implementation, and
direction of the Kiroween evolution.

**Claude Opus 5 (Claude Code), 2 December 2026:** Defect diagnosis and repair, the restored
interface layer, the test suite, the Kiro specifications and steering, and the documentation. All
commits on the branch carry `Co-Authored-By: Claude Opus 5`.

**Kiro CLI 3.8.1:** Independent numerical verification and adversarial security review. See
`KIRO_USAGE.md`. Kiro wrote no application code.

## What existed at the baseline commit

See `PREEXISTING_CODE.md` for the file-level breakdown. In summary: the Agent-Native scaffold, the
operational digital twin, the greedy recovery allocator, crisis injection, scenario branching,
human approval and governed execution, audit and replay, CSV import, PGlite persistence, the
GitHub Pages browser edition, and the original Vitest/Playwright infrastructure.

## What the Kiroween branch added

Work committed on `kiroween-apocalypse-protocol`, in order:

| Commit | Contribution |
| --- | --- |
| `f122755` | HiGHS WebAssembly solver, the time-indexed integer model, the independent verifier, the Monte Carlo rehearsal engine, the 24-crisis cascade engine, the financial engine, 8 missions, 3 difficulties, and the `fast-check` dependency |
| `e5ffc40` | Restored the rehearsal stylesheet and built the Strategy Laboratory panel, both of which were missing and broke the build; fixed four strict-mode type errors |
| `2515345` | Fixed the HiGHS option that had made every solve fail |
| `dc72d90` | Benchmark, optimizer, rehearsal and property-based test suites (32 -> 91 tests) |
| `f1a2d7b` | Verifier issues its own verification stamp, after a Kiro review finding; 5 adversarial tests |
| `ec5051c` | Six Kiro specifications, ten steering documents, validated hooks, mathematical validation and performance documentation |

## An important correction to the record

The commit `f122755` is titled "Add HiGHS WebAssembly solver and fast-check for numerical
invariants". Two parts of that claim did not hold when the Kiroween session began:

1. **The solver had never worked.** It passed an unsupported `threads` option to HiGHS; the
   resulting throw was swallowed by a generic handler, so every solve returned
   `status: "Solver error"`. Fixed in `2515345`.
2. **No property tests existed.** `fast-check` was a declared dependency with zero tests using it.
   Written in `dc72d90`.

Additionally, the branch did not build at all: `app/components/rehearsal/rehearsal.css` and
`app/components/chaos/OptimizerPanel.tsx` were imported but absent from disk. Both were written in
`e5ffc40`.

These are disclosed because a submission that quietly inherited those claims would be
misrepresenting pre-existing work as functional.

## AI assistance

This project was developed with substantial AI assistance (Claude Code as the implementation
agent, Kiro CLI as an independent verifier). That assistance is disclosed here, in every commit
trailer, and in `KIRO_USAGE.md`. Human direction, review and acceptance of every change rests with
the author.
