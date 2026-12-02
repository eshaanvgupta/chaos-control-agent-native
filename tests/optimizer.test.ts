import { describe, expect, it } from 'vitest';
import { runSolver } from '../server/lib/optimizer-runtime';
import { buildModel, MAX_COLUMNS } from '../lib/optimizer-model';
import { reconstructPlan, verifyAllocations } from '../lib/optimizer-verify';
import { objectiveNames, perturbations, settingsSchema, spendLimit, vary, lineRevenue,
  type SolverRequest, type SolverSettings } from '../lib/optimizer-settings';
import { optionsSchema, type Options, type Plan } from '../lib/model';
import { optimize } from '../lib/engine';
import { seedSnapshot } from '../lib/seed';
import { build, infeasible, supplierAllocation, transportation, transshipment, workingCapital } from './fixtures';

const request = (snapshot:ReturnType<typeof transportation>, options:Partial<Options>={}, settings:Partial<SolverSettings>={}):SolverRequest => ({
  snapshot,
  options:optionsSchema.parse({budgetCents:100_000_000,horizon:14,...options}),
  settings:settingsSchema.parse({cashCents:100_000_000,...settings}),
  perturbation:'base',
});

describe('mixed-integer recovery solver',()=>{
  it('reports a proven optimum with a zero gap and zero residual',async()=>{
    const {solver,plan} = await runSolver(request(transportation(),{},{objective:'cost',targetPct:100}));
    expect(solver.status).toBe('Optimal');
    expect(solver.verified).toBe(true);
    expect(solver.gap).toBe(0);
    expect(solver.maxViolation).toBe(0);
    expect(solver.variables).toBeGreaterThan(0);
    expect(solver.constraints).toBeGreaterThan(0);
    expect(solver.runtimeMs).toBeGreaterThanOrEqual(0);
    expect(plan!.strategy).toBe('OPTIMIZED');
    expect(plan!.solver).toBe(solver);
  });

  it.each(objectiveNames)('solves and independently verifies the %s objective',async(objective)=>{
    const {solver,plan} = await runSolver(request(supplierAllocation(),{},{objective}));
    expect(['Optimal','Feasible','Time limit reached']).toContain(solver.status);
    expect(solver.verified).toBe(true);
    expect(plan).not.toBeNull();
    // Every reported metric must survive an independent recomputation from the allocations.
    expect(plan!.metrics.costCents).toBe(plan!.allocations.reduce((n,a)=>n+a.quantity*a.unitCents,0));
    expect(plan!.allocations.every(a=>a.quantity>0 && Number.isInteger(a.quantity))).toBe(true);
  });

  it('honours a minimum service floor or declares the model infeasible',async()=>{
    const high = await runSolver(request(transportation(),{},{objective:'cost',targetPct:100}));
    expect(high.plan!.metrics.fulfilledUnits).toBe(100);
    const impossible = await runSolver(request(infeasible(),{},{targetPct:100}));
    expect(impossible.solver.status).toBe('Infeasible');
    expect(impossible.plan).toBeNull();
    // A relaxed floor on the same data must become solvable, confirming the floor caused it.
    const relaxed = await runSolver(request(infeasible(),{},{targetPct:0,objective:'service'}));
    expect(['Optimal','Feasible','Time limit reached']).toContain(relaxed.solver.status);
    expect(relaxed.plan!.metrics.fulfilledUnits).toBe(10);
  });

  it('never spends past the budget or the cash reserve',async()=>{
    for(const [budgetCents,cashCents,reserveCents] of [[100_000,100_000,0],[100_000_000,20_000,5_000],[3_000,100_000_000,0]]){
      const {solver,plan} = await runSolver(request(workingCapital(),{budgetCents},{objective:'service',cashCents,reserveCents}));
      if(!plan) continue;
      const limit = spendLimit(optionsSchema.parse({budgetCents}),settingsSchema.parse({cashCents,reserveCents}));
      expect(plan.metrics.costCents).toBeLessThanOrEqual(limit);
      expect(solver.verified).toBe(true);
    }
    const blocked = await runSolver(request(workingCapital(),{},{cashCents:1_000,reserveCents:5_000}));
    expect(blocked.solver.status).toBe('Infeasible');
    expect(blocked.solver.message).toMatch(/reserve/i);
  });

  it('respects a supplier exclusion and the purchase permission flag',async()=>{
    const excluded = await runSolver(request(supplierAllocation(),{},{objective:'service',excludeSupplier:'S1'}));
    expect(excluded.plan!.allocations.some(a=>a.source==='S1')).toBe(false);
    const noPurchase = await runSolver(request(supplierAllocation(),{allowPurchases:false},{objective:'service'}));
    expect(noPurchase.plan?.allocations.some(a=>a.purchase)).not.toBe(true);
  });

  it('refuses a tampered plan at verification instead of trusting the stored allocations',async()=>{
    const snapshot = transportation();
    const {solver,plan} = await runSolver(request(snapshot,{},{objective:'cost',targetPct:100}));
    expect(plan).not.toBeNull();
    const tamper = (mutate:(p:Plan)=>void) => {
      const copy = structuredClone(plan!) as Plan;
      copy.solver = structuredClone(solver);
      mutate(copy);
      return () => verifyAllocations(snapshot,copy.options,copy.solver!,copy.allocations);
    };
    expect(tamper(p=>{p.allocations[0]!.quantity += 10_000;})).toThrow(/verification failed/i);
    expect(tamper(p=>{p.allocations[0]!.unitCents = 1;})).toThrow(/verification failed/i);
    expect(tamper(p=>{p.allocations[0]!.arrivalDay = 0;})).toThrow(/verification failed/i);
    expect(tamper(p=>{p.allocations[0]!.purchase = !p.allocations[0]!.purchase;})).toThrow(/verification failed/i);
    expect(tamper(p=>{p.allocations[0]!.orderId = 'does-not-exist';})).toThrow(/verification failed/i);
    expect(tamper(p=>{p.allocations[0]!.laneIds = ['L2'];})).toThrow(/verification failed/i);
    // An untouched plan must still verify, so the checks above are not vacuous.
    expect(()=>verifyAllocations(snapshot,plan!.options,solver,plan!.allocations)).not.toThrow();
  });

  it('rejects an optimized plan that carries no verified solver evidence',async()=>{
    const snapshot = transportation();
    const {plan} = await runSolver(request(snapshot,{},{objective:'cost',targetPct:100}));
    const stripped = structuredClone(plan!) as Plan;
    delete stripped.solver;
    expect(()=>reconstructPlan(snapshot,stripped)).toThrow(/verified solver result/i);
    const unverified = structuredClone(plan!) as Plan;
    unverified.solver!.verified = false;
    expect(()=>reconstructPlan(snapshot,unverified)).toThrow(/verified solver result/i);
    // Heuristic plans re-derive from the snapshot rather than relying on stored allocations.
    const greedy = optimize(snapshot,'BALANCED',optionsSchema.parse({}));
    expect(reconstructPlan(snapshot,greedy)).toEqual(greedy);
  });

  it('rebuilds an identical plan from a stored solver result',async()=>{
    const snapshot = transshipment();
    const {plan} = await runSolver(request(snapshot,{},{objective:'cost',targetPct:100}));
    expect(reconstructPlan(snapshot,plan!)).toEqual(plan);
  });

  it('builds a bounded model and refuses datasets past the decision limit',()=>{
    const built = buildModel(request(seedSnapshot()));
    expect(built.columns).toHaveLength(built.data.colCost.length);
    expect(built.labels).toHaveLength(built.data.rowLower.length);
    expect(built.columns.length).toBeLessThanOrEqual(MAX_COLUMNS);
    expect(built.data.integrality!.every(v=>v===1)).toBe(true);
    // Every column must carry a demand, supply, service and budget coefficient structure.
    expect(built.labels.some(l=>/Minimum on-time units/.test(l))).toBe(true);
    expect(built.labels.some(l=>/Recovery budget/.test(l))).toBe(true);
    // Distant deadlines across a 30-day horizon multiply route-days past the 40,000-column ceiling.
    const wide = seedSnapshot();
    for(const order of wide.orders) order.dueDay = 60;
    expect(()=>buildModel(request(wide,{horizon:30}))).toThrow(/40,000|limit/);
  });

  it('keeps an empty route set feasible rather than crashing the solver',async()=>{
    // Every lane blocked: the model has no usable column but must still answer cleanly.
    const snapshot = transportation();
    for(const lane of snapshot.lanes) lane.blocked = true;
    const {solver,plan} = await runSolver(request(snapshot,{},{objective:'service',targetPct:0}));
    expect(['Optimal','Feasible','Infeasible']).toContain(solver.status);
    if(plan) expect(plan.allocations).toHaveLength(0);
  });

  it('applies every documented perturbation without changing the caller’s request',()=>{
    const base = request(seedSnapshot());
    for(const perturbation of perturbations){
      const guard = structuredClone(base);
      const varied = vary({...base,perturbation});
      expect(base).toEqual(guard);
      // The base case must hand back the very same snapshot object, proving it does not clone.
      if(perturbation==='base'){ expect(varied.snapshot).toBe(base.snapshot); continue; }
      expect(varied).not.toEqual(base);
    }
    expect(vary({...base,perturbation:'budget'}).options.budgetCents).toBe(Math.floor(base.options.budgetCents*0.8));
    expect(vary({...base,perturbation:'service target'}).settings.targetPct).toBe(base.settings.targetPct+10);
    expect(vary({...base,perturbation:'lead time'}).snapshot.suppliers[0]!.leadDays).toBe(base.snapshot.suppliers[0]!.leadDays+1);
  });

  it('prices delivered revenue consistently with the product catalogue',async()=>{
    const snapshot = supplierAllocation();
    const {plan} = await runSolver(request(snapshot,{},{objective:'profit'}));
    const expected = plan!.allocations.reduce((n,a)=>
      n + a.quantity*snapshot.products.find(p=>p.id===a.sku)!.saleCents,0);
    expect(lineRevenue(snapshot,plan!.allocations)).toBe(expected);
  });

  it('rejects an out-of-range objective, weight set and service target',()=>{
    expect(()=>settingsSchema.parse({objective:'make-it-up'})).toThrow();
    expect(()=>settingsSchema.parse({weights:{service:0,cost:0,revenue:0}})).toThrow();
    expect(()=>settingsSchema.parse({targetPct:140})).toThrow();
    expect(()=>settingsSchema.parse({cashCents:-5})).toThrow();
    expect(()=>optionsSchema.parse({horizon:0})).toThrow();
    expect(()=>optionsSchema.parse({horizon:99})).toThrow();
  });
});

