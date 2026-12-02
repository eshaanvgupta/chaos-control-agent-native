import { describe, expect, it } from 'vitest';
import { CRISES, DIFFICULTIES, MISSIONS, POLICIES, SAMPLE_COUNTS, makeConfig, runMonteCarlo,
  simulate, targetsFor, validateConfig, type CrisisEvent, type RehearsalConfig } from '../lib/rehearsal';
import { build } from './fixtures';

/** One corridor exercised by every crisis category: two sites, two suppliers, one demand zone. */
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
const event = (kind:CrisisEvent['kind'],over:Partial<CrisisEvent>={}):CrisisEvent =>
  ({kind,target:'*',startDay:0,duration:10,severity:1,probability:1,recoveryRate:0,correlationGroup:'',...over});
const quietConfig = (snapshot:ReturnType<typeof corridor>, base?:RehearsalConfig) =>
  validateConfig(snapshot,{...(base??makeConfig(snapshot,'blackout','Commander','P1')),events:[]});

describe('crisis catalogue',()=>{
  it('offers twenty-four disruptions across six categories',()=>{
    expect(CRISES).toHaveLength(24);
    const categories = new Set(CRISES.map(c=>c.category));
    expect([...categories].sort()).toEqual(['Demand','External','Financial','Infrastructure','Logistics','Supplier']);
    for(const category of categories) expect(CRISES.filter(c=>c.category===category).length).toBeGreaterThanOrEqual(4);
    expect(new Set(CRISES.map(c=>c.id)).size).toBe(24);
  });

  it('records every crisis in the cascade trace with its own severity',()=>{
    const snapshot = corridor(), base = makeConfig(snapshot,'blackout','Commander','P1');
    for(const crisis of CRISES){
      const run = simulate(snapshot,validateConfig(snapshot,{...base,events:[event(crisis.id)]}));
      const traced = run.events.filter(e=>e.cause===crisis.name);
      expect(traced.length,`${crisis.id} must appear in the cascade inspector`).toBeGreaterThan(0);
      expect(traced[0]!.effect).toBe('Direct disruption');
      expect(traced[0]!.quantity).toBe(100);
    }
  });

  it('measurably changes the business outcome for every crisis that can reach this corridor',()=>{
    const snapshot = corridor(), base = makeConfig(snapshot,'blackout','Commander','P1');
    const baseline = simulate(snapshot,quietConfig(snapshot,base)).summary;
    const keys = ['deliveredUnits','endingCashCents','service','recoveryCostCents','profitCents',
      'demandUnits','minimumCashCents'] as const;
    const flat:string[] = [];
    for(const crisis of CRISES){
      const after = simulate(snapshot,validateConfig(snapshot,{...base,events:[event(crisis.id)]})).summary;
      if(keys.every(k=>after[k]===baseline[k])) flat.push(crisis.id);
    }
    // An interest-rate shock only bites a negative balance, so it is flat on a solvent corridor.
    expect(flat).toEqual(['interest']);
  });

  it('charges a higher interest rate shock once the balance goes negative',()=>{
    const snapshot = corridor();
    const strained = validateConfig(snapshot,{...makeConfig(snapshot,'blackout','Commander','P1'),
      openingCashCents:0, fixedDailyCents:10_000, reserveCents:0, annualInterestRate:0.12, events:[]});
    const quiet = simulate(snapshot,strained);
    expect(quiet.summary.endingCashCents).toBeLessThan(0);
    const shocked = simulate(snapshot,validateConfig(snapshot,{...strained,events:[event('interest')]}));
    const quietInterest = quiet.days.reduce((n,d)=>n+d.interestCents,0);
    const shockedInterest = shocked.days.reduce((n,d)=>n+d.interestCents,0);
    expect(quietInterest).toBeGreaterThan(0);
    expect(shockedInterest).toBeGreaterThan(quietInterest);
    expect(shocked.summary.endingCashCents).toBeLessThan(quiet.summary.endingCashCents);
  });

  it('only offers targets that exist in the selected product corridor',()=>{
    const snapshot = corridor();
    for(const crisis of CRISES){
      const targets = targetsFor(snapshot,'P1',crisis.id);
      expect(targets.length).toBeGreaterThan(0);
      expect(targets).toContain('*');
      for(const target of targets){
        if(target==='*') continue;
        const known = [...snapshot.suppliers.map(s=>s.id),...snapshot.warehouses.map(w=>w.id),
          ...snapshot.lanes.map(l=>l.id),...snapshot.orders.map(o=>o.zone)];
        expect(known).toContain(target);
      }
    }
    // A target outside the corridor must be refused rather than silently ignored.
    const base = makeConfig(snapshot,'blackout','Commander','P1');
    expect(()=>validateConfig(snapshot,{...base,events:[event('warehouse',{target:'W-NOPE'})]})).toThrow();
    expect(()=>validateConfig(snapshot,{...base,events:[event('bankruptcy',{target:'OUT-W1-Z1'})]})).toThrow();
  });

  it('decays a crisis at its recovery rate and respects its start day',()=>{
    const snapshot = corridor(), base = makeConfig(snapshot,'blackout','Commander','P1');
    const late = simulate(snapshot,validateConfig(snapshot,
      {...base,events:[event('warehouse',{target:'W1',startDay:6,duration:3,recoveryRate:0.5})]}));
    const strengths = new Map<number,number>();
    for(const e of late.events.filter(e=>e.cause==='Warehouse outage')) strengths.set(e.day,e.quantity);
    expect([...strengths.keys()].every(day=>day>=6)).toBe(true);
    expect(strengths.get(6)).toBe(100);
    // Severity must fall away after the event's duration rather than persisting to the horizon.
    const last = Math.max(...strengths.keys());
    expect(strengths.get(last)!).toBeLessThan(100);
    expect(last).toBeLessThan(base.horizon-1);
  });

  it('applies a shared occurrence draw to a correlation group',()=>{
    const snapshot = corridor(), base = makeConfig(snapshot,'blackout','Commander','P1');
    const grouped = validateConfig(snapshot,{...base,events:[
      event('bankruptcy',{probability:0.5,correlationGroup:'g1'}),
      event('material',{probability:0.5,correlationGroup:'g1'})]});
    for(let sample=0;sample<40;sample++){
      const run = simulate(snapshot,grouped,sample);
      const a = run.events.some(e=>e.cause==='Supplier bankruptcy');
      const b = run.events.some(e=>e.cause==='Raw material shortage');
      // Both members share one uniform draw, so they must occur together or not at all.
      expect(a).toBe(b);
    }
  });
});

