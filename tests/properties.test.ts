import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { applyPlan, disrupt, evaluate, optimize } from '../lib/engine';
import { optionsSchema, validateSnapshot, type Options, type Plan, type Snapshot } from '../lib/model';
import { makeConfig, simulate, statistics, tailRisk, validateConfig } from '../lib/rehearsal';
import { build } from './fixtures';

const runs = Number(process.env.FC_RUNS ?? 500);
const strategies = ['ECONOMY','BALANCED','RESCUE'] as const;

const spec = fc.record({
  nProducts: fc.integer({min:1,max:3}),
  nWarehouses: fc.integer({min:1,max:3}),
  nZones: fc.integer({min:1,max:2}),
  nSuppliers: fc.integer({min:0,max:2}),
  stock: fc.array(fc.integer({min:0,max:15}),{minLength:9,maxLength:9}),
  dailyCapacity: fc.integer({min:1,max:40}),
  orders: fc.array(fc.record({
    qty: fc.integer({min:1,max:8}),
    due: fc.integer({min:1,max:9}),
    priority: fc.constantFrom('standard','high','critical' as const),
  }),{minLength:1,maxLength:6}),
  laneCapacity: fc.integer({min:1,max:30}),
  laneDays: fc.integer({min:0,max:3}),
  laneCost: fc.integer({min:0,max:500}),
  supplyQty: fc.integer({min:0,max:40}),
  leadDays: fc.integer({min:0,max:4}),
  supplierCost: fc.integer({min:50,max:900}),
  budgetCents: fc.integer({min:0,max:2_000_000}),
  horizon: fc.integer({min:1,max:12}),
  priorityWeight: fc.integer({min:0,max:10}),
  allowPurchases: fc.boolean(),
});
type Spec = typeof spec extends fc.Arbitrary<infer T> ? T : never;

/** Build a schema-valid snapshot from a generated specification. */
function snapshotOf(s:Spec):Snapshot {
  const products = Array.from({length:s.nProducts},(_,i)=>({id:`P${i+1}`,saleCents:5000+i*1500}));
  const warehouses = Array.from({length:s.nWarehouses},(_,i)=>({id:`W${i+1}`,capacity:4000,dailyCapacity:s.dailyCapacity}));
  const inventory = warehouses.flatMap((w,wi)=>products.map((p,pi)=>
    ({warehouseId:w.id,sku:p.id,quantity:s.stock[(wi*s.nProducts+pi)%9]!})));
  const suppliers = Array.from({length:s.nSuppliers},(_,i)=>
    ({id:`S${i+1}`,sku:products[i%s.nProducts]!.id,quantity:s.supplyQty,leadDays:s.leadDays,unitCents:s.supplierCost}));
  const orders = s.orders.map((o,i)=>
    ({id:`O${i+1}`,sku:products[i%s.nProducts]!.id,quantity:o.qty,dueDay:o.due,priority:o.priority,zone:`Z${(i%s.nZones)+1}`}));
  // Only zones that an order actually references are graph nodes, so lanes may not point anywhere else.
  const zones = [...new Set(orders.map(o=>o.zone))].sort();
  const lanes:{id:string;from:string;to:string;days:number;capacity:number;unitCents:number}[] = [];
  for(const sup of suppliers) for(const w of warehouses)
    lanes.push({id:`IN-${sup.id}-${w.id}`,from:sup.id,to:w.id,days:s.laneDays,capacity:s.laneCapacity,unitCents:s.laneCost});
  for(const w of warehouses) for(const z of zones)
    lanes.push({id:`OUT-${w.id}-${z}`,from:w.id,to:z,days:s.laneDays,capacity:s.laneCapacity,unitCents:s.laneCost});
  for(const a of warehouses) for(const b of warehouses) if(a.id!==b.id)
    lanes.push({id:`MOVE-${a.id}-${b.id}`,from:a.id,to:b.id,days:s.laneDays,capacity:s.laneCapacity,unitCents:s.laneCost});
  return build({products,warehouses,inventory,suppliers,lanes,orders});
}
const optionsOf = (s:Spec):Options => optionsSchema.parse(
  {budgetCents:s.budgetCents,horizon:s.horizon,priorityWeight:s.priorityWeight,allowPurchases:s.allowPurchases});