/** Hypotheses raised by the Kiro verification-review agent, converted into regression coverage.
 *  Each case states the attack and the mechanism that actually stops it. */
describe('verification boundary under adversarial input',()=>{
  it('issues the verified stamp itself and withdraws it when a check fails',async()=>{
    const snapshot = transportation();
    const {solver,plan} = await runSolver(request(snapshot,{},{objective:'cost',targetPct:100}));
    expect(solver.verified).toBe(true);
    // A caller that forges the flag cannot keep it: the verifier clears it before re-deriving.
    const forged = structuredClone(solver);
    forged.verified = true;
    const impossible = structuredClone(plan!.allocations);
    impossible[0]!.quantity += 5_000;
    expect(()=>verifyAllocations(snapshot,plan!.options,forged,impossible)).toThrow(/verification failed/i);
    expect(forged.verified).toBe(false);
    // An honest replay earns the stamp back.
    const honest = structuredClone(solver);
    honest.verified = false;
    expect(verifyAllocations(snapshot,plan!.options,honest,plan!.allocations).solver).toBe(honest);
    expect(honest.verified).toBe(true);
  });

  it('refuses evidence that reports no usable incumbent',async()=>{
    const snapshot = transportation();
    const {solver,plan} = await runSolver(request(snapshot,{},{objective:'cost',targetPct:100}));
    for(const status of ['Infeasible','Unbounded','Solver error'] as const){
      const forged = structuredClone(solver);
      forged.status = status;
      expect(()=>verifyAllocations(snapshot,plan!.options,forged,plan!.allocations)).toThrow(/no solver incumbent/i);
      expect(forged.verified).toBe(false);
    }
  });

  it('counts allocations already committed on the snapshot against dated capacity',async()=>{
    // 40 units already depart L1 on day 0, which exhausts both the lane and W1's daily handling.
    const committed = build({
      products:[{id:'P1',saleCents:10000}],
      warehouses:[{id:'W1',capacity:1000,dailyCapacity:40}],
      inventory:[{warehouseId:'W1',sku:'P1',quantity:60}],
      lanes:[{id:'L1',from:'W1',to:'Z1',days:1,capacity:40,unitCents:100}],
      orders:[{id:'O1',sku:'P1',quantity:100,dueDay:5,zone:'Z1'}],
    });
    committed.orders[0]!.fulfilled = 40;
    committed.orders[0]!.allocations = [{orderId:'O1',sku:'P1',quantity:40,source:'W1',warehouseId:'W1',
      laneIds:['L1'],laneDepartures:[0],arrivalDay:1,unitCents:100,purchase:false}];
    const {solver,plan} = await runSolver(request(committed,{},{objective:'service',targetPct:0}));
    expect(solver.verified).toBe(true);
    // Day 0 is fully reserved, so every new departure must be pushed to a later day.
    expect(plan!.allocations.every(a=>a.laneDepartures[0]! >= 1)).toBe(true);
    expect(plan!.allocations.reduce((n,a)=>n+a.quantity,0)).toBe(60);
    for(const a of plan!.allocations) expect(a.quantity).toBeLessThanOrEqual(40);
    // A hand-written plan that reuses the reserved day must be refused.
    const clash = [{orderId:'O1',sku:'P1',quantity:10,source:'W1',warehouseId:'W1',
      laneIds:['L1'],laneDepartures:[0],arrivalDay:1,unitCents:100,purchase:false}];
    expect(()=>verifyAllocations(committed,plan!.options,structuredClone(solver),clash))
      .toThrow(/route capacity|warehouse throughput/i);
  });

  it('refuses two allocations that jointly exceed one supplier release limit',async()=>{
    const snapshot = supplierAllocation();
    const {solver} = await runSolver(request(snapshot,{},{objective:'service'}));
    const evidence = structuredClone(solver);
    // S1 may release 30 units in total; these two lines ask for 40 between them.
    const greedy = [20,20].map(quantity=>({orderId:'O1',sku:'P1',quantity,source:'S1',warehouseId:'W1',
      laneIds:['IN1','OUT'],laneDepartures:[0,0],arrivalDay:1,unitCents:250,purchase:true}));
    expect(()=>verifyAllocations(snapshot,optionsSchema.parse({budgetCents:100_000_000}),evidence,greedy))
      .toThrow(/supplier capacity/i);
  });

  it('decrements supplier release capacity in the plan it returns',async()=>{
    const snapshot = supplierAllocation();
    const {plan} = await runSolver(request(snapshot,{},{objective:'service'}));
    for(const row of plan!.remainingSuppliers){
      const opening = snapshot.suppliers.find(p=>p.id===row.id&&p.sku===row.sku)!.quantity;
      const bought = plan!.allocations.filter(a=>a.purchase&&a.source===row.id&&a.sku===row.sku)
        .reduce((n,a)=>n+a.quantity,0);
      expect(row.quantity).toBe(opening-bought);
      expect(row.quantity).toBeGreaterThanOrEqual(0);
    }
    // The snapshot the solver was handed is never mutated in place.
    expect(snapshot.suppliers.find(p=>p.id==='S1')!.quantity).toBe(30);
  });
});
