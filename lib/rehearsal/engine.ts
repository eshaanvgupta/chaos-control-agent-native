import type { Snapshot } from '../model';
import { validateSnapshot } from '../model';
import { CRISES,validateConfig,type CrisisKind,type RehearsalConfig } from './config';
import { draw,generator } from './distributions';

export type Trace={day:number;node:string;cause:string;effect:string;quantity:number;unit:string};
export type Day={
  day:number;cashCents:number;receivableCents:number;inventoryUnits:number;inTransitUnits:number;demandUnits:number;
  deliveredUnits:number;revenueCents:number;collectionCents:number;procurementCents:number;transportCents:number;
  fixedCents:number;handlingCents:number;penaltyCents:number;interestCents:number;emergencyCents:number;
  costOfGoodsCents:number;financingCents:number;service:number;purchaseUnits:number;
  stockValueCents:number;onTimeUnits:number;profitCents:number;backlogUnits:number;
};
export type Outcome={
  endingCashCents:number;minimumCashCents:number;service:number;demandUnits:number;deliveredUnits:number;
  revenueCents:number;revenueLossCents:number;recoveryCostCents:number;profitCents:number;firstCashBreach:number|null;
  survived:boolean;score:number;closingReceivableCents:number;grossProfitCents:number;workingCapitalRequirementCents:number;
  cashFlowCents:number;breakEvenRevenueCents:number|null;recoveryDay:number|null;
};
export type Trajectory={days:Day[];events:Trace[];summary:Outcome;openingUnits:number;openingStockValueCents:number;traceTruncated:boolean};
type Route={id:string;warehouse:number;partner:number;capacity:number;days:number;cost:number};
type Booking={zone:number;due:number;release:number;units:number;priority:number;id:string};
type Parcel={day:number;units:number;value:number;location:number;due:number};
const sum=(v:number[])=>v.reduce((a,b)=>a+b,0);
const cap=(x:number)=>Math.min(1,Math.max(0,x));

export function prepare(snapshot:Snapshot,raw:RehearsalConfig){
  const s=validateSnapshot(snapshot), c=validateConfig(s,raw);
  const item=s.products.find(p=>p.id===c.sku)!;
  const zones=[...new Set(s.orders.filter(o=>o.sku===c.sku).map(o=>o.zone))].sort();
  const suppliers=s.suppliers.filter(o=>o.sku===c.sku).sort((a,b)=>a.id.localeCompare(b.id));
  const warehouses=[...s.warehouses].sort((a,b)=>a.id.localeCompare(b.id)).map(w=>({
    ...w,stock:s.inventory.find(i=>i.warehouseId===w.id&&i.sku===c.sku)?.quantity??0,
    room:w.capacity-s.inventory.filter(i=>i.warehouseId===w.id&&i.sku!==c.sku).reduce((n,i)=>n+i.quantity,0),
  }));
  const inbound:Route[]=[],outbound:Route[]=[];
  const sortRoutes=(a:Route,b:Route)=>a.cost-b.cost||a.days-b.days||a.id.localeCompare(b.id);
  for(const lane of s.lanes.filter(l=>!l.blocked)){
    const si=suppliers.findIndex(p=>p.id===lane.from), dest=warehouses.findIndex(w=>w.id===lane.to);
    const origin=warehouses.findIndex(w=>w.id===lane.from),zi=zones.indexOf(lane.to);
    const data={id:lane.id,capacity:lane.capacity,days:lane.days,cost:lane.unitCents};
    if(si>=0&&dest>=0)inbound.push({...data,warehouse:dest,partner:si});
    if(origin>=0&&zi>=0)outbound.push({...data,warehouse:origin,partner:zi});
  }
  inbound.sort((a,b)=>c.policy==='Expedite'?(suppliers[a.partner]!.leadDays+a.days-suppliers[b.partner]!.leadDays-b.days)||sortRoutes(a,b)
    :(a.cost+suppliers[a.partner]!.unitCents-b.cost-suppliers[b.partner]!.unitCents)||sortRoutes(a,b));
  outbound.sort((a,b)=>c.policy==='Expedite'?(a.days-b.days)||sortRoutes(a,b):sortRoutes(a,b));
  const book:Booking[]=[],transit:Parcel[]=[];
  // Honour dated departures reserved in the original plan, including routes serving other products.
  const reserved=new Map<string,number>(),processing=new Map<string,number>();
  const add=(map:Map<string,number>,key:string,n:number)=>map.set(key,(map.get(key)??0)+n);
  for(const order of s.orders){
    for(const a of order.allocations){
      for(let j=0;j<a.laneIds.length;j++){
        const d=a.laneDepartures[j]!-s.day;
        if(d>=0&&d<c.horizon) {
          add(reserved,a.laneIds[j]+'|'+d,a.quantity);
          const lane=s.lanes.find(l=>l.id===a.laneIds[j]);
          if(lane&&warehouses.some(w=>w.id===lane.from))add(processing,lane.from+'|'+d,a.quantity);
        }
      }
      if(order.sku===c.sku&&a.arrivalDay>s.day)transit.push({day:a.arrivalDay-s.day,units:a.quantity,
        value:a.quantity*c.openingUnitCostCents,location:zones.indexOf(order.zone),due:order.dueDay-s.day});
    }
    if(order.sku!==c.sku||order.quantity===order.fulfilled)continue;
    const due=order.dueDay-s.day,release=Math.max(0,due-2);
    if(release<c.horizon)book.push({zone:zones.indexOf(order.zone),units:order.quantity-order.fulfilled,due,release,
      priority:{standard:1,high:2,critical:3}[order.priority],id:order.id});
  }
  book.sort((a,b)=>a.release-b.release||b.priority-a.priority||a.due-b.due||a.id.localeCompare(b.id));
  return {c,item,zones,suppliers,warehouses,inbound,outbound,book,transit,reserved,processing};
}
export type Corridor=ReturnType<typeof prepare>;

