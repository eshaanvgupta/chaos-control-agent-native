import { allocationSchema, optionsSchema, type Allocation, type Options, type Plan, type Snapshot } from './model';
import { evaluate, optimize } from './engine';
import { reservedUsage, resourceKey, settingsSchema, spendLimit, timeKey, type SolverEvidence } from './optimizer-settings';

function check(condition:unknown, label:string): asserts condition {
  if(!condition) throw new Error(`Plan verification failed: ${label}`);
}
/** Reconstruct the physical schedule independently of the MIP matrix and its reported primal residuals. */
export function verifyAllocations(s:Snapshot, options:Options, evidence:SolverEvidence, allocations:Allocation[]):Plan {
  // The stamp is issued here and nowhere else, so no caller can assert verification it did not earn.
  evidence.verified=false;
  const g=settingsSchema.parse(evidence.settings), o=optionsSchema.parse(options);
  check(g.reserveCents<=g.cashCents,'opening cash is below reserve');
  check(['Optimal','Feasible','Time limit reached'].includes(evidence.status),'no solver incumbent');
  const remainingInventory=structuredClone(s.inventory),remainingSuppliers=structuredClone(s.suppliers);
  const stocks=new Map(remainingInventory.map(i=>[resourceKey(i.warehouseId,i.sku),i]));
  const suppliers=new Map(remainingSuppliers.map(p=>[resourceKey(p.id,p.sku),p]));
  const warehouses=new Map(s.warehouses.map(w=>[w.id,w])), lanes=new Map(s.lanes.map(l=>[l.id,l])), orders=new Map(s.orders.map(r=>[r.id,r]));
  const used=reservedUsage(s), scheduled=new Map<string,number>();
  const initialStock=new Map<string,number>();
  for(const i of s.inventory) initialStock.set(i.warehouseId,(initialStock.get(i.warehouseId)??0)+i.quantity);
  let cost=0;
  function consume(map:Map<string,number>, key:string, q:number, limit:number, description:string) {
    const next=(map.get(key)??0)+q;
    check(next<=limit,description);
    map.set(key,next);
  }
  for(const raw of allocations) {
    const a=allocationSchema.parse(raw), order=orders.get(a.orderId), wh=warehouses.get(a.warehouseId);
    check(order && order.sku===a.sku && wh?.active,'order, product or active handling warehouse');
    const quantity=a.quantity, key=resourceKey(a.source,a.sku);
    consume(scheduled,order.id,quantity,order.quantity-order.fulfilled,'demand');
    const moves=a.source!==wh.id, count=moves?2:1;
    check(a.laneIds.length===count && a.laneDepartures.length===count,'path dimensions');
    let node=a.source, minDay=s.day, unitCost=0;
    if(a.purchase) {
      const supplier=suppliers.get(key);
      check(o.allowPurchases && moves && supplier && supplier.id!==g.excludeSupplier && supplier.quantity>=quantity,'supplier capacity or sourcing restriction');
      supplier.quantity-=quantity; minDay+=supplier.leadDays; unitCost+=supplier.unitCents;
    } else {
      const stock=stocks.get(key);
      check(warehouses.get(a.source)?.active && stock && stock.quantity>=quantity,'available inventory');
      stock.quantity-=quantity;
    }
    for(const [i,id] of a.laneIds.entries()) {
      const l=lanes.get(id), depart=a.laneDepartures[i]!;
      check(l && !l.blocked && l.from===node && l.to===(i===count-1?order.zone:wh.id),'lane continuity');
      check(i===0?depart>=minDay:depart===minDay,'lead time or connection');
      consume(used.lanes,timeKey(l.id,depart),quantity,l.capacity,'route capacity');
      const handle=warehouses.get(node);
      if(handle) consume(used.docks,timeKey(node,depart),quantity,handle.dailyCapacity,'warehouse throughput');
      minDay=depart+l.days;node=l.to;unitCost+=l.unitCents;
    }
    if(moves) consume(used.inbound,wh.id,quantity,wh.capacity-(initialStock.get(wh.id)??0),'storage headroom');
    check(minDay===a.arrivalDay && minDay<=s.day+o.horizon && minDay<=order.dueDay,'arrival or deadline');
    check(unitCost===a.unitCents,'landed cost');
    cost+=quantity*unitCost;
    check(Number.isSafeInteger(cost) && cost<=spendLimit(o,g),'cash or budget');
  }
  const metrics=evaluate(s,allocations,cost);
  check(metrics.fulfilledUnits-metrics.lateUnits>=Math.ceil(metrics.units*g.targetPct/100),'minimum on-time unit service');
  evidence.verified=true;
  return {
    strategy:'OPTIMIZED',options:o,allocations,remainingInventory,remainingSuppliers,metrics,solver:evidence,
    reasons:s.orders.filter(r=>r.fulfilled+(scheduled.get(r.id)??0)<r.quantity).slice(0,20).map(r=>`${r.id}: on-time units remain unserved in this solution.`),
    assumptions:[
      'Integer units on active direct and one-intermediate-warehouse paths. All new deliveries must arrive by deadline and horizon.',
      'Costs include modeled transportation and supplier purchases. Opening stock has no new procurement charge.',
      'Existing allocations reserve demand, dated processing and route capacity. Inbound stock must fit the opening storage headroom.',
      'All recovery costs use opening working capital; customer receipts do not fund new purchases inside this model.',
    ],
  };
}
export function reconstructPlan(snapshot:Snapshot, plan:Plan):Plan {
  if(plan.strategy!=='OPTIMIZED') return optimize(snapshot,plan.strategy,optionsSchema.parse(plan.options));
  check(plan.solver?.verified,'missing independently verified solver result');
  return verifyAllocations(snapshot,plan.options,plan.solver,plan.allocations);
}
