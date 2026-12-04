import type { Snapshot } from '../model';
import { SAMPLE_COUNTS,type RehearsalConfig } from './config';
import { evaluateScenario,prepare,type Outcome } from './engine';

export type Statistics={min:number;max:number;mean:number;median:number;sd:number;p5:number;p25:number;p75:number;p95:number};
export type SampleOutcome=Outcome & {index:number;lossCents:number};
export type MonteCarloResult={
  count:number;seed:number;outcomes:SampleOutcome[];referenceProfitCents:number;
  fan:{day:number;p5:number;p50:number;p95:number}[];loss:Statistics;cash:Statistics;service:Statistics;
  cashDepletionProbability:number;serviceBreachProbability:number;survivalProbability:number;
  expectedRevenueLossCents:number;expectedRecoveryCostCents:number;var95Cents:number;cvar95Cents:number;
  representatives:{best:number;median:number;worst:number};
};
const sorted=(a:number[])=>[...a].sort((x,y)=>x-y);
const avg=(a:number[])=>a.reduce((n,x)=>n+x,0)/a.length;
function interp(a:number[],q:number){
  const pos=(a.length-1)*q,lo=Math.floor(pos);
  return a[lo]!+(a[Math.ceil(pos)]!-a[lo]!)*(pos-lo);
}
export function statistics(values:number[]):Statistics {
  if(!values.length||!values.every(Number.isFinite))throw new Error('Statistics require finite observations.');
  const a=sorted(values), mean=avg(a);
  return {min:a[0]!,max:a[a.length-1]!,mean,median:interp(a,0.5),sd:Math.sqrt(avg(a.map(x=>(x-mean)**2))),
    p5:interp(a,0.05),p25:interp(a,0.25),p75:interp(a,0.75),p95:interp(a,0.95)};
}
/** Empirical inverse-CDF VaR and upper-tail expected shortfall with fractional boundary mass. */
export function tailRisk(losses:number[],confidence=0.95){
  if(!losses.length||!losses.every(Number.isFinite)||!(confidence>0&&confidence<1))throw new Error('Invalid empirical tail distribution.');
  const a=sorted(losses);
  const mass=a.length*(1-confidence);
  const whole=Math.floor(mass),fraction=mass-whole;
  let area=0;
  for(let i=0;i<whole;i++)area+=a[a.length-1-i]!;
  if(fraction)area+=fraction*a[a.length-1-whole]!;
  return {varCents:a[Math.ceil(confidence*a.length)-1]!,cvarCents:area/mass};
}
export function runMonteCarlo(snapshot:Snapshot,config:RehearsalConfig,count:number,
  progress?:(completed:number,total:number)=>void):MonteCarloResult{
  if(!SAMPLE_COUNTS.some(n=>n===count))throw new Error('Choose a supported sample count.');
  const model=prepare(snapshot,config);
  const {c}=model;
  const reference=evaluateScenario({...model,c:{...c,events:[]}},undefined,false).summary.profitCents;
  const outcomes:SampleOutcome[]=[];
  const daily=Array.from({length:c.horizon},()=>new Array<number>(count));
  const batch=Math.max(10,Math.ceil(count/100));
  for(let i=0;i<count;i++){
    const r=evaluateScenario(model,i,false);
    const lossCents=Math.max(0,reference-r.summary.profitCents);
    outcomes.push({...r.summary,index:i,lossCents});
    for(const d of r.days)daily[d.day]![i]=d.cashCents;
    if((i+1)%batch===0||i+1===count)progress?.(i+1,count);
  }
  const losses=outcomes.map(r=>r.lossCents),tail=tailRisk(losses);
  const ranked=[...outcomes].sort((a,b)=>a.profitCents-b.profitCents||a.index-b.index);
  return {count,seed:c.seed,outcomes,referenceProfitCents:reference,
    fan:daily.map((v,day)=>{v.sort((a,b)=>a-b);return {day,p5:interp(v,0.05),p50:interp(v,0.5),p95:interp(v,0.95)};}),
    loss:statistics(losses),cash:statistics(outcomes.map(r=>r.endingCashCents)),service:statistics(outcomes.map(r=>r.service)),
    cashDepletionProbability:outcomes.filter(r=>r.firstCashBreach!==null).length/count,
    serviceBreachProbability:outcomes.filter(r=>r.service<c.serviceTarget).length/count,
    survivalProbability:outcomes.filter(r=>r.survived).length/count,
    expectedRevenueLossCents:avg(outcomes.map(r=>r.revenueLossCents)),expectedRecoveryCostCents:avg(outcomes.map(r=>r.recoveryCostCents)),
    var95Cents:tail.varCents,cvar95Cents:tail.cvarCents,
    representatives:{worst:ranked[0]!.index,median:ranked[Math.floor((count-1)/2)]!.index,best:ranked[count-1]!.index}};
}