function scenario(c:RehearsalConfig,index?:number) {
  const random=generator(c.seed,index??-1);
  const base={demand:1,procurement:1,fuel:1,supplierDelay:0,transportDelay:0,downtime:0,recoveryDays:0,paymentDelay:0,cancellation:0};
  if(index!==undefined) for(const key of Object.keys(base) as (keyof typeof base)[])base[key]=draw(c.uncertainty[key],random());
  const groups=new Map<string,number>();
  const events=c.events.filter(e=>{
    let u=groups.get(e.correlationGroup);
    if(u===undefined){u=random();if(e.correlationGroup)groups.set(e.correlationGroup,u);}
    return u<e.probability;
  });
  return {params:base,events};
}

export function evaluateScenario(m:Corridor,index?:number,detail=true):Trajectory{
  const {c,item,warehouses,suppliers,zones,inbound,outbound}=m;
  const {params,events}=scenario(c,index);
  // These mutable arrays belong to this trajectory only.
  const units=warehouses.map(w=>w.stock),values=units.map(n=>n*c.openingUnitCostCents);
  const supplyUsed=suppliers.map(()=>0),reservedSpace=warehouses.map(()=>0);
  const pending=m.transit.map(p=>({...p})),incoming:Parcel[]=[];
  const work:(Booking&{left:number})[]=[];
  const receipts=new Map<number,number>();
  const days:Day[]=[],traces:Trace[]=[];
  let traceTruncated=false;
  let cash=c.openingCashCents,receivable=0,locked=0,remainingToBook=0;
  let totalDemand=sum(pending.map(p=>p.units)),totalDelivered=0,totalOnTime=0,totalRevenue=0,totalCost=0,totalProfit=0,totalCogs=0,totalFixed=0,totalVariable=0;
  let minimumCash=cash,firstBreach:number|null=cash<=0?0:null,recoveryDay:number|null=null,everBelowOpening=false;
  const dueLedger=new Map<number,number>();
  const dueAdd=(d:number,n:number)=>dueLedger.set(d,(dueLedger.get(d)??0)+n);
  for(const p of pending)dueAdd(p.due,p.units);
  const openingUnits=sum(units)+totalDemand,openingStockValueCents=sum(values)+sum(pending.map(p=>p.value));
  let day=0;
  function trace(node:string,cause:string,effect:string,quantity:number,unit:string){
    if(!detail||!quantity)return;
    if(traces.length>=8000){traceTruncated=true;return;}
    traces.push({day,node,cause,effect,quantity,unit});
  }
  const coverage=outbound.map(l=>l.partner);
  for(day=0;day<c.horizon;day++){
    const active=events.map(e=>{
      const since=day-e.startDay;
      const end=e.duration+Math.round(params.recoveryDays);
      const strength=since<0?0:Math.max(0,e.severity-Math.max(0,since-end+1)*e.recoveryRate);
      return {...e,strength};
    }).filter(e=>e.strength>0);
    const shock=(kind:CrisisKind,id:string='*')=>{
      let remain=1;
      for(const e of active)if(e.kind===kind&&(e.target==='*'||e.target===id))remain*=1-e.strength;
      return 1-remain;
    };
    for(const e of active)trace(e.target==='*'?'Corridor':e.target,CRISES.find(x=>x.id===e.kind)!.name,'Direct disruption',Math.round(100*e.strength),'% severity');
    const regional=1-shock('regional');
    const processing=warehouses.map(w=>Math.max(0,Math.floor(w.dailyCapacity*(w.active?1:0)*regional*
      (1-shock('warehouse',w.id))*(1-shock('power',w.id))*(1-shock('cyber',w.id))*(1-shock('disaster',w.id))*
      (day<Math.round(params.downtime)?0:1))-(m.processing.get(w.id+'|'+day)??0)));
    const laneCapacity=(l:Route)=>Math.max(0,Math.floor(l.capacity*regional*(1-shock('route',l.id))*
      (1-shock('port',l.id))*(1-shock('strike',l.id)))-(m.reserved.get(l.id+'|'+day)??0));
    const outboundCapacity=outbound.map(laneCapacity);
    const d:Day={day,cashCents:0,receivableCents:0,inventoryUnits:0,inTransitUnits:0,demandUnits:0,deliveredUnits:0,revenueCents:0,
      collectionCents:0,procurementCents:0,transportCents:0,fixedCents:c.fixedDailyCents,handlingCents:0,penaltyCents:0,interestCents:0,
      emergencyCents:0,costOfGoodsCents:0,financingCents:0,service:1,purchaseUnits:0,stockValueCents:0,onTimeUnits:0,profitCents:0,backlogUnits:0};
    const nextLocked=Math.round(c.openingCashCents*shock('capital'));
    d.financingCents=locked-nextLocked;locked=nextLocked;cash+=d.financingCents;
    trace('Treasury','Working capital restriction',d.financingCents<0?'Cash restricted':'Cash released',d.financingCents,'cents');
    function collect(n:number){receivable-=n;cash+=n;d.collectionCents+=n;trace('Treasury','Customer payment due','Cash collected',n,'cents');}
    collect(receipts.get(day)??0);receipts.delete(day);
    function deliver(p:Parcel){
      const revenue=p.units*item.saleCents; const zone=zones[p.location]!;
      d.deliveredUnits+=p.units;totalDelivered+=p.units;d.costOfGoodsCents+=p.value;
      if(day<=p.due){totalOnTime+=p.units;d.onTimeUnits+=p.units;}
      d.revenueCents+=revenue;receivable+=revenue;
      const lag=c.paymentDays+Math.round(params.paymentDelay+shock('payments',zone)*14);
      if(lag===0)collect(revenue);else receipts.set(day+lag,(receipts.get(day+lag)??0)+revenue);
      trace(zone,'Shipment arrived','Recognized customer delivery',p.units,'units');
    }
    for(let i=pending.length-1;i>=0;i--)if(pending[i]!.day<=day){deliver(pending[i]!);pending.splice(i,1);}
    function receive(){
      for(let i=0;i<incoming.length;){
        const p=incoming[i]!,wi=p.location;
        if(p.day>day||processing[wi]===0){i++;continue;}
        const q=Math.min(p.units,processing[wi]!);
        const v=Math.round(p.value*q/p.units);
        units[wi]!+=q;values[wi]!+=v;processing[wi]!-=q;reservedSpace[wi]!-=q;p.units-=q;p.value-=v;
        trace(warehouses[wi]!.id,'Supplier shipment arrived','Stock received',q,'units');
        if(!p.units)incoming.splice(i,1);else i++;
      }
    }
    receive();
    while(remainingToBook<m.book.length&&m.book[remainingToBook]!.release===day){
      const b=m.book[remainingToBook++]!,zone=zones[b.zone]!;
      const q=Math.round(b.units*params.demand*(1-params.cancellation)*(1+2*shock('surge',zone))*(1-shock('collapse',zone))*(1-shock('substitution',zone)));
      if(!q)continue;
      const priority=shock('priority',zone);
      const due=b.due-Math.round(priority*2);
      work.push({...b,units:q,left:q,due,priority:b.priority+priority*3});totalDemand+=q;d.demandUnits+=q;dueAdd(due,q);
      trace(zone,'Booked sales order '+b.id,'Demand released',q,'units');
    }
    work.sort((a,b)=>b.priority-a.priority||a.due-b.due||a.id.localeCompare(b.id));
    const need=sum(work.map(b=>b.left));
    let procurementNeed=Math.max(0,need-sum(units)-sum(reservedSpace));
    if(c.policy!=='Conserve'&&procurementNeed>0){
      for(const l of inbound){
        if(!procurementNeed)break;
        const wi=l.warehouse,si=l.partner,w=warehouses[wi]!,s=suppliers[si]!;
        if(!w.active||!outbound.some((o,i)=>o.warehouse===wi&&coverage[i]!==undefined&&work.some(b=>b.left&&b.zone===o.partner)))continue;
        const permitted=Math.max(0,Math.floor(s.quantity*regional*(1-shock('bankruptcy',s.id))*(1-shock('production',s.id))*
          (1-shock('factory',s.id))*(1-shock('material',s.id))*(1-shock('trade',s.id)))-supplyUsed[si]!);
        const cost=Math.round(s.unitCents*params.procurement*(1+shock('price',s.id))*(1+shock('currency',s.id)));
        const freight=Math.round(l.cost*params.fuel*(1+shock('fuel',l.id)));
        const premium=c.policy==='Expedite'?Math.round(cost*0.15):0;
        const floor=c.policy==='Expedite'?0:c.reserveCents;
        const affordable=cost+freight+premium>0?Math.max(0,Math.floor((cash-floor)/(cost+freight+premium))):Infinity;
        const space=Math.max(0,Math.floor(w.room*(1-shock('storage',w.id)))-units[wi]!-reservedSpace[wi]!);
        const q=Math.min(procurementNeed,permitted,laneCapacity(l),space,affordable);
        if(!q){if(permitted===0)trace(s.id,'Supplier release limit','Uncovered request',procurementNeed,'units');else if(!affordable)trace('Treasury','Available purchasing cash','Uncovered request',procurementNeed,'units');continue;}
        const delay=Math.round(params.supplierDelay+params.transportDelay);
        const arrival=day+s.leadDays+l.days+(c.policy==='Expedite'?Math.ceil(delay/2):delay);
        if(arrival>=c.horizon)continue;
        const value=cost*q;incoming.push({day:arrival,units:q,value,location:wi,due:0});reservedSpace[wi]!+=q;
        supplyUsed[si]!+=q;procurementNeed-=q;d.purchaseUnits+=q;d.procurementCents+=value;d.transportCents+=freight*q;d.emergencyCents+=premium*q;
        cash-=value+(freight+premium)*q;
        trace(s.id,'Uncovered orders via '+l.id,'Procurement released for day '+arrival,q,'units');
      }
      receive();
    }
    for(const order of work){
      if(!order.left)continue;
      for(let i=0;i<outbound.length&&order.left>0;i++){
        const l=outbound[i]!,wi=l.warehouse;
        if(l.partner!==order.zone)continue;
        const freight=Math.round(l.cost*params.fuel*(1+shock('fuel',l.id)));
        const unitSpend=freight+c.handlingUnitCents;
        const affordable=unitSpend?Math.max(0,Math.floor(cash/unitSpend)):Infinity;
        const q=Math.min(order.left,units[wi]!,outboundCapacity[i]!,processing[wi]!,affordable);
        if(!q)continue;
        const value=Math.round(values[wi]!*(q/units[wi]!));
        values[wi]!-=value;units[wi]!-=q;outboundCapacity[i]!-=q;processing[wi]!-=q;order.left-=q;
        d.transportCents+=q*freight;d.handlingCents+=q*c.handlingUnitCents;cash-=q*unitSpend;
        const arrival=day+l.days+Math.round(params.transportDelay);
        const p={day:arrival,units:q,value,location:order.zone,due:order.due};
        if(arrival===day)deliver(p);else pending.push(p);
        trace(warehouses[wi]!.id,'Sales order '+order.id,'Dispatched on '+l.id+' for day '+arrival,q,'units');
      }
    }
    const overdue=sum(work.filter(b=>b.due<day).map(b=>b.left))+sum(pending.filter(p=>p.due<day).map(p=>p.units));
    d.backlogUnits=sum(work.map(b=>b.left));d.penaltyCents=overdue*c.penaltyUnitDayCents;
    d.interestCents=Math.round(Math.max(0,-cash)*c.annualInterestRate*(1+3*shock('interest'))/365);
    cash-=d.fixedCents+d.interestCents+d.penaltyCents;
    trace('Sales','Stock, cash, transit time or handling capacity constrained fulfillment','Units past deadline',overdue,'unit-days');
    trace('Treasury','Contractual penalty for overdue units','Contract penalty charged',d.penaltyCents,'cents');
    const variable=d.costOfGoodsCents+d.transportCents+d.handlingCents+d.emergencyCents+d.penaltyCents;
    d.profitCents=d.revenueCents-variable-d.fixedCents-d.interestCents;
    d.cashCents=cash;d.receivableCents=receivable;d.inventoryUnits=sum(units);
    d.inTransitUnits=sum(incoming.map(p=>p.units))+sum(pending.map(p=>p.units));
    d.stockValueCents=sum(values)+sum(incoming.map(p=>p.value))+sum(pending.map(p=>p.value));
    // Cumulative on-time deliveries divided by all demand booked so far (open orders count against service).
    d.service=totalDemand?totalOnTime/totalDemand:1;days.push(d);
    totalProfit+=d.profitCents;totalCost+=d.procurementCents+d.transportCents+d.emergencyCents+d.handlingCents;
    totalRevenue+=d.revenueCents;totalCogs+=d.costOfGoodsCents;totalFixed+=d.fixedCents+d.interestCents;totalVariable+=variable;
    minimumCash=Math.min(minimumCash,cash);
    if(firstBreach===null&&cash<=0)firstBreach=day;
    if(everBelowOpening&&recoveryDay===null&&cash>=c.openingCashCents)recoveryDay=day;
    if(cash<c.openingCashCents)everBelowOpening=true;
    if(![cash,receivable,totalProfit,d.stockValueCents,totalCost,totalRevenue].every(Number.isSafeInteger))throw new Error('Scenario exceeds safe integer accounting limits.');
  }
  const service=totalDemand?totalOnTime/totalDemand:1;
  const survived=minimumCash>=c.reserveCents&&firstBreach===null&&service>=c.serviceTarget;
  const liquidity=c.reserveCents?cap(minimumCash/c.reserveCents):minimumCash>0?1:0;
  return {days,events:traces,openingUnits,openingStockValueCents,traceTruncated,summary:{
    endingCashCents:cash,minimumCashCents:minimumCash,service,demandUnits:totalDemand,deliveredUnits:totalDelivered,revenueCents:totalRevenue,
    revenueLossCents:(totalDemand-totalDelivered)*item.saleCents,recoveryCostCents:totalCost,profitCents:totalProfit,firstCashBreach:firstBreach,survived,
    score:Math.round(100*(0.7*service+0.3*liquidity)),closingReceivableCents:receivable,grossProfitCents:totalRevenue-totalCogs,
    workingCapitalRequirementCents:Math.max(0,c.openingCashCents-minimumCash),cashFlowCents:cash-c.openingCashCents,
    breakEvenRevenueCents:totalRevenue>totalVariable?Math.ceil(totalFixed/(1-totalVariable/totalRevenue)):null,recoveryDay,
  }};
}

export function simulate(snapshot:Snapshot,config:RehearsalConfig,sampleIndex?:number){
  if(sampleIndex!==undefined&&(!Number.isInteger(sampleIndex)||sampleIndex<0||sampleIndex>=10000))throw new Error('Invalid sample index.');
  return evaluateScenario(prepare(snapshot,config),sampleIndex);
}
