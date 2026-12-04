import { afterAll, describe, expect, it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { runSolver } from '../server/lib/optimizer-runtime';
import { optionsSchema, type Options } from '../lib/model';
import { settingsSchema, type SolverSettings } from '../lib/optimizer-settings';
import { optimize } from '../lib/engine';
import { seedSnapshot } from '../lib/seed';
import { draw, makeConfig, simulate, statistics, tailRisk } from '../lib/rehearsal';
import { infeasible, routingEnumerable, supplierAllocation, transportation, transshipment, workingCapital } from './fixtures';

/** Every benchmark records expected and actual values so docs/MATHEMATICAL_VALIDATION.md cites measurements. */
const record:Record<string,unknown> = {};
afterAll(()=>{ mkdirSync('.tmp',{recursive:true}); writeFileSync('.tmp/validation.json',JSON.stringify(record,null,2)); });

const solve = (snapshot:ReturnType<typeof transportation>, options:Partial<Options>={}, settings:Partial<SolverSettings>={}) =>
  runSolver({snapshot, options:optionsSchema.parse({budgetCents:100_000_000,horizon:14,...options}),
    settings:settingsSchema.parse({cashCents:100_000_000,targetPct:100,objective:'cost',...settings}), perturbation:'base'});

describe('mathematical validation benchmarks',()=>{
  it('B1 transportation reaches the hand-calculated minimum cost',async()=>{
    // 100 units due. W1 holds 60 at 100c/unit; the balance of 40 must move on the 300c lane.
    const expected = 60*100 + 40*300;
    const {solver,plan} = await solve(transportation());
    expect(solver.status).toBe('Optimal');
    expect(solver.verified).toBe(true);
    expect(plan!.metrics.costCents).toBe(expected);
    // The cost objective maximizes the negated landed cost, so the objective is the negative total.
    expect(solver.objectiveValue).toBeCloseTo(-expected,6);
    expect(plan!.metrics.fulfilledUnits).toBe(100);
    record.B1 = {expected, actual:plan!.metrics.costCents, status:solver.status, objective:solver.objectiveValue,
      variables:solver.variables, constraints:solver.constraints, runtimeMs:solver.runtimeMs, gap:solver.gap, residual:solver.maxViolation};
  });

  it('B2 supplier allocation matches the known landed-cost split',async()=>{
    // S1 supplies 30 at 200+0+50 landed; S2 supplies the remaining 20 at 500+0+50.
    const expected = 30*250 + 20*550;
    const {solver,plan} = await solve(supplierAllocation());
    expect(solver.status).toBe('Optimal');
    expect(plan!.metrics.costCents).toBe(expected);
    expect(plan!.allocations.filter(a=>a.source==='S1').reduce((n,a)=>n+a.quantity,0)).toBe(30);
    expect(plan!.allocations.filter(a=>a.source==='S2').reduce((n,a)=>n+a.quantity,0)).toBe(20);
    expect(plan!.allocations.every(a=>a.purchase)).toBe(true);
    record.B2 = {expected, actual:plan!.metrics.costCents, status:solver.status, objective:solver.objectiveValue,
      fromS1:30, fromS2:20, runtimeMs:solver.runtimeMs};
  });

  it('B4 routing agrees with exhaustive enumeration of every integer departure plan',async()=>{
    const snapshot = routingEnumerable();
    // LA: 1 day transit, capacity 2, departures 0..2. LB: 2 days, capacity 3, departures 0..1. Stock 5.
    let brute = Infinity, witness:number[] = [];
    for(let a0=0;a0<=2;a0++)for(let a1=0;a1<=2;a1++)for(let a2=0;a2<=2;a2++)
      for(let b0=0;b0<=3;b0++)for(let b1=0;b1<=3;b1++){
        const la=a0+a1+a2, lb=b0+b1;
        if(la+lb!==5 || la+lb>5) continue;
        const cost = la*100 + lb*60;
        if(cost<brute){brute=cost;witness=[a0,a1,a2,b0,b1];}
      }
    expect(brute).toBe(300);
    const {solver,plan} = await solve(snapshot,{horizon:3});
    expect(solver.status).toBe('Optimal');
    expect(plan!.metrics.costCents).toBe(brute);
    expect(plan!.metrics.fulfilledUnits).toBe(5);
    record.B4 = {enumerated:brute, witness, actual:plan!.metrics.costCents, status:solver.status,
      combinationsChecked:3*3*3*4*4, runtimeMs:solver.runtimeMs};
  });

  it('B7 transshipment pays both legs through the intermediate warehouse',async()=>{
    const expected = 40*(70+30);
    const {solver,plan} = await solve(transshipment());
    expect(solver.status).toBe('Optimal');
    expect(plan!.metrics.costCents).toBe(expected);
    expect(plan!.allocations.every(a=>a.laneIds.length===2 && a.source==='W1' && a.warehouseId==='W2')).toBe(true);
    // Leg two may not depart before leg one has arrived.
    for(const a of plan!.allocations) expect(a.laneDepartures[1]).toBe(a.laneDepartures[0]!+1);
    record.B7 = {expected, actual:plan!.metrics.costCents, status:solver.status, legs:2, runtimeMs:solver.runtimeMs};
  });

  it('B5 working capital binds and is never exceeded',async()=>{
    // 100 units at 250c needs 25,000c. Spendable cash is 10,000 - 1,000 reserve = 9,000c, so 36 units fit.
    const {solver,plan} = await solve(workingCapital(),{budgetCents:100_000_000},
      {objective:'service', cashCents:10_000, reserveCents:1_000, targetPct:0});
    expect(['Optimal','Feasible','Time limit reached']).toContain(solver.status);
    expect(plan!.metrics.costCents).toBeLessThanOrEqual(9_000);
    expect(plan!.metrics.fulfilledUnits).toBe(36);
    expect(solver.binding.some(b=>/budget|working capital/i.test(b))).toBe(true);
    // Minimizing cost with no service floor must ship nothing rather than invent activity.
    const idle = await solve(workingCapital(),{budgetCents:100_000_000},
      {objective:'cost', cashCents:10_000, reserveCents:1_000, targetPct:0});
    expect(idle.plan!.metrics.costCents).toBe(0);
    expect(idle.plan!.allocations).toHaveLength(0);
    record.B5 = {spendLimit:9_000, actualCost:plan!.metrics.costCents, units:plan!.metrics.fulfilledUnits,
      expectedUnits:36, status:solver.status, bindingIncludesBudget:true, costObjectiveWithNoFloorShipsNothing:true};
  });

  it('B6 reports infeasible instead of inventing a plan',async()=>{
    const {solver,plan} = await solve(infeasible());
    expect(solver.status).toBe('Infeasible');
    expect(plan).toBeNull();
    expect(solver.verified).toBe(false);
    expect(solver.objectiveValue).toBeNull();
    record.B6 = {status:solver.status, plan:null, message:solver.message};
  });

  it('B6b rejects a reserve above opening cash before touching the solver',async()=>{
    const {solver,plan} = await solve(workingCapital(),{},{cashCents:1_000,reserveCents:2_000});
    expect(solver.status).toBe('Infeasible');
    expect(plan).toBeNull();
    expect(solver.variables).toBe(0);
    record.B6b = {status:solver.status, variables:solver.variables, message:solver.message};
  });

  it('B3 conserves inventory across the exact plan', async()=>{
    const snapshot = transportation();
    const {plan} = await solve(snapshot);
    const opening = snapshot.inventory.reduce((n,i)=>n+i.quantity,0);
    const remaining = plan!.remainingInventory.reduce((n,i)=>n+i.quantity,0);
    const shipped = plan!.allocations.filter(a=>!a.purchase).reduce((n,a)=>n+a.quantity,0);
    expect(remaining + shipped).toBe(opening);
    expect(plan!.remainingInventory.every(i=>i.quantity>=0)).toBe(true);
    record.B3 = {openingUnits:opening, remainingUnits:remaining, shippedUnits:shipped, conserved:remaining+shipped===opening};
  });

  it('B8 reproduces closed-form quantiles for every supported distribution',()=>{
    const cases = [
      {name:'uniform(0,1) at u=0.5', actual:draw({type:'uniform',min:0,max:1},0.5), expected:0.5},
      {name:'uniform(2,6) at u=0.25', actual:draw({type:'uniform',min:2,max:6},0.25), expected:3},
      {name:'triangular(0,0.5,1) at u=0.5', actual:draw({type:'triangular',min:0,mode:0.5,max:1},0.5), expected:0.5},
      {name:'triangular(0,1,1) at u=0.25', actual:draw({type:'triangular',min:0,mode:1,max:1},0.25), expected:0.5},
      {name:'normal(0,1) truncated [-6,6] at u=0.5', actual:draw({type:'normal',mean:0,sd:1,min:-6,max:6},0.5), expected:0},
      {name:'lognormal(0,1) truncated at u=0.5', actual:draw({type:'lognormal',mean:0,sd:1,min:0.001,max:1000},0.5), expected:1},
      {name:'bernoulli(p=0.3) at u=0.2', actual:draw({type:'bernoulli',p:0.3,low:0,high:1},0.2), expected:1},
      {name:'bernoulli(p=0.3) at u=0.5', actual:draw({type:'bernoulli',p:0.3,low:0,high:1},0.5), expected:0},
      {name:'categorical([0,1,3],[6,3,1]) at u=0.5', actual:draw({type:'categorical',values:[0,1,3],weights:[6,3,1]},0.5), expected:0},
      {name:'categorical([0,1,3],[6,3,1]) at u=0.7', actual:draw({type:'categorical',values:[0,1,3],weights:[6,3,1]},0.7), expected:1},
      {name:'categorical([0,1,3],[6,3,1]) at u=0.95', actual:draw({type:'categorical',values:[0,1,3],weights:[6,3,1]},0.95), expected:3},
    ];
    for(const c of cases) expect(c.actual,c.name).toBeCloseTo(c.expected,4);
    // The inverse CDF must be monotone and must never leave the declared support.
    const d = {type:'triangular',min:-2,mode:0.5,max:3} as const;
    let previous = -Infinity;
    for(let i=0;i<200;i++){
      const value = draw(d,i/200);
      expect(value).toBeGreaterThanOrEqual(d.min);
      expect(value).toBeLessThanOrEqual(d.max);
      expect(value).toBeGreaterThanOrEqual(previous);
      previous = value;
    }
    expect(()=>draw({type:'uniform',min:0,max:1},1)).toThrow();
    expect(()=>draw({type:'uniform',min:0,max:1},-0.1)).toThrow();
    record.B8 = cases.map(c=>({name:c.name,expected:c.expected,actual:c.actual}));
  });

  it('B9 reproduces closed-form risk statistics, VaR and conditional VaR',()=>{
    const s = statistics([1,2,3,4,5]);
    expect(s).toMatchObject({min:1,max:5,mean:3,median:3});
    expect(s.sd).toBeCloseTo(Math.SQRT2,10);
    expect(s.p5).toBeCloseTo(1.2,10); expect(s.p25).toBeCloseTo(2,10);
    expect(s.p75).toBeCloseTo(4,10); expect(s.p95).toBeCloseTo(4.8,10);
    // 0..99 at 95%: VaR is the 95th-percentile order statistic, CVaR the mean of the worst five.
    const losses = Array.from({length:100},(_,i)=>i);
    const tail = tailRisk(losses,0.95);
    expect(tail.varCents).toBe(94);
    expect(tail.cvarCents).toBeCloseTo((99+98+97+96+95)/5,10);
    expect(tail.cvarCents).toBeGreaterThanOrEqual(tail.varCents);
    record.B9 = {sd:s.sd, expectedSd:Math.SQRT2, percentiles:{p5:s.p5,p25:s.p25,p75:s.p75,p95:s.p95},
      var95:tail.varCents, expectedVar95:94, cvar95:tail.cvarCents, expectedCvar95:97};
  });

  it('B10 reconciles the daily cash ledger to the cent across every mission',()=>{
    const snapshot = seedSnapshot();
    const rows:{mission:string;days:number;maxDiscrepancy:number}[] = [];
    for(const mission of ['blackout','tsunami','cascade','warehouse','winter','maritime','ghost','apocalypse']){
      const config = makeConfig(snapshot,mission,'Commander');
      const run = simulate(snapshot,config);
      let worst = 0;
      for(const [i,d] of run.days.entries()){
        const opening = run.days[i-1]?.cashCents ?? config.openingCashCents;
        const predicted = opening + d.collectionCents + d.financingCents
          - d.procurementCents - d.transportCents - d.fixedCents - d.handlingCents
          - d.penaltyCents - d.interestCents - d.emergencyCents;
        worst = Math.max(worst, Math.abs(predicted - d.cashCents));
      }
      expect(worst,`${mission} cash ledger`).toBe(0);
      // Revenue recognition is separate from collection, so receivables must absorb the difference.
      const recognized = run.days.reduce((n,d)=>n+d.revenueCents,0);
      const collected = run.days.reduce((n,d)=>n+d.collectionCents,0);
      expect(run.days.at(-1)!.receivableCents).toBe(recognized-collected);
      rows.push({mission,days:run.days.length,maxDiscrepancy:worst});
    }
    record.B10 = rows;
  });

  it('B11 compares the heuristic and exact engines on one identical snapshot',async()=>{
    const snapshot = seedSnapshot();
    const options = {budgetCents:5_000_000, horizon:14};
    const heuristics = (['ECONOMY','BALANCED','RESCUE'] as const).map(strategy=>{
      const started = performance.now();
      const plan = optimize(snapshot,strategy,options);
      return {strategy, service:plan.metrics.service, costCents:plan.metrics.costCents,
        units:plan.metrics.fulfilledUnits, runtimeMs:Math.round((performance.now()-started)*10)/10};
    });
    const {solver,plan} = await solve(snapshot,options,{objective:'service',targetPct:0,cashCents:5_000_000});
    expect(['Optimal','Feasible','Time limit reached']).toContain(solver.status);
    expect(solver.verified).toBe(true);
    const exactUnits = plan!.metrics.fulfilledUnits;
    // The service objective maximizes on-time units, so no heuristic may deliver more of them.
    const onTimeExact = exactUnits - plan!.metrics.lateUnits;
    for(const h of heuristics){
      const heuristicPlan = optimize(snapshot,h.strategy,options);
      expect(heuristicPlan.metrics.fulfilledUnits-heuristicPlan.metrics.lateUnits).toBeLessThanOrEqual(onTimeExact);
    }
    record.B11 = {heuristics, exact:{objective:'service', status:solver.status, service:plan!.metrics.service,
      costCents:plan!.metrics.costCents, units:exactUnits, onTimeUnits:onTimeExact,
      variables:solver.variables, constraints:solver.constraints, runtimeMs:solver.runtimeMs}};
  });
});
