# Steering: dependency management

- Prefer a maintained open-source library over a hosted service. The product must run with no paid
  key.
- A new dependency must justify itself against the bundle it adds. The solver WASM earns its size;
  a utility that replaces ten lines does not.
- Pin the lockfile and install with `--frozen-lockfile` in any reproducible context.
- Audit with the package manager's own tooling. Fix what is actionable; do not take a breaking
  major upgrade to silence an advisory that does not apply.
- Record third-party licences in `THIRD_PARTY_NOTICES.md` and keep it current when a dependency is
  added.
- Do not vendor a dependency's source into `lib/`.
