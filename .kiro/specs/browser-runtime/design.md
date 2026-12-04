# Browser runtime - technical design

## One application, two transports
app/routes/control.tsx is shared. The browser build aliases the framework's action hooks to
pages/hooks.ts, which dispatches the same action names into pages/store.ts instead of the server.
Domain logic in lib/ is imported unchanged by both editions, so there is no second copy of the
engine to drift.

## Persistence
IndexedDB, one state record, accessed through a read-modify-write transaction. Every mutating action
re-reads the current revision inside the transaction and aborts if it moved, which is the browser
analogue of the server's FOR UPDATE revision guard.

## Solver in the browser
lib/optimizer-browser.worker.ts loads HiGHS and resolves the .wasm through
new URL(wasmUrl, self.location.href), so it works under the GitHub Pages project subpath. The Vite
config sets base to the repository path.

## Documented differences from the local edition
No shared PostgreSQL, no authentication or multi-user accounts, no server-side agent runtime, no
Ollama. The browser analyst, when enabled, talks directly to a provider with a session-only key that
is never persisted.