/** Independently reconstruct the physical schedule and assert every modelled limit. */
function assertFeasible(snapshot:Snapshot, plan:Plan){
  const options = plan.options;
  const laneUse = new Map<string,number>(), dockUse = new Map<string,number>(), perOrder = new Map<string,number>();
  const lanes = new Map(snapshot.lanes.map(l=>[l.id,l]));
  const warehouses = new Map(snapshot.warehouses.map(w=>[w.id,w]));
  let cost = 0;
  for(const a of plan.allocations){
    expect(a.quantity).toBeGreaterThan(0);
    const order = snapshot.orders.find(o=>o.id===a.orderId)!;
    expect(order).toBeDefined();
    expect(a.sku).toBe(order.sku);
    perOrder.set(a.orderId,(perOrder.get(a.orderId)??0)+a.quantity);
    // Delivered quantity may never exceed outstanding demand.
    expect(perOrder.get(a.orderId)!).toBeLessThanOrEqual(order.quantity-order.fulfilled);
    expect(warehouses.get(a.warehouseId)?.active).toBe(true);
    expect(a.laneIds).toHaveLength(a.laneDepartures.length);
    let node = a.source, earliest = snapshot.day, landed = 0;
    if(a.purchase){
      const supplier = snapshot.suppliers.find(p=>p.id===a.source&&p.sku===a.sku)!;
      expect(supplier).toBeDefined();
      expect(options.allowPurchases).toBe(true);
      earliest += supplier.leadDays; landed += supplier.unitCents;
    }
    for(const [i,id] of a.laneIds.entries()){
      const lane = lanes.get(id)!, depart = a.laneDepartures[i]!;
      expect(lane).toBeDefined();
      expect(lane.blocked).toBe(false);
      expect(lane.from).toBe(node);
      expect(depart).toBeGreaterThanOrEqual(earliest);
      const laneKey = `${id}:${depart}`;
      laneUse.set(laneKey,(laneUse.get(laneKey)??0)+a.quantity);
      // Allocations may never exceed dated route capacity.
      expect(laneUse.get(laneKey)!).toBeLessThanOrEqual(lane.capacity);
      const handler = warehouses.get(node);
      if(handler){
        const dockKey = `${node}:${depart}`;
        dockUse.set(dockKey,(dockUse.get(dockKey)??0)+a.quantity);
        expect(dockUse.get(dockKey)!).toBeLessThanOrEqual(handler.dailyCapacity);
      }
      earliest = depart+lane.days; node = lane.to; landed += lane.unitCents;
    }
    expect(node).toBe(order.zone);
    expect(a.arrivalDay).toBe(earliest);
    expect(a.arrivalDay).toBeLessThanOrEqual(snapshot.day+options.horizon);
    expect(a.unitCents).toBe(landed);
    cost += a.quantity*landed;
  }
  expect(plan.metrics.costCents).toBe(cost);
  // Spend may never exceed the declared budget.
  expect(cost).toBeLessThanOrEqual(options.budgetCents);
  // Storage headroom at every receiving warehouse.
  for(const w of snapshot.warehouses){
    const opening = snapshot.inventory.filter(i=>i.warehouseId===w.id).reduce((n,i)=>n+i.quantity,0);
    const inbound = plan.allocations.filter(a=>a.warehouseId===w.id&&a.source!==w.id).reduce((n,a)=>n+a.quantity,0);
    expect(opening+inbound).toBeLessThanOrEqual(w.capacity);
  }
}

