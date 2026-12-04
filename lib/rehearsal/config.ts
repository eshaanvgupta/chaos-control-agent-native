import { z } from 'zod';
import type { Snapshot } from '../model';
import { bounds,distributionSchema,type Distribution } from './distributions';

export const DIFFICULTIES = ['Analyst','Commander','Apocalypse'] as const;
export const POLICIES = ['Conserve','Replenish','Expedite'] as const;
export const SAMPLE_COUNTS = [100,500,1000,5000,10000] as const;
type Target = 'supplier'|'warehouse'|'route'|'zone'|'all';
const crisis = <T extends string>(id:T,name:string,category:string,target:Target) => ({id,name,category,target});
export const CRISES = [
  crisis('bankruptcy','Supplier bankruptcy','Supplier','supplier'),
  crisis('material','Raw material shortage','Supplier','supplier'),
  crisis('production','Supplier production outage','Supplier','supplier'),
  crisis('price','Supplier price increase','Supplier','supplier'),
  crisis('port','Port closure','Logistics','route'),
  crisis('strike','Transportation strike','Logistics','route'),
  crisis('fuel','Fuel price shock','Logistics','route'),
  crisis('route','Route capacity reduction','Logistics','route'),
  crisis('warehouse','Warehouse outage','Infrastructure','warehouse'),
  crisis('factory','Factory breakdown','Infrastructure','supplier'),
  crisis('power','Power failure','Infrastructure','warehouse'),
  crisis('storage','Storage capacity reduction','Infrastructure','warehouse'),
  crisis('surge','Demand surge','Demand','zone'),
  crisis('collapse','Demand collapse','Demand','zone'),
  crisis('substitution','Product substitution','Demand','zone'),
  crisis('priority','Critical customer priority changes','Demand','zone'),
  crisis('capital','Working capital shortage','Financial','all'),
  crisis('interest','Interest rate shock','Financial','all'),
  crisis('currency','Currency depreciation','Financial','supplier'),
  crisis('payments','Delayed customer payments','Financial','zone'),
  crisis('cyber','Business systems unavailable','External','warehouse'),
  crisis('disaster','Natural disaster','External','warehouse'),
  crisis('trade','Trade restrictions','External','supplier'),
  crisis('regional','Multi-region operational failure','External','all'),
] as const;
export type CrisisKind=typeof CRISES[number]['id'];
export const MISSIONS = [
  {id:'blackout',name:'Operation Blackout',briefing:'Your primary supplier stops releasing stock. Decide whether available stock can carry the order book.',objective:'Meet the service floor through the outage.',shocks:['bankruptcy']},
  {id:'tsunami',name:'Demand Tsunami',briefing:'A burst of orders concentrates pressure on dispatch and cash collection.',objective:'Protect service during peak demand.',shocks:['surge','priority']},
  {id:'cascade',name:'Cascade Failure',briefing:'A material bottleneck is followed by a warehouse power failure and slow collection.',objective:'Limit the chain reaction while protecting liquidity.',shocks:['material','power','payments']},
  {id:'warehouse',name:'The Last Warehouse',briefing:'A principal facility loses handling capacity. Other facilities must serve the same customers.',objective:'Fulfill demand from the available warehouses.',shocks:['warehouse','storage']},
  {id:'winter',name:'Financial Winter',briefing:'Funds become restricted while customers take longer to pay.',objective:'Keep cash above the reserve throughout the rehearsal.',shocks:['capital','payments','interest']},
  {id:'maritime',name:'Maritime Nightmare',briefing:'An inbound corridor closes as freight costs rise across the network.',objective:'Preserve margin and shift procurement to usable corridors.',shocks:['port','fuel','trade']},
  {id:'ghost',name:'Ghost in the Machine',briefing:'A simulated systems outage reduces warehouse processing and delays collections.',objective:'Restore on-time service before balances deteriorate.',shocks:['cyber','payments']},
  {id:'apocalypse',name:'Apocalypse Protocol',briefing:'Rehearse supplier failure, route congestion, a demand spike and restricted working capital together.',objective:'Achieve both the cash reserve and on-time service target.',shocks:['bankruptcy','route','surge','capital']},
] as const;
/** Shocks that degrade a physical site, so the mission aims them at the largest stocking warehouse. */
const SITE_SHOCKS=['warehouse','cyber','power','disaster'] as const;
const amount=z.number().int().min(0).max(100_000_000);
const fraction=z.number().min(0).max(1);
const eventSchema=z.object({
  kind:z.enum(CRISES.map(x=>x.id) as [CrisisKind,...CrisisKind[]]),target:z.string().min(1).max(80),
  startDay:z.number().int().min(0).max(59),duration:z.number().int().min(1).max(60),
  severity:fraction,probability:fraction,recoveryRate:fraction,correlationGroup:z.string().max(50),
});
export type CrisisEvent=z.infer<typeof eventSchema>;
const uncertaintySchema=z.object({
  demand:distributionSchema,procurement:distributionSchema,fuel:distributionSchema,
  supplierDelay:distributionSchema,transportDelay:distributionSchema,downtime:distributionSchema,
  recoveryDays:distributionSchema,paymentDelay:distributionSchema,cancellation:distributionSchema,
});
const schema=z.object({
  missionId:z.enum(MISSIONS.map(m=>m.id) as [string,...string[]]),difficulty:z.enum(DIFFICULTIES),
  sku:z.string().min(1).max(80),policy:z.enum(POLICIES),seed:z.number().int().min(0).max(0xffffffff),
  horizon:z.number().int().min(1).max(60),openingCashCents:amount,fixedDailyCents:amount,
  paymentDays:z.number().int().min(0).max(60),reserveCents:amount,serviceTarget:fraction,
  handlingUnitCents:amount,penaltyUnitDayCents:amount,openingUnitCostCents:amount,
  annualInterestRate:z.number().min(0).max(2),events:z.array(eventSchema).max(24),uncertainty:uncertaintySchema,
});
export type RehearsalConfig=z.infer<typeof schema>;
export type Difficulty=typeof DIFFICULTIES[number];

