# Impact

## Who this is for

| Audience | What they get |
| --- | --- |
| Supply chain and operations managers | Rehearse a supplier failure before it happens; see which node is actually load-bearing |
| CFOs and treasury | Watch an operational disruption arrive in the cash balance, with runway and break-even |
| Risk and business continuity | A quantified tail: VaR, Conditional VaR, probability of cash exhaustion under stated thresholds |
| Manufacturing, logistics, FMCG, distribution, e-commerce | Import real data and test a real corridor |
| Management consultants | A reproducible, seeded model to anchor a resilience engagement |
| MBA students, universities, business schools | A free, no-key teaching instrument for operations research and risk |

## Why it matters

The analysis in this tool is not novel to operations research. What is novel is that it costs
nothing to run and takes minutes to start. A resilience study of the kind this performs is normally
a consulting engagement; here it is a browser tab. That changes who can ask the question, which is
the actual barrier.

For teaching, the value is that the mathematics is inspectable rather than hidden. A student can
change a service floor and watch the model become infeasible, perturb a budget and watch the
binding constraint change, or set a cost objective with no service floor and discover that the
optimal answer is to ship nothing. Those are the lessons that stick, and they are hard to stage in
a spreadsheet.

## Honest limits on the impact claim

- The datasets shipped with the application are **synthetic** and labelled as such. No real company
  data is included.
- Survival probabilities are conditional on the chosen model and inputs. They are not calibrated
  forecasts and must not be used as one.
- The financial model is a management-accounting simulation, not a statutory reporting system.
- There are **no users, no customers and no revenue**. This is a hackathon project. Nothing in this
  submission should be read as traction.
