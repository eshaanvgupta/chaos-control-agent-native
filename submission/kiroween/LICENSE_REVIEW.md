# Licence review

## Status: APPLIED (MIT)

The repository is licensed under the **MIT License** at [`LICENSE`](../../LICENSE) (`Copyright (c) 2026 Eshaan Gupta`), with `"license": "MIT"` declared in [`package.json`](../../package.json), applied upon explicit owner authorization on December 4, 2026.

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

1. ~~Apply the MIT licence~~ — **Resolved** (MIT License applied at `LICENSE` and `package.json`).
2. Confirm no third-party asset in the repository carries a non-redistributable licence.
3. Confirm the Builder.io Agent-Native Hackathon imposes no licensing or exclusivity term that
   conflicts with open-sourcing this work.
