import { z } from 'zod';
import type { Allocation, Options, Plan, Snapshot } from './model';

export const objectiveLabels = {
  balanced: 'Balance service, cost and exposure',
  cost: 'Minimize recovery cost',
  service: 'Maximize on-time units',
  profit: 'Maximize incremental contribution',
  exposure: 'Minimize revenue exposure',
  backorders: 'Minimize unserved units',
  liquidity: 'Preserve cash',
  risk: 'Favor reliable sourcing',
} as const;
export const objectiveNames = ['balanced', 'cost', 'service', 'profit', 'exposure', 'backorders', 'liquidity', 'risk'] as const;
export const settingsSchema = z.object({
  objective: z.enum(objectiveNames).default('balanced'),
  targetPct: z.number().min(0).max(100).default(0),
  cashCents: z.number().int().min(0).max(100_000_000).default(250000),
  reserveCents: z.number().int().min(0).max(100_000_000).default(0),
  excludeSupplier: z.string().max(80).default(''),
  weights: z.object({ service: z.number().min(0).max(1), cost: z.number().min(0).max(1), revenue: z.number().min(0).max(1) })
    .refine(w => w.service + w.cost + w.revenue > 0, 'Choose at least one positive objective weight')
    .default({ service: 0.45, cost: 0.15, revenue: 0.4 }),
});
export type SolverSettings = z.infer<typeof settingsSchema>;
export const perturbations = ['base', 'budget', 'supplier capacity', 'route capacity', 'demand', 'cost', 'lead time', 'service target'] as const;
export type Perturbation = typeof perturbations[number];
export type SolverStatus = 'Optimal' | 'Feasible' | 'Infeasible' | 'Unbounded' | 'Time limit reached' | 'Solver error';
export type SolverEvidence = {
  status: SolverStatus; verified: boolean; objectiveValue: number | null; gap: number | null;
  runtimeMs: number; variables: number; constraints: number; binding: string[]; maxViolation: number | null;
  settings: SolverSettings; message: string;
};
export type SolverResult = { solver: SolverEvidence; plan: Plan | null };
export type SolverRequest = { snapshot: Snapshot; options: Options; settings: SolverSettings; perturbation: Perturbation };
export function spendLimit(options: Options, settings: SolverSettings) {
  return Math.min(options.budgetCents, Math.max(0, settings.cashCents - settings.reserveCents));
}
export function reservedUsage(snapshot: Snapshot) {
  const lanes = new Map<string, number>(), docks = new Map<string, number>(), inbound = new Map<string, number>();
  const add = (map: Map<string,number>, key:string, q:number) => map.set(key,(map.get(key) ?? 0)+q);
  for (const order of snapshot.orders) for (const a of order.allocations) {
    for (const [i,lane] of a.laneIds.entries()) {
      const day = a.laneDepartures[i]!;
      if (day >= snapshot.day) add(lanes, timeKey(lane,day), a.quantity);
    }
    const last = a.laneDepartures.at(-1)!;
    if (last >= snapshot.day) {
      add(docks, timeKey(a.warehouseId,last), a.quantity);
      if (a.source !== a.warehouseId) add(inbound,a.warehouseId,a.quantity);
    }
    if (!a.purchase && a.source !== a.warehouseId && a.laneDepartures[0]! >= snapshot.day)
      add(docks,timeKey(a.source,a.laneDepartures[0]!),a.quantity);
  }
  return {lanes,docks,inbound};
}
export const timeKey = (id:string,day:number) => JSON.stringify([id,day]);
export const resourceKey = (id:string,sku:string) => JSON.stringify([id,sku]);

export function vary(input: SolverRequest): SolverRequest {
  if (input.perturbation === 'base') return input;
  const trial = structuredClone(input), { snapshot:s, options:o, settings:p } = trial;
  switch (trial.perturbation) {
    case 'budget': o.budgetCents = Math.floor(o.budgetCents * 0.8); break;
    case 'supplier capacity': for(const row of s.suppliers) row.quantity = Math.floor(row.quantity*0.8); break;
    case 'route capacity': for(const row of s.lanes) row.capacity = Math.floor(row.capacity*0.8); break;
    case 'demand': for(const row of s.orders) row.quantity = Math.min(1_000_000, row.quantity + Math.ceil((row.quantity-row.fulfilled)*0.2)); break;
    case 'cost': for(const row of s.lanes) row.unitCents = Math.min(100_000_000, Math.round(row.unitCents*1.2)); break;
    case 'lead time': for(const row of s.suppliers) row.leadDays = Math.min(365,row.leadDays+1); break;
    case 'service target': p.targetPct = Math.min(100,p.targetPct+10); break;
  }
  return trial;
}
export function lineRevenue(s:Snapshot, allocations:Allocation[]) {
  const prices = new Map(s.products.map(p => [p.id,p.saleCents]));
  return allocations.reduce((n,a) => n + a.quantity * prices.get(a.sku)!, 0);
}
