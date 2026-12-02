# Financial risk engine - requirements

- R1 Tie every financial movement to an operational event on the day it happens.
- R2 Track opening cash, revenue recognition, receivables, collections, procurement, transport,
  handling, fixed costs, emergency spend, contractual penalties, interest, gross profit, operating
  profit, working capital and closing cash.
- R3 Separate revenue recognition from cash collection with a configurable collection lag.
- R4 Use integer minor currency units throughout. No floating-point money.
- R5 Never double-count a cost or a loss.
- R6 Report cash runway, break-even revenue, cumulative losses, liquidity at risk, revenue at risk,
  recovery spend, expected loss, financial recovery day, working capital requirement and the
  probability of cash exhaustion.
- R7 Provide a cash waterfall, a daily cash timeline and a downloadable report.
- R8 Support a configurable display currency without implying a real FX conversion.

## Acceptance criteria
- A1 For every day: closing cash equals opening cash plus collections and financing minus
  procurement, transport, fixed, handling, penalty, interest and emergency spend. Exactly, to the cent.
- A2 Closing receivables equal recognized revenue minus cash collected.
- A3 Every balance remains a safe integer; the run aborts rather than silently losing precision.
- A4 A1 and A2 hold across all eight missions and all three difficulties.
