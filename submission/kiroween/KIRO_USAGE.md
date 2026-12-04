# Kiro usage (submission copy)

The authoritative records are `docs/KIRO_USAGE.md` and `docs/KIRO_DEVELOPMENT_LOG.md` in the
repository. This is the summary for a reviewer.

## Was Kiro available?

**Yes.** `kiro-cli 3.8.1`, installed and already authenticated on the development machine, running
non-interactively. This project is therefore not claiming Kiro compliance it could not achieve, and
is not excusing an absent integration.

## Structure in the repository

```
.kiro/
  agents/     numerical-review.json, verification-review.json   (both validate, both discovered)
  hooks/      README.md                                          (hooks live in the agent configs)
  specs/      optimization-engine, monte-carlo-engine, apocalypse-engine,
              financial-risk-engine, decision-intelligence, browser-runtime
              (each: requirements.md, design.md, tasks.md)
  steering/   architecture, mathematical-correctness, financial-integrity, typescript,
              security, accessibility, performance, testing, documentation, dependencies
```

## Hooks, validated against the installed version

Hook event names were not assumed. `kiro-cli agent validate` silently ignores an unknown top-level
key, so a zero exit code proves nothing on its own. A control experiment established that an
invented event name *inside* a real `hooks` block is rejected, which proves the key is
schema-checked:

```
"totallyNotARealKey": {...}        -> exit 0   (ignored, so validate alone is not proof)
"hooks": {"notAnEvent": [...]}     -> exit 1   (rejected: "did not match any variant")
```

Accepted in 3.8.1: `agentSpawn`, `userPromptSubmit`, `preToolUse`, `postToolUse`, `stop`.
Not accepted: `sessionStart`, `preCompact`. Wired: benchmarks on `agentSpawn`, typecheck on `stop`.

## Least privilege

`--trust-all-tools` was never used. `numerical-review` has `tools: []` and an explicit `fs_read`
**deny** over `./**`, because a cross-check is only worth having if the checker never saw the
implementation. `verification-review` has `fs_read` only, scoped to the domain trees, with `.env*`,
`*.pem` and `*.key` denied and `fs_write` and `execute_bash` denied outright.

No credential was printed into a log, a document or a commit. No paid subscription or credit was
purchased.

## What Kiro actually did

| Work | Result |
| --- | --- |
| Independent verification of benchmark B1 (transportation) | `total_cents=18000 L1_units=60 L2_units=40` - matched, and correctly named the binding constraint |
| Independent verification of benchmark B2 (supplier allocation) | `total_cents=18500 S1_units=30 S2_units=20` - matched |
| Independent verification of benchmark B9 (VaR, CVaR, percentiles) | `var95=94 cvar95=97`, `sd=1.4142135623730951` - matched to the last digit |
| Adversarial review of the approval gate | 10 attack questions; 2 PASS, 1 UNPROVEN, 6 FINDING |
| Accepted code change | 1 - the verifier now issues its own verification stamp (commit `f1a2d7b`) |
| Rejected findings | 5 - each premised on a tampered snapshot that no call path permits, or on mislabelling a user input as an exploit; each documented with the reason |
| Tests added because of the review | 5 adversarial boundary tests |

Kiro did not write application code. Its contribution was independence: an arithmetic checker that
had never seen the source agreeing with it three times, and a reviewer that found one real design
weakness in the security boundary.

**Nothing has been fabricated.** No invented session, transcript, screenshot or contribution
appears anywhere in this submission.
