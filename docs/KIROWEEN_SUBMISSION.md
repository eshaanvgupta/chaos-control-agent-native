# Kiroween 2026 submission

**Project:** CHAOS//CONTROL: APOCALYPSE PROTOCOL
**Category:** Frankenstein
**Tagline:** Don't predict the apocalypse. Rehearse it.

The full submission package is in [`submission/kiroween/`](../submission/kiroween/) - 22 documents.
This page is the index and the honest summary.

## Start here

| If you want to | Read |
| --- | --- |
| Run it in five minutes | [`JUDGE_QUICKSTART.md`](../submission/kiroween/JUDGE_QUICKSTART.md) |
| Know why it is a Frankenstein | [`FRANKENSTEIN_CATEGORY.md`](../submission/kiroween/FRANKENSTEIN_CATEGORY.md) |
| Check the mathematics | [`MATHEMATICAL_VALIDATION.md`](MATHEMATICAL_VALIDATION.md) |
| Check what Kiro actually did | [`KIRO_DEVELOPMENT_LOG.md`](KIRO_DEVELOPMENT_LOG.md) |
| Know what is reused | [`DEVELOPMENT_DISCLOSURE.md`](../submission/kiroween/DEVELOPMENT_DISCLOSURE.md) |
| Know what does not work | [`LIMITATIONS.md`](../submission/kiroween/LIMITATIONS.md) |

## Disclosure, up front

This is **not a new project**. CHAOS//CONTROL was built in November 2026 for the Builder.io
Agent-Native Hackathon. The Kiroween work was developed on `kiroween-apocalypse-protocol` from
baseline commit `fe70f1518bc56253ca0268f82953e2fa49653fe2` (2026-11-10) and merged into `main`
via PR #1 (`2e2f54c`). The original baseline commit and the original `gh-pages` public deployment
(`e0ac625`) remain preserved and untouched.

## Kiro was available, and was used

`kiro-cli 3.8.1`, installed and authenticated. Six specifications, ten steering documents and
hooks validated against the installed version. Kiro independently verified three benchmark
families with no access to the source code, and a read-only review agent found one genuine
weakness in the plan approval gate that was fixed.

Kiro wrote no application code. That is stated plainly rather than inflated.

## What was found and fixed

The branch did not work when this session began:

1. The build was broken - two imported files did not exist.
2. The mixed-integer optimizer, the project's headline feature, **had never once run**. An
   unsupported HiGHS option made every solve return "Solver error".
3. `fast-check` was a declared dependency with zero property tests.

All three are fixed and the fixes are disclosed in
[`DEVELOPMENT_DISCLOSURE.md`](../submission/kiroween/DEVELOPMENT_DISCLOSURE.md).

## Verified

| | |
| --- | --- |
| Tests | 99 passing in 9 files, up from 32 in 4 |
| Property-based cases | ~14,000 at `FC_RUNS=1500` across 11 invariants |
| Mathematical benchmarks | 12 of 12 agree with independently derived answers |
| Financial reconciliation | 0-cent discrepancy across all 8 missions |
| Type checking | clean, strict with `exactOptionalPropertyTypes` |
| Builds | both the server application and the static edition |
| Browser end-to-end | 10 Playwright tests passing against the real static build |
| Screenshots | 8 captured from the running app and inspected; 2 defects found and fixed |
| Solver | Optimal, MIP gap 0, 6,870 variables, residual 0 |

## Local delivery and submission status

The Windows checkout passed three native server journeys (`pnpm test:e2e`), including guest access, cross-workspace denial, HiGHS approval and simulated execution, plus ten static browser journeys (`playwright.pages.config.ts`). The [demo walkthrough](../submission/kiroween/media/kiroween-demo.mp4) (and earlier [31-second recording](../submission/kiroween/media/local-walkthrough.webm)) shows the browser edition and Kiro artifacts. The MIT License (`LICENSE`) is applied with owner authorization. Separate public deployment and final Devpost entry submission require owner action. See the [submission checklist](../submission/kiroween/SUBMISSION_CHECKLIST.md) and [Devpost submission package](../submission/kiroween/DEVPOST_SUBMISSION.md).
