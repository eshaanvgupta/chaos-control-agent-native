# Steering: mathematical correctness

- Never label a result optimal unless the solver proved optimality. `Feasible`, `Time limit
  reached` and `Optimal` are different claims and must read differently in the interface.
- Every number shown to a user must be traceable to a model calculation. No placeholder metrics.
- Normalize before combining quantities with different units. A weighted objective that adds cents
  to units is a bug even if it runs.
- Integer models do not get classical LP shadow prices or reduced costs. Use controlled
  perturbation and re-solve instead, and say so where the numbers are displayed.
- Verify solver output independently before acting on it. Re-derive the physical schedule from the
  snapshot; never trust the solver's own row values as proof of feasibility.
- A benchmark comparison must hold the snapshot, budget and horizon identical across strategies.
- When the optimized result loses on a secondary metric, report it. The objective explains it.
- Probability output is conditional on the model and its inputs. Never present it as a calibrated
  forecast of reality.