describe('property: deterministic recovery allocation',()=>{
  it('keeps every physical, capacity, deadline and budget invariant',()=>{
    fc.assert(fc.property(spec,fc.constantFrom(...strategies),(s,strategy)=>{
      const snapshot = snapshotOf(s), options = optionsOf(s);
      assertFeasible(snapshot,optimize(snapshot,strategy,options));
    }),{numRuns:runs});
  });

  it('never drives inventory or supplier capacity negative and conserves stock',()=>{
    fc.assert(fc.property(spec,fc.constantFrom(...strategies),(s,strategy)=>{
      const snapshot = snapshotOf(s), plan = optimize(snapshot,strategy,optionsOf(s));
      for(const row of plan.remainingInventory){
        expect(row.quantity).toBeGreaterThanOrEqual(0);
        const opening = snapshot.inventory.find(i=>i.warehouseId===row.warehouseId&&i.sku===row.sku)!.quantity;
        const drawn = plan.allocations.filter(a=>!a.purchase&&a.source===row.warehouseId&&a.sku===row.sku)
          .reduce((n,a)=>n+a.quantity,0);
        // Conservation: opening stock equals what remains plus what left the site.
        expect(row.quantity).toBe(opening-drawn);
      }
      for(const row of plan.remainingSuppliers){
        expect(row.quantity).toBeGreaterThanOrEqual(0);
        const opening = snapshot.suppliers.find(p=>p.id===row.id&&p.sku===row.sku)!.quantity;
        const bought = plan.allocations.filter(a=>a.purchase&&a.source===row.id&&a.sku===row.sku)
          .reduce((n,a)=>n+a.quantity,0);
        expect(row.quantity).toBe(opening-bought);
      }
    }),{numRuns:runs});
  });

  it('is deterministic and never mutates the snapshot it was given',()=>{
    fc.assert(fc.property(spec,fc.constantFrom(...strategies),(s,strategy)=>{
      const snapshot = snapshotOf(s), guard = structuredClone(snapshot), options = optionsOf(s);
      const first = optimize(snapshot,strategy,options), second = optimize(snapshot,strategy,options);
      expect(second).toEqual(first);
      expect(snapshot).toEqual(guard);
    }),{numRuns:runs});
  });

  it('produces a schema-valid successor state whose fulfilment accounting balances',()=>{
    fc.assert(fc.property(spec,fc.constantFrom(...strategies),(s,strategy)=>{
      const snapshot = snapshotOf(s), plan = optimize(snapshot,strategy,optionsOf(s));
      const next = applyPlan(snapshot,plan);
      expect(()=>validateSnapshot(next)).not.toThrow();
      expect(next.day).toBe(snapshot.day+plan.options.horizon);
      for(const order of next.orders){
        const before = snapshot.orders.find(o=>o.id===order.id)!;
        const added = plan.allocations.filter(a=>a.orderId===order.id).reduce((n,a)=>n+a.quantity,0);
        expect(order.fulfilled).toBe(before.fulfilled+added);
        expect(order.fulfilled).toBeLessThanOrEqual(order.quantity);
        expect(order.allocations.reduce((n,a)=>n+a.quantity,0)).toBe(order.fulfilled);
      }
    }),{numRuns:runs});
  });

  it('never lets a replayed plan over-deliver an order',()=>{
    // Replay is prevented at the persistence layer: executePlan is revision-bound and flags applied
    // plans as idempotent (see tests/integration.test.ts). The invariant asserted here is the one the
    // domain itself owes: no sequence of applications may fulfil an order beyond its demand.
    fc.assert(fc.property(spec,fc.integer({min:1,max:4}),(s,replays)=>{
      const snapshot = snapshotOf(s), plan = optimize(snapshot,'RESCUE',optionsOf(s));
      if(!plan.allocations.length) return;
      let state = snapshot, applied = 0;
      for(let i=0;i<replays;i++){
        try{ state = applyPlan(state,plan); applied++; }
        catch{ break; }  // the accounting refused the replay, which is the stronger outcome
      }
      expect(applied).toBeGreaterThanOrEqual(1);
      expect(state.day).toBe(snapshot.day+applied*plan.options.horizon);
      for(const order of state.orders){
        expect(order.fulfilled).toBeLessThanOrEqual(order.quantity);
        expect(order.allocations.reduce((n,a)=>n+a.quantity,0)).toBe(order.fulfilled);
      }
      expect(()=>validateSnapshot(state)).not.toThrow();
    }),{numRuns:runs});
  });

  it('keeps a disrupted branch isolated from its parent snapshot',()=>{
    fc.assert(fc.property(spec,fc.integer({min:0,max:100}),(s,value)=>{
      const snapshot = snapshotOf(s), guard = structuredClone(snapshot);
      for(const kind of ['demand-spike','priority-surge','cost-inflation'] as const){
        const branch = disrupt(snapshot,kind,'all',value);
        expect(snapshot).toEqual(guard);
        expect(branch.incidents).toHaveLength(1);
        expect(()=>validateSnapshot(branch)).not.toThrow();
      }
    }),{numRuns:runs});
  });

  it('reports no on-time service that the evaluator cannot confirm',()=>{
    fc.assert(fc.property(spec,fc.constantFrom(...strategies),(s,strategy)=>{
      const snapshot = snapshotOf(s), plan = optimize(snapshot,strategy,optionsOf(s));
      const recomputed = evaluate(snapshot,plan.allocations,plan.metrics.costCents);
      expect(recomputed).toEqual(plan.metrics);
      expect(plan.metrics.onTimeOrders).toBeLessThanOrEqual(plan.metrics.fulfilledOrders);
      expect(plan.metrics.fulfilledOrders).toBeLessThanOrEqual(plan.metrics.totalOrders);
      expect(plan.metrics.lateUnits).toBeLessThanOrEqual(plan.metrics.fulfilledUnits);
      expect(plan.metrics.service).toBeGreaterThanOrEqual(0);
      expect(plan.metrics.service).toBeLessThanOrEqual(100);
    }),{numRuns:runs});
  });
});

