# Monte Carlo engine - requirements

- R1 Support sample counts of 100, 500, 1,000, 5,000 and 10,000.
- R2 Run off the main thread with progress reporting and cancellation.
- R3 Be reproducible: a seed and a sample index SHALL determine the trajectory exactly.
- R4 Support uniform, triangular, truncated normal, truncated lognormal, Bernoulli and discrete
  categorical distributions over demand, procurement cost, fuel, supplier delay, transport delay,
  equipment downtime, recovery duration, payment timing and cancellation.
- R5 Reject distributions whose support leaves physically possible bounds.
- R6 Report mean, median, standard deviation, min, max, P5, P25, P75, P95, probability of service
  breach, probability of cash depletion, expected revenue loss, expected recovery cost, Value at
  Risk, Conditional Value at Risk and a model-conditional survival probability.
- R7 Display sample count and seed beside every result.
- R8 Evaluate fixed policies across scenarios by default; never run a full MIP per sample.

## Acceptance criteria
- A1 Identical seed and sample index produce an identical trajectory.
- A2 Closed-form quantiles match the inverse-CDF implementation for every distribution.
- A3 VaR and CVaR match a hand-calculated empirical tail; CVaR is never below VaR.
- A4 Survival probability equals the share of samples meeting the configured thresholds.
- A5 Progress is monotone and finishes exactly on the requested count.
- A6 Survival is never described as a calibrated forecast.
