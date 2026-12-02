import { describe, expect, it, afterAll } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { runSolver } from '../server/lib/optimizer-runtime';
import { optionsSchema } from '../lib/model';
import { settingsSchema } from '../lib/optimizer-settings';
import { optimize } from '../lib/engine';
import { seedSnapshot } from '../lib/seed';
import { makeConfig, runMonteCarlo, simulate } from '../lib/rehearsal';

/** Measured on the machine that runs the suite. Numbers are recorded, never asserted as targets. */
const measured:Record<string,unknown> = {};
afterAll(()=>{ mkdirSync('.tmp',{recursive:true}); writeFileSync('.tmp/performance.json',JSON.stringify(measured,null,2)); });

const time = <T>(fn:()=>T):[T,number] => {
  const started = performance.now();
  const value = fn();
  return [value, Math.round((performance.now()-started)*10)/10];
};

describe('measured performance on the seeded 240-order dataset',()=>{
  const snapshot = seedSnapshot();

  it('records greedy allocation runtime for all three strategies',()=>{
    const rows = (['ECONOMY','BALANCED','RESCUE'] as const).map(strategy=>{
      const [plan,ms] = time(()=>optimize(snapshot,strategy,{budgetCents:5_000_000,horizon:14}));
      return {strategy,ms,allocations:plan.allocations.length,service:plan.metrics.service};
    });
    measured.greedy = rows;
    for(const row of rows) expect(row.ms).toBeGreaterThanOrEqual(0);
  });

  it('records mixed-integer solve runtime and model size per objective',async()=>{
    const rows = [];
    for(const objective of ['balanced','cost','service','profit'] as const){
      const started = performance.now();
      const {solver,plan} = await runSolver({snapshot,
        options:optionsSchema.parse({budgetCents:5_000_000,horizon:14}),
        settings:settingsSchema.parse({objective,cashCents:5_000_000}),perturbation:'base'});
      rows.push({objective,status:solver.status,solverMs:solver.runtimeMs,
        wallMs:Math.round((performance.now()-started)*10)/10,
        variables:solver.variables,constraints:solver.constraints,gap:solver.gap,
        allocations:plan?.allocations.length??0,service:plan?.metrics.service??null});
    }
    measured.mip = rows;
    for(const row of rows) expect(['Optimal','Feasible','Time limit reached']).toContain(row.status);
  });

  it('records cascade and Monte Carlo runtime across every supported sample count',()=>{
    const config = makeConfig(snapshot,'apocalypse','Commander');
    const [,singleMs] = time(()=>simulate(snapshot,config));
    const rows = [];
    for(const count of [100,500,1000,5000] as const){
      const [result,ms] = time(()=>runMonteCarlo(snapshot,config,count));
      rows.push({count,ms,perSampleMs:Math.round(ms/count*1000)/1000,
        survival:result.survivalProbability,seed:result.seed});
    }
    measured.cascade = {singleTrajectoryMs:singleMs,horizonDays:config.horizon};
    measured.monteCarlo = rows;
    // Cost must stay close to linear in the sample count rather than degrading.
    const small = rows[0]!, large = rows.at(-1)!;
    expect(large.perSampleMs).toBeLessThan(small.perSampleMs*6);
  },120000);
});