export function targetsFor(snapshot:Snapshot,sku:string,kind:string):string[] {
  const target=CRISES.find(c=>c.id===kind)?.target;
  const suppliers=new Set(snapshot.suppliers.filter(s=>s.sku===sku).map(s=>s.id));
  const zones=new Set(snapshot.orders.filter(o=>o.sku===sku).map(o=>o.zone));
  const warehouses=new Set(snapshot.warehouses.map(w=>w.id));
  if(target==='all')return ['*'];
  if(target==='supplier')return ['*',...suppliers];
  if(target==='zone')return ['*',...zones];
  if(target==='warehouse')return ['*',...warehouses];
  if(target==='route')return ['*',...snapshot.lanes.filter(l=>(suppliers.has(l.from)&&warehouses.has(l.to))||(warehouses.has(l.from)&&zones.has(l.to))).map(l=>l.id)];
  return [];
}

export function validateConfig(snapshot:Snapshot,input:unknown):RehearsalConfig {
  const c=schema.parse(input);
  if(!snapshot.products.some(p=>p.id===c.sku))throw new Error('Select a product in this workspace.');
  for(const e of c.events)if(!targetsFor(snapshot,c.sku,e.kind).includes(e.target))throw new Error('Crisis target is outside this product corridor.');
  for(const [key,d] of Object.entries(c.uncertainty)){
    const [lo,hi]=bounds(d);
    const limit=key==='cancellation'?1:['demand','procurement','fuel'].includes(key)?5:60;
    if(lo<0||hi>limit)throw new Error('Uncertainty outside physical bounds: '+key);
  }
  // A product's entire modeled regular + committed demand at maximum severity must fit integer-cent accounting.
  const units=snapshot.orders.filter(o=>o.sku===c.sku).reduce((n,o)=>n+o.quantity,0);
  const sale=snapshot.products.find(p=>p.id===c.sku)!.saleCents;
  if(units*15*Math.max(sale,c.penaltyUnitDayCents*c.horizon,c.openingUnitCostCents)>Number.MAX_SAFE_INTEGER/4)
    throw new Error('This corridor exceeds safe integer accounting limits.');
  return c;
}
export function makeConfig(snapshot:Snapshot,missionId:string='blackout',difficulty:Difficulty='Commander',sku=snapshot.products[0]!.id):RehearsalConfig {
  const m=MISSIONS.find(x=>x.id===missionId);
  if(!m)throw new Error('Unknown mission.');
  const item=snapshot.products.find(p=>p.id===sku);
  if(!item)throw new Error('Unknown product.');
  const level=DIFFICULTIES.indexOf(difficulty);
  const units=snapshot.orders.filter(o=>o.sku===sku).reduce((n,o)=>n+o.quantity-o.fulfilled,0);
  const income=units*item.saleCents;
  const offers=snapshot.suppliers.filter(p=>p.sku===sku);
  const cap=(x:number)=>Math.min(100_000_000,Math.round(x));
  const events=m.shocks.map((kind,i):CrisisEvent=>{
    const targets=targetsFor(snapshot,sku,kind);
    const primary=(SITE_SHOCKS as readonly string[]).includes(kind) ?
      [...snapshot.inventory].filter(r=>r.sku===sku).sort((a,b)=>b.quantity-a.quantity)[0]?.warehouseId : undefined;
    return {kind,target:['fuel','surge','payments','priority','route'].includes(kind)?'*':primary??targets[1]??'*',
      startDay:m.id==='cascade'||m.id==='apocalypse'?i:0,duration:3+level*2,severity:0.55+level*0.225,
      probability:1,recoveryRate:[0.5,0.3,0.15][level]!,correlationGroup:''};
  });
  const days=(p:number):Distribution=>({type:'bernoulli',p,low:0,high:1});
  return validateConfig(snapshot,{missionId,difficulty,sku,policy:'Replenish',seed:snapshot.seed>>>0,horizon:14,
    openingCashCents:cap(Math.max(1000,income*[0.55,0.35,0.18][level]!)),fixedDailyCents:cap(Math.max(20,income*0.008)),
    reserveCents:cap(income*0.04),serviceTarget:[0.6,0.75,0.88][level],paymentDays:3+level,
    handlingUnitCents:15,penaltyUnitDayCents:Math.round(item.saleCents*0.006),
    openingUnitCostCents:offers.length?Math.min(...offers.map(o=>o.unitCents)):Math.round(item.saleCents*0.4),
    annualInterestRate:0.12,events,uncertainty:{
      demand:{type:'triangular',min:0.7,mode:1,max:1.45},procurement:{type:'lognormal',mean:0,sd:0.15,min:0.7,max:1.7},
      fuel:{type:'normal',mean:1,sd:0.2,min:0.5,max:1.7},supplierDelay:{type:'categorical',values:[0,1,3],weights:[6,3,1]},
      transportDelay:days(0.2),downtime:days(0.15),recoveryDays:{type:'uniform',min:0,max:2},
      paymentDelay:{type:'categorical',values:[0,2,5],weights:[6,3,1]},cancellation:{type:'bernoulli',p:0.1,low:0,high:0.15},
    }});
}
