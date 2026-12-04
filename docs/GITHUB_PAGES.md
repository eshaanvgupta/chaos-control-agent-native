# GitHub Pages browser demo

The public browser edition uses the existing React screens, SVG network, TypeScript allocator, validation and CSV parser. It is a separately built static demo, not a claim that GitHub Pages hosts the native backend.

- Verified live address: https://eshaanvgupta.github.io/chaos-control-agent-native/
- Hosting source: the `gh-pages` branch, `/` folder, with `.nojekyll`.
- Navigation: hash routes, so shared links and refresh work under the repository subpath without server rewrites.
- Storage: per-browser IndexedDB. There is no shared account or remote database. Clearing site storage removes the local projects; export reports to retain a copy.
- Operations: the same `lib/engine.ts`, `lib/model.ts`, `lib/seed.ts` and `lib/import.ts` numerical code. A browser persistence adapter supplies the existing interface’s action hooks. Writes are read/modify/write IndexedDB transactions. Plan approval, revision checks, deterministic plan verification, simulated execution, undo, branches and audit records operate locally.
- AI: users can start an optional read-only browser analyst with their own OpenRouter or Groq key. A startup popup verifies the key and loads models directly from the selected provider. Keys stay in tab memory, never browser/project storage, and clear on refresh/disconnect. Questions and current mission records are sent to that provider only for requested analysis. Provider billing and limits apply. See [BYOK privacy and behavior](BYOK.md). Native model conversation, PostgreSQL synchronization, authentication and server authorization remain in the full app.

The full server build and original native actions are retained. The browser adapter does not replace or impersonate the framework runtime. Do not present the Pages edition alone as proof of a live Agent-Native model conversation; use the full app and a configured provider for that demo segment.

## Build and preview

```sh
pnpm install --frozen-lockfile
pnpm build:pages
pnpm preview:pages
```

Preview: http://127.0.0.1:4173/chaos-control-agent-native/.

```sh
pnpm exec playwright test --config playwright.pages.config.ts
```

The Pages browser suite (`tests/pages/`) runs **10 Playwright tests** against the compiled static build in `dist-pages`, covering landing/no-key entry, the Strategy Lab HiGHS WebAssembly solve and approval/execution flow, HTTP 200 loading of all `.wasm`/`.js`/`.css`/worker assets, sensitivity sweeps, cascade replay, Monte Carlo worker runs, financial reconciliation, mobile viewport checks, BYOK privacy/redaction, and IndexedDB persistence across reload.

- Original Builder.io November 2026 live site (preserved untouched): `https://eshaanvgupta.github.io/chaos-control-agent-native/` (`gh-pages` branch, commit `e0ac625d78bff6febe76bde8212d38c3167969a5`).
- Separate Kiroween deployment preparation: `pnpm build:pages -- --base=/<separate-repo>/` sets a custom subpath, and `pnpm build:pages:root` builds `dist-pages/` with `--base=/` for root static hosts (Netlify Drop, Vercel, Cloudflare Pages).

## Publish to a separate deployment (do not overwrite Builder.io version)

`scripts/deploy-pages.mjs` refuses to push to `eshaanvgupta/chaos-control-agent-native` (`gh-pages`) unless `--allow-overwrite-original` is explicitly passed. To deploy the Kiroween browser edition to a **separate** GitHub Pages repository:

```sh
# 1. Create a separate repository (e.g. eshaanvgupta/chaos-control-apocalypse-protocol)
# 2. Build with matching subpath and deploy:
pnpm build:pages -- --base=/chaos-control-apocalypse-protocol/
node scripts/deploy-pages.mjs --repo=eshaanvgupta/chaos-control-apocalypse-protocol
```

Or build for any root static host (Netlify Drop, Vercel, Cloudflare Pages) without GitHub Pages subpath configuration:

```sh
pnpm build:pages:root
# Upload dist-pages/ to your separate static host
```
