# Monte Carlo engine - technical design

## Randomness
Mulberry32, with the stream mixed per sample:
state = (seed XOR imul(sampleIndex + 1, 0x9e3779b1)). There is no shared mutable RNG, so sample i
is reproducible on its own and the loop order cannot change a result.

## Sampling
Every continuous distribution is drawn by inverting its conditional CDF on the truncation interval.
Normal and lognormal use a rational approximation of the normal CDF followed by 44 bisection steps.
There is no clipping, so no probability mass piles up at the endpoints. Variates outside [0,1) are
rejected rather than clamped.

## Policy evaluation, not per-sample optimization
The engine evaluates a fixed recovery policy (Conserve, Replenish, Expedite) across stochastic
scenarios. Running a mixed-integer optimization per sample would cost thousands of MIP solves and is
deliberately not the default. This distinction is stated in the interface so a reader cannot mistake
a policy sweep for stochastic programming.

## Statistics
Percentiles use linear interpolation at position (n-1)q. Standard deviation is the population form.
VaR is the empirical inverse CDF at the confidence level; CVaR averages the upper tail with
fractional boundary mass so it stays correct when n(1-c) is not an integer.

## Transport
lib/rehearsal/worker.ts runs the loop in a Web Worker and posts progress. The interface terminates
the worker to cancel, and ignores messages from a superseded worker so a late result cannot
overwrite a newer run.