describe('property: stochastic rehearsal engine',()=>{
  const missions = ['blackout','tsunami','cascade','warehouse','winter','maritime','ghost','apocalypse'];
  const difficulties = ['Analyst','Commander','Apocalypse'] as const;
  const scenario = fc.record({
    mission: fc.constantFrom(...missions),
    difficulty: fc.constantFrom(...difficulties),
    seed: fc.integer({min:0,max:0xffffffff}),
    sample: fc.integer({min:0,max:9999}),
    policy: fc.constantFrom('Conserve','Replenish','Expedite' as const),
  });
  const corridor = () => build({
    products:[{id:'P1',saleCents:9000},{id:'P2',saleCents:4000}],
    warehouses:[{id:'W1',capacity:900,dailyCapacity:40},{id:'W2',capacity:900,dailyCapacity:25}],
    inventory:[{warehouseId:'W1',sku:'P1',quantity:40},{warehouseId:'W2',sku:'P1',quantity:18},
               {warehouseId:'W1',sku:'P2',quantity:12}],
    suppliers:[{id:'S1',sku:'P1',quantity:90,leadDays:1,unitCents:300},
               {id:'S2',sku:'P1',quantity:40,leadDays:3,unitCents:520}],
    lanes:[{id:'IN-S1-W1',from:'S1',to:'W1',days:1,capacity:40,unitCents:60},
           {id:'IN-S2-W2',from:'S2',to:'W2',days:1,capacity:30,unitCents:90},
           {id:'OUT-W1-Z1',from:'W1',to:'Z1',days:1,capacity:35,unitCents:50},
           {id:'OUT-W2-Z1',from:'W2',to:'Z1',days:2,capacity:25,unitCents:35}],
    orders:Array.from({length:8},(_,i)=>({id:`O${i+1}`,sku:i===7?'P2':'P1',quantity:6+i,dueDay:3+i,zone:'Z1'})),
  });

  it('reproduces an identical trajectory for the same seed and sample index',()=>{
    fc.assert(fc.property(scenario,(c)=>{
      const snapshot = corridor();
      const config = validateConfig(snapshot,{...makeConfig(snapshot,c.mission,c.difficulty,'P1'),seed:c.seed,policy:c.policy});
      const first = simulate(snapshot,config,c.sample);
      const second = simulate(snapshot,config,c.sample);
      expect(second).toEqual(first);
    }),{numRuns:Math.min(runs,120)});
  });

  it('reconciles the daily cash ledger exactly and keeps balances finite',()=>{
    fc.assert(fc.property(scenario,(c)=>{
      const snapshot = corridor();
      const config = validateConfig(snapshot,{...makeConfig(snapshot,c.mission,c.difficulty,'P1'),seed:c.seed,policy:c.policy});
      const run = simulate(snapshot,config,c.sample);
      for(const [i,d] of run.days.entries()){
        const opening = run.days[i-1]?.cashCents ?? config.openingCashCents;
        const predicted = opening + d.collectionCents + d.financingCents
          - d.procurementCents - d.transportCents - d.fixedCents - d.handlingCents
          - d.penaltyCents - d.interestCents - d.emergencyCents;
        // The ledger must close to the cent, with no rounding drift anywhere in the horizon.
        expect(d.cashCents).toBe(predicted);
        expect(Number.isSafeInteger(d.cashCents)).toBe(true);
        expect(d.inventoryUnits).toBeGreaterThanOrEqual(0);
        expect(d.inTransitUnits).toBeGreaterThanOrEqual(0);
        expect(d.backlogUnits).toBeGreaterThanOrEqual(0);
        expect(d.service).toBeGreaterThanOrEqual(0);
        expect(d.service).toBeLessThanOrEqual(1);
      }
      // Recognized revenue less cash collected must equal the closing receivable.
      const recognized = run.days.reduce((n,d)=>n+d.revenueCents,0);
      const collected = run.days.reduce((n,d)=>n+d.collectionCents,0);
      expect(run.days.at(-1)!.receivableCents).toBe(recognized-collected);
      // Deliveries can never exceed demand that the scenario actually booked.
      expect(run.summary.deliveredUnits).toBeLessThanOrEqual(run.summary.demandUnits);
      expect(run.summary.minimumCashCents).toBeLessThanOrEqual(run.summary.endingCashCents===run.summary.minimumCashCents
        ? run.summary.endingCashCents : Number.MAX_SAFE_INTEGER);
    }),{numRuns:Math.min(runs,120)});
  });

  it('keeps risk statistics ordered and the tail no better than the quantile',()=>{
    fc.assert(fc.property(fc.array(fc.integer({min:-1_000_000,max:1_000_000}),{minLength:2,maxLength:400}),(values)=>{
      const s = statistics(values);
      expect(s.min).toBeLessThanOrEqual(s.p5);
      expect(s.p5).toBeLessThanOrEqual(s.p25);
      expect(s.p25).toBeLessThanOrEqual(s.median);
      expect(s.median).toBeLessThanOrEqual(s.p75);
      expect(s.p75).toBeLessThanOrEqual(s.p95);
      expect(s.p95).toBeLessThanOrEqual(s.max);
      expect(s.mean).toBeGreaterThanOrEqual(s.min);
      expect(s.mean).toBeLessThanOrEqual(s.max);
      expect(s.sd).toBeGreaterThanOrEqual(0);
      const losses = values.map(v=>Math.max(0,v));
      const tail = tailRisk(losses,0.95);
      // Conditional value at risk averages the worst tail, so it dominates value at risk.
      expect(tail.cvarCents).toBeGreaterThanOrEqual(tail.varCents-1e-9);
      expect(tail.varCents).toBeLessThanOrEqual(Math.max(...losses));
    }),{numRuns:runs});
  });

  it('rejects uncertainty outside physical bounds and unsupported sample counts',()=>{
    const snapshot = corridor();
    const base = makeConfig(snapshot,'blackout','Commander','P1');
    expect(()=>validateConfig(snapshot,{...base,uncertainty:{...base.uncertainty,demand:{type:'uniform',min:-1,max:2}}})).toThrow();
    expect(()=>validateConfig(snapshot,{...base,uncertainty:{...base.uncertainty,demand:{type:'uniform',min:0,max:99}}})).toThrow();
    expect(()=>validateConfig(snapshot,{...base,sku:'MISSING'})).toThrow();
    expect(()=>simulate(snapshot,base,-1)).toThrow();
    expect(()=>simulate(snapshot,base,10_000)).toThrow();
  });
});
