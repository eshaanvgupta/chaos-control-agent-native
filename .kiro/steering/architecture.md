# Steering: architecture

- One domain layer. Everything numerical lives in `lib/` and is imported unchanged by the server
  application and the static browser edition. If logic has to exist twice, it is wrong.
- `lib/` must not import from `app/`, `server/` or `pages/`. The dependency arrow points inward only.
- Actions are the only data path. A screen never reaches the database directly.
- Screens exist for durable workflows. A transient interaction belongs in a panel, not a route.
- Heavy computation belongs in a Web Worker, never on the main thread.
- Prefer adding a bounded limit over an unbounded loop. Every enumeration states its ceiling and
  fails with an actionable message when the dataset exceeds it.
- No microservices, no paid hosted dependency, no mandatory external model provider.
