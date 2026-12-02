# Steering: TypeScript conventions

- Strict mode with `exactOptionalPropertyTypes`. An optional prop that may receive `undefined` is
  typed `?: T | undefined`.
- Class members that override a base member carry `override`.
- Validate every external input with Zod at the boundary: imports, action arguments, restored
  browser state, solver settings. Parse, do not cast.
- No `any` in domain code. Prefer a discriminated union over a boolean pair.
- Derive types from schemas (`z.infer`) so the runtime check and the static type cannot diverge.
- Keep the existing dense formatting of the file being edited. Do not reformat a file wholesale as
  part of a feature change.