describe('missions and difficulty',()=>{
  it('builds eight playable missions at all three difficulties',()=>{
    const snapshot = corridor();
    expect(MISSIONS).toHaveLength(8);
    expect(DIFFICULTIES).toEqual(['Analyst','Commander','Apocalypse']);
    for(const mission of MISSIONS) for(const difficulty of DIFFICULTIES){
      const config = makeConfig(snapshot,mission.id,difficulty,'P1');
      expect(config.missionId).toBe(mission.id);
      expect(config.difficulty).toBe(difficulty);
      expect(config.events.length).toBe(mission.shocks.length);
      expect(mission.briefing.length).toBeGreaterThan(20);
      expect(mission.objective.length).toBeGreaterThan(10);
      const run = simulate(snapshot,config);
      expect(run.days).toHaveLength(config.horizon);
      expect(typeof run.summary.survived).toBe('boolean');
      expect(run.summary.score).toBeGreaterThanOrEqual(0);
      expect(run.summary.score).toBeLessThanOrEqual(100);
    }
  });

  it('changes real model parameters between difficulties, not only labels',()=>{
    const snapshot = corridor();
    const [analyst,commander,apocalypse] = DIFFICULTIES.map(d=>makeConfig(snapshot,'apocalypse',d,'P1'));
    // Less opening cash, a higher service floor and longer, harsher shocks as difficulty rises.
    expect(analyst!.openingCashCents).toBeGreaterThan(commander!.openingCashCents);
    expect(commander!.openingCashCents).toBeGreaterThan(apocalypse!.openingCashCents);
    expect(analyst!.serviceTarget).toBeLessThan(commander!.serviceTarget);
    expect(commander!.serviceTarget).toBeLessThan(apocalypse!.serviceTarget);
    expect(analyst!.paymentDays).toBeLessThan(apocalypse!.paymentDays);
    expect(analyst!.events[0]!.severity).toBeLessThan(apocalypse!.events[0]!.severity);
    expect(analyst!.events[0]!.duration).toBeLessThan(apocalypse!.events[0]!.duration);
    expect(analyst!.events[0]!.recoveryRate).toBeGreaterThan(apocalypse!.events[0]!.recoveryRate);
    // Harder settings must be measurably harder to survive.
    const easy = simulate(snapshot,analyst!).summary, hard = simulate(snapshot,apocalypse!).summary;
    expect(hard.minimumCashCents).toBeLessThan(easy.minimumCashCents);
  });

  it('separates the three recovery policies by cost and service',()=>{
    const snapshot = corridor(), base = makeConfig(snapshot,'blackout','Commander','P1');
    const runs = POLICIES.map(policy=>({policy,summary:simulate(snapshot,{...base,policy}).summary}));
    const conserve = runs.find(r=>r.policy==='Conserve')!, expedite = runs.find(r=>r.policy==='Expedite')!;
    // Conserve never purchases, so it must spend no more than a replenishing policy.
    expect(conserve.summary.recoveryCostCents).toBeLessThanOrEqual(expedite.summary.recoveryCostCents);
    expect(new Set(runs.map(r=>JSON.stringify(r.summary))).size).toBeGreaterThan(1);
  });

  it('propagates a supplier failure through stock, service, penalties and cash',()=>{
    const snapshot = corridor(), base = makeConfig(snapshot,'blackout','Commander','P1');
    const quiet = simulate(snapshot,quietConfig(snapshot,base));
    const broken = simulate(snapshot,validateConfig(snapshot,{...base,events:[event('bankruptcy',{duration:14})]}));
    // Supply loss must reduce deliveries, recognized revenue, profit and raise unserved demand.
    expect(broken.summary.deliveredUnits).toBeLessThan(quiet.summary.deliveredUnits);
    expect(broken.summary.revenueLossCents).toBeGreaterThan(quiet.summary.revenueLossCents);
    expect(broken.summary.revenueCents).toBeLessThan(quiet.summary.revenueCents);
    expect(broken.summary.profitCents).toBeLessThan(quiet.summary.profitCents);
    // Cash is deliberately NOT asserted to fall. Losing a supplier also removes the procurement
    // outflow, so inside a short horizon the broken corridor can hold more cash while its service
    // and recognized revenue collapse. That divergence between liquidity and profitability is the
    // reason the financial engine tracks them separately.
    expect(broken.summary.recoveryCostCents).toBeLessThan(quiet.summary.recoveryCostCents);
    const causes = new Set(broken.events.map(e=>e.cause));
    expect([...causes].some(c=>/Supplier release limit|Supplier bankruptcy/.test(c))).toBe(true);
    expect(broken.events.some(e=>e.effect==='Units past deadline')).toBe(true);
    expect(broken.days.some(d=>d.penaltyCents>0)).toBe(true);
  });
});

