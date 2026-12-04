import type { ModelData } from 'highs';
import type { Allocation, Snapshot } from './model';
import { reservedUsage, resourceKey, spendLimit, timeKey, type SolverRequest } from './optimizer-settings';

export const MAX_COLUMNS = 40000;
const maxRouteChecks = 2_000_000;
type Route = Omit<Allocation, 'arrivalDay'|'laneDepartures'|'orderId'|'quantity'> & {
  legs: Snapshot['lanes']; earliest: number; available: number; reliability: number;
};
export type ModelColumn = Omit<Allocation,'quantity'>;
export type BuiltModel = {
  data: ModelData; columns: ModelColumn[]; labels: string[]; lower: number[]; upper: number[];
};
export function buildModel({snapshot:s, options:o, settings:g}: SolverRequest): BuiltModel {
  const columns: ModelColumn[] = [], labels: string[] = [], lower:number[] = [], upper:number[] = [];
  const rowIds = new Map<string,number>(), costs:number[] = [], bounds:number[] = [], starts:number[] = [0], indices:number[] = [], values:number[] = [];
  function row(key:unknown[], label:string, lo:number, hi:number) {
    const name = JSON.stringify(key), existing = rowIds.get(name);
    if(existing !== undefined) return existing;
    const id = labels.length;
    labels.push(label); lower.push(lo); upper.push(hi); rowIds.set(name,id);
    return id;
  }
  const reserved = reservedUsage(s);
  const demand = s.orders.reduce((n,r)=>n+r.quantity,0);
  const prices = new Map(s.products.map(r=>[r.id,r.saleCents]));
  const sales = s.orders.reduce((n,r)=>n+r.quantity*prices.get(r.sku)!,0);
  if(!Number.isSafeInteger(sales)) throw new Error('Order value exceeds safe integer accounting limits.');
  const alreadyOnTime = s.orders.reduce((n,r)=>n+r.allocations.reduce((v,a)=>v+(a.arrivalDay<=r.dueDay?a.quantity:0),0),0);
  const target = row(['service'],'Minimum on-time units',Math.max(0,Math.ceil(g.targetPct/100*demand)-alreadyOnTime), Infinity);
  const budget = row(['spend'],'Recovery budget / available working capital',0,spendLimit(o,g));
  const active = new Map(s.warehouses.filter(w=>w.active).map(w=>[w.id,w]));
  const stock = new Map(s.inventory.map(i=>[resourceKey(i.warehouseId,i.sku),i.quantity]));
  const supplies = new Map(s.suppliers.map(r=>[resourceKey(r.id,r.sku),r]));
  const storage = new Map(s.warehouses.map(w=>[w.id,Math.max(0,w.capacity-s.inventory.filter(i=>i.warehouseId===w.id).reduce((n,i)=>n+i.quantity,0)-(reserved.inbound.get(w.id)??0))]));
  const into = new Map<string,Snapshot['lanes']>();
  for(const l of s.lanes) if(!l.blocked && l.capacity>0) {
    const list=into.get(l.to)??[]; list.push(l); into.set(l.to,list);
  }
  let checks = 0;
  for(const order of s.orders) {
    const end = Math.min(order.dueDay,s.day+o.horizon), need = order.quantity-order.fulfilled;
    if(!need || end<s.day) continue;
    const d = row(['order',order.id],`Demand ${order.id}`,0,need);
    function schedule(route:Route) {
      const travel = route.legs.reduce((n,l)=>n+l.days,0), value = prices.get(order.sku)!;
      const available = Math.min(need,route.available);
      if(!available || route.unitCents>100_000_000 || route.earliest+travel>end) return;
      const wh=active.get(route.warehouseId)!;
      const supply = row(['source',route.source,order.sku],`Available ${route.source} / ${order.sku}`,0,route.available);
      const moves = route.source !== wh.id;
      const inbound = moves?row(['inbound',wh.id],`Inbound storage ${wh.id}`,0,storage.get(wh.id)!):null;
      if(moves && storage.get(wh.id)===0) return;
      // All units delivered by deadline. The objective has one consistent unit per solve.
      const weights = g.weights, weightTotal = weights.cost+weights.service+weights.revenue;
      let score: number;
      switch(g.objective) {
        case 'service': case 'backorders': score=1; break;
        case 'exposure': score=value; break;
        case 'profit': score=value-route.unitCents; break;
        case 'cost': case 'liquidity': score=-route.unitCents; break;
        case 'risk': score=route.reliability; break;
        case 'balanced': score=10000*(weights.service/demand + weights.revenue*value/Math.max(1,sales) - weights.cost*route.unitCents/Math.max(1,spendLimit(o,g)))/weightTotal; break;
      }
      for(let start=route.earliest; start<=end-travel; start++) {
        if(columns.length>=MAX_COLUMNS) throw new Error('Model exceeds the 40,000-route/day decision limit. Reduce the planning horizon or split this dataset.');
        const departures:number[] = [], terms = new Map<number,number>([[target,1],[d,1],[supply,1]]);
        if(route.unitCents) terms.set(budget,route.unitCents);
        if(inbound!==null) terms.set(inbound,1);
        let day=start;
        for(const lane of route.legs) {
          departures.push(day);
          const residual=Math.max(0,lane.capacity-(reserved.lanes.get(timeKey(lane.id,day))??0));
          terms.set(row(['lane',lane.id,day],`Lane ${lane.id} day ${day}`,0,residual),1);
          if(active.has(lane.from)) {
            const cap=Math.max(0,active.get(lane.from)!.dailyCapacity-(reserved.docks.get(timeKey(lane.from,day))??0));
            terms.set(row(['dock',lane.from,day],`Processing ${lane.from} day ${day}`,0,cap),1);
          }
          day+=lane.days;
        }
        columns.push({orderId:order.id,sku:order.sku,source:route.source,warehouseId:wh.id,laneIds:route.laneIds,laneDepartures:departures,arrivalDay:day,unitCents:route.unitCents,purchase:route.purchase});
        for(const [index,coefficient] of terms) { indices.push(index); values.push(coefficient); }
        starts.push(indices.length); costs.push(score); bounds.push(available);
      }
    }
    for(const out of into.get(order.zone)??[]) {
      if(!active.has(out.from)) continue;
      const base = {sku:order.sku, warehouseId:out.from};
      schedule({...base,source:out.from,legs:[out],laneIds:[out.id],unitCents:out.unitCents,purchase:false,earliest:s.day,available:stock.get(resourceKey(out.from,order.sku))??0,reliability:1});
      for(const leg of into.get(out.from)??[]) {
        if(++checks>maxRouteChecks) throw new Error('Route enumeration exceeds the planning limit. Split this dataset.');
        const purchase=!active.has(leg.from), p=supplies.get(resourceKey(leg.from,order.sku));
        if(purchase && (!o.allowPurchases || !p || p.id===g.excludeSupplier)) continue;
        schedule({...base,source:leg.from,legs:[leg,out],laneIds:[leg.id,out.id],unitCents:leg.unitCents+out.unitCents+(purchase?p!.unitCents:0),purchase,
          earliest:s.day+(purchase?p!.leadDays:0),available:purchase?p!.quantity:stock.get(resourceKey(leg.from,order.sku))??0,reliability:purchase?p!.reliability:1});
      }
    }
  }
  // A fixed zero column keeps the native solver's feasibility check active for an empty route set.
  if(!columns.length) {costs.push(0);bounds.push(0);starts.push(0);}
  const numCols = costs.length, numRows = labels.length;
  return { columns, labels, lower, upper, data: { numCols, numRows, colCost:costs, colUpper:bounds,colLower:new Array<number>(numCols).fill(0),
    integrality:new Int32Array(numCols).fill(1), rowLower:lower,rowUpper:upper,matrix:{format:'csc',numCols,numRows,starts,indices,values} } };
}
