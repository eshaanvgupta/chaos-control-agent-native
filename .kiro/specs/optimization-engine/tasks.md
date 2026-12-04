# Optimization engine - implementation tasks

- [x] T1 Add the HiGHS WebAssembly dependency and a cached Node runtime.
- [x] T2 Define the settings schema, the eight objectives and the spend-limit rule.
- [x] T3 Build the reserved-usage ledger from allocations already committed on the snapshot.
- [x] T4 Build the time-indexed CSC matrix with a bounded column count.
- [x] T5 Drive HiGHS and map model status to real solver evidence.
- [x] T6 Reject non-integral or residual-violating incumbents.
- [x] T7 Write the independent physical verifier.
- [x] T8 Expose binding constraints, gap, runtime, variable and constraint counts.
- [x] T9 Add the controlled perturbation sweep.
- [x] T10 Build the Strategy Laboratory UI with honest status wording and a benchmark table.
- [x] T11 Fix the HiGHS threads option that made every solve fail.
- [x] T12 Make the verifier issue its own verification stamp.
- [x] T13 Benchmark against no intervention and the three greedy strategies on one snapshot.
- [ ] T14 Multi-intermediate-hop routing (more than one transfer warehouse per path). Deferred:
      the column count grows too fast for a browser-side solve at the current dataset size.
