# Installation

## Requirements

Node.js >= 22.22.0 and pnpm 10.29.1 (`corepack enable` provides it). Windows, macOS and Linux all
work; the project was developed and verified on Windows 11.

## Clone and install

```bash
git clone https://github.com/eshaanvgupta/chaos-control-agent-native.git
cd chaos-control-agent-native
corepack enable
pnpm install --frozen-lockfile
```

The Kiroween 2026 Apocalypse Protocol implementation was merged into `main` via PR #1.

## Option A - the static browser edition (no backend, no keys)

```bash
pnpm build:pages      # outputs dist-pages/ (subpath /chaos-control-agent-native/)
pnpm build:pages:root # outputs dist-pages/ for root hosting (/)
pnpm preview:pages    # serves http://127.0.0.1:4173/chaos-control-agent-native/
```

Everything numerical works here: missions, crisis injection, the mixed-integer solver, Monte Carlo,
the financial model, branching, approvals, simulated execution, import, export and reports. State
persists in IndexedDB.

For local development with hot reload: `pnpm dev:pages`.

## Option B - the full local application

```bash
pnpm dev              # Agent-Native dev server
```

Adds PostgreSQL (PGlite) persistence, authentication, the server-side agent runtime and the
Agent-Native console. Copy `.env.example` to `.env` first if you want to change defaults; no API key
is required for any numerical feature.

Production build and start:

```bash
pnpm build
pnpm start
```

A `Dockerfile` is present for the containerised variant.

## Optional local AI (not required)

```bash
pnpm ollama:setup     # checks for Ollama, starts a loopback service, installs qwen3:1.7b
pnpm dev:ollama
```

The simulation, optimization and financial analysis never require a model provider. Model-backed
chat is an optional layer.

## Verification commands

```bash
pnpm typecheck                                  # strict TypeScript
pnpm test                                       # 99 unit, property and benchmark tests
pnpm vitest run tests/properties.test.ts   # ~14,000 generated cases
pnpm vitest run tests/benchmarks.test.ts        # mathematical validation
pnpm vitest run tests/performance.test.ts       # writes .tmp/performance.json
pnpm test:e2e                                   # Playwright, requires browsers installed
pnpm agent-native:doctor                        # framework health check
```

## Windows note

`node-pty` requires a native toolchain. If `pnpm install` fails to build it, the numerical product
is unaffected - it is used only by the framework's terminal feature.