describe('Monte Carlo future engine',()=>{
  const snapshot = corridor();
  const config = makeConfig(snapshot,'apocalypse','Commander','P1');

  it('exposes the five documented sample counts and rejects anything else',()=>{
    expect(SAMPLE_COUNTS).toEqual([100,500,1000,5000,10000]);
    expect(()=>runMonteCarlo(snapshot,config,250)).toThrow(/sample count/i);
    expect(()=>runMonteCarlo(snapshot,config,0)).toThrow();
  });

  it('reports coherent statistics, tail risk and representative samples',()=>{
    const result = runMonteCarlo(snapshot,config,100);
    expect(result.count).toBe(100);
    expect(result.seed).toBe(config.seed);
    expect(result.outcomes).toHaveLength(100);
    expect(result.fan).toHaveLength(config.horizon);
    for(const probability of [result.survivalProbability,result.cashDepletionProbability,result.serviceBreachProbability]){
      expect(probability).toBeGreaterThanOrEqual(0);
      expect(probability).toBeLessThanOrEqual(1);
    }
    for(const stats of [result.loss,result.cash,result.service]){
      expect(stats.min).toBeLessThanOrEqual(stats.p5);
      expect(stats.p5).toBeLessThanOrEqual(stats.median);
      expect(stats.median).toBeLessThanOrEqual(stats.p95);
      expect(stats.p95).toBeLessThanOrEqual(stats.max);
    }
    expect(result.cvar95Cents).toBeGreaterThanOrEqual(result.var95Cents);
    for(const day of result.fan){ expect(day.p5).toBeLessThanOrEqual(day.p50); expect(day.p50).toBeLessThanOrEqual(day.p95); }
    const {best,median,worst} = result.representatives;
    for(const index of [best,median,worst]){ expect(index).toBeGreaterThanOrEqual(0); expect(index).toBeLessThan(100); }
    const profit = (i:number)=>result.outcomes[i]!.profitCents;
    expect(profit(worst)).toBeLessThanOrEqual(profit(median));
    expect(profit(median)).toBeLessThanOrEqual(profit(best));
    // Losses are measured against the no-crisis reference and can never be negative.
    expect(result.outcomes.every(o=>o.lossCents>=0)).toBe(true);
    expect(Number.isFinite(result.referenceProfitCents)).toBe(true);
  });

  it('is reproducible from its seed and responds to a different seed',()=>{
    const first = runMonteCarlo(snapshot,config,100);
    const again = runMonteCarlo(snapshot,config,100);
    expect(again).toEqual(first);
    const moved = runMonteCarlo(snapshot,{...config,seed:(config.seed+12345)>>>0},100);
    expect(moved.outcomes.map(o=>o.profitCents)).not.toEqual(first.outcomes.map(o=>o.profitCents));
    // A sampled scenario must replay exactly from its index alone.
    const replay = simulate(snapshot,config,first.representatives.worst);
    expect(replay.summary.profitCents).toBe(first.outcomes[first.representatives.worst]!.profitCents);
  });

  it('reports monotone progress that finishes on the requested count',()=>{
    const seen:number[] = [];
    const result = runMonteCarlo(snapshot,config,500,(completed,total)=>{
      expect(total).toBe(500);
      seen.push(completed);
    });
    expect(seen.length).toBeGreaterThan(1);
    expect(seen.at(-1)).toBe(500);
    for(let i=1;i<seen.length;i++) expect(seen[i]!).toBeGreaterThan(seen[i-1]!);
    expect(result.outcomes).toHaveLength(500);
  });

  it('keeps every sampled draw inside its declared distribution support',()=>{
    const result = runMonteCarlo(snapshot,config,500);
    for(const outcome of result.outcomes){
      expect(outcome.service).toBeGreaterThanOrEqual(0);
      expect(outcome.service).toBeLessThanOrEqual(1);
      expect(outcome.deliveredUnits).toBeLessThanOrEqual(outcome.demandUnits);
      expect(Number.isSafeInteger(outcome.endingCashCents)).toBe(true);
      expect(outcome.recoveryCostCents).toBeGreaterThanOrEqual(0);
      if(outcome.firstCashBreach!==null){
        expect(outcome.firstCashBreach).toBeGreaterThanOrEqual(0);
        expect(outcome.firstCashBreach).toBeLessThan(config.horizon);
      }
    }
    // Survival is defined by the configured thresholds, so it must agree with them sample by sample.
    for(const outcome of result.outcomes)
      expect(outcome.survived).toBe(outcome.minimumCashCents>=config.reserveCents
        && outcome.firstCashBreach===null && outcome.service>=config.serviceTarget);
  });
});
