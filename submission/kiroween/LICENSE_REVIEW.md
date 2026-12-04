# Licence review

## Status: BLOCKER - unresolved

The repository contains **no licence file**. Kiroween requires appropriate open-source licensing.
This is the single outstanding item that the author must resolve personally.

## Why it has not been resolved automatically

Applying an open-source licence grants irrevocable rights over the author's pre-existing work -
the November 2026 Builder.io hackathon implementation, which is the majority of the domain model,
the greedy allocator, the seeded dataset, the import pipeline, the governance layer and the
original interface. That is the author's property and the author's decision. It has therefore been
**prepared but not applied**.

## What is prepared

`LICENSE.proposed` at the repository root contains a complete MIT licence text with a
`<YEAR> <COPYRIGHT HOLDER>` placeholder.

## To resolve

```bash
# 1. Confirm you intend to license ALL of this repository, including the November 2026 work.
# 2. Fill in the year and your legal name, then:
git mv LICENSE.proposed LICENSE
#    edit LICENSE to replace <YEAR> and <COPYRIGHT HOLDER>
git add LICENSE && git commit -m "Add MIT licence"
```

Then add `"license": "MIT"` to `package.json`, which currently declares `"private": true` and no
licence field.

## Third-party licence inventory

The notable addition for the Kiroween work:

| Package | Version | Licence | Use |
| --- | --- | --- | --- |
| `highs` | 1.16.0 | MIT | Mixed-integer solver, WebAssembly build |
| `fast-check` | 4.10.3 | MIT | Property-based testing (dev) |

Carried over from the baseline, all permissive (MIT / Apache-2.0 / ISC / BSD): React, React Router,
Vite, Zod, Drizzle ORM, PGlite, TanStack Query, Zustand, Radix UI, Tabler Icons, Papa Parse,
Vitest, Playwright, Tailwind CSS, and the Agent-Native framework packages.

Fonts are self-hosted via Fontsource and are all open-licensed:

| Font | Licence |
| --- | --- |
| Bungee | SIL Open Font License 1.1 |
| Space Grotesk | SIL Open Font License 1.1 |
| IBM Plex Mono | SIL Open Font License 1.1 |
| Inter (variable) | SIL Open Font License 1.1 |

All four are redistributable, and the SIL OFL requires the licence notice to travel with the font
files, which Fontsource packages include. `THIRD_PARTY_NOTICES.md` holds the full list.

## Confirmations still required from the author

1. Apply the MIT licence (or choose another) - **blocker**.
2. Confirm no third-party asset in the repository carries a non-redistributable licence.
3. Confirm the Builder.io Agent-Native Hackathon imposes no licensing or exclusivity term that
   conflicts with open-sourcing this work.
