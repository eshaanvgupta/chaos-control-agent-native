# Steering: performance

- Acknowledge a user action within 100 ms. Never exceed 400 ms before visible feedback.
- Monte Carlo and solver work run in Web Workers with progress and real cancellation. Terminating a
  worker must leave no orphaned state, and a superseded worker's message is ignored.
- Memoize derived metrics on the inputs that produce them. Recomputing three policy trajectories on
  every keystroke is a defect.
- Lazy-load the heavy routes. The solver WASM and the rehearsal bundle are not in the entry chunk.
- Virtualize or cap long tables. A ledger view is scroll-bounded, not unbounded.
- Clean up timers, listeners and workers on unmount.
- Measure before claiming. Never publish a benchmark number that was not actually observed.
