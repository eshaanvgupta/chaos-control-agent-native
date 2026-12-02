# Optimization engine - technical design

## Solver choice
HiGHS 1.16 compiled to WebAssembly (the `highs` npm package). Chosen because it is a maintained
open-source mixed-integer solver with a WASM build, so the same solver runs in the browser and in
Node with no server component and no licence cost. A hosted solver was rejected because it would
require a paid key and a network round trip.

## Module layout
| File | Responsibility |
| --- | --- |
| lib/optimizer-settings.ts | Settings schema, objectives, spend limit, reserved-usage ledger, perturbations |
| lib/optimizer-model.ts | Builds the CSC matrix: one column per (order, route, departure day) |
| lib/optimizer.ts | Drives HiGHS, maps model status to evidence, rejects bad incumbents |
| lib/optimizer-verify.ts | Independent physical re-derivation; issues the verification stamp |
| lib/optimizer-client.ts, lib/optimizer-browser.worker.ts | Browser Web Worker transport |
| server/lib/optimizer-runtime.ts | Cached Node runtime |

## Formulation
One integer column per (order, route, departure day). Routes are direct warehouse-to-zone paths and
one-intermediate-warehouse paths, including supplier purchases.

Rows:
- one demand row per order, upper bound = outstanding units;
- one availability row per (source, sku);
- one row per (lane, day) and per (warehouse, day), each reduced by capacity already reserved by
  committed allocations;
- one inbound-storage row per receiving warehouse;
- one global service row with a lower bound derived from the service floor;
- one global spend row bounded by min(budget, cash - reserve).

Objectives share a single consistent unit per solve. The balanced objective normalizes service,
revenue and cost by demand, total sales value and the spend limit respectively before weighting, so
quantities with different units are never summed raw.

## Verification boundary
verifyAllocations walks each allocation leg by leg, recomputing the landed cost, the earliest
feasible departure, the arrival day and every capacity draw from the snapshot alone. It never reads
the solver's own row values. It clears evidence.verified on entry and sets it only on success, so
the stamp is issued by the code that earned it.

## Integer sensitivity
Classical LP shadow prices and reduced costs are not reported, because the model has integer
decisions and those quantities would be misleading. Sensitivity instead tightens one input by a
fixed amount and re-solves the whole integer program. Sensitivity results are never stored as
approvable plans.
