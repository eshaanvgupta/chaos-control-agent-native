import {useMemo,useState} from 'react';
import { Button } from '@/components/ui/button';
import { simulate,type RehearsalConfig,type MonteCarloResult } from '../../../lib/rehearsal';
import type {Snapshot} from '../../../lib/model';
import { exportCsv } from '../../../lib/import';
import {colors, Histogram,LineChart,OutcomePlot} from './Charts';
import {percent,saveFile} from './files';

type Format=(cents:number)=>string;
export function Futures({snapshot,config,result,count,setCount,run,cancel,progress,format,error}:{snapshot:Snapshot;config:RehearsalConfig;result:MonteCarloResult|null;count:number;setCount:(n:number)=>void;run:()=>void;cancel:()=>void;progress:number|null;format:Format;error:string}){
  return <div className="rh-stack"><section className="rh-panel rh-risk-controls"><div><h3>Stochastic futures</h3><p>Evaluate the {config.policy.toLowerCase()} policy under the configured distributions. Survival requires {percent(config.serviceTarget)} service and a cash reserve of {format(config.reserveCents)}.</p></div>
    <div className="rh-actions"><label>Sample count<select value={count} disabled={progress!==null} onChange={e=>setCount(Number(e.target.value))}>{[100,500,1000,5000,10000].map(n=><option key={n} value={n}>{n.toLocaleString()}</option>)}</select></label>
      {progress===null?<Button className="cc-button primary" onClick={run}>Run Monte Carlo</Button>:<Button className="cc-button" onClick={cancel}>Cancel simulation</Button>}
    </div>
    {progress!==null&&<div className="rh-progress" role="status"><progress value={progress} max={count}/><span>{progress.toLocaleString()} / {count.toLocaleString()} scenarios</span></div>}
    {error&&<p className="rh-error" role="alert">{error}</p>}
  </section>
    {result?<RiskResult key={result.seed+'-'+result.count} config={config} snapshot={snapshot} result={result} format={format}/>:progress===null&&!error&&<p className="rh-note">Choose a sample count and run the model to inspect the distribution and replay individual outcomes.</p>}
  </div>;
}

function RiskResult({config,snapshot,result,format}:{config:RehearsalConfig;snapshot:Snapshot;result:MonteCarloResult;format:Format}){
  const [index,setIndex]=useState(result.representatives.worst);
  const sample=useMemo(()=>simulate(snapshot,config,index),[snapshot,config,index]);
  const losses=useMemo(()=>result.outcomes.map(o=>o.revenueLossCents).sort((a,b)=>a-b),[result]);
  const reps=useMemo(()=>Object.entries(result.representatives).map(([key,idx],i)=>({name:key+' · #'+(idx+1),values:simulate(snapshot,config,idx).days.map(d=>d.cashCents),color:[colors.cash,colors.service,colors.debt][i]!})),[snapshot,config,result]);
  const sortedLine=useMemo(()=>{
    const lo=losses[0]??0,hi=losses.at(-1)??0;
    let next=0;
    return Array.from({length:81},(_,i)=>{
      const max=lo+(hi-lo)*i/80;while(next<losses.length&&losses[next]!<=max)next++;
      return next/losses.length;
    });
  },[losses]);
  return <><div className="rh-section-title"><h3>Sampled outcomes</h3><span className="rh-code">{result.count.toLocaleString()} samples · seed {result.seed}</span></div>
    <div className="rh-kpis">
      <Stat name="Conditional survival" value={percent(result.survivalProbability)} detail="Within the chosen thresholds"/>
      <Stat name="Cash depletion" value={percent(result.cashDepletionProbability)} detail="Estimated sample frequency"/>
      <Stat name="Service breach" value={percent(result.serviceBreachProbability)} detail={`Target ${percent(config.serviceTarget)}`}/>
      <Stat name="Tail loss (CVaR 95%)" value={format(result.cvar95Cents)} detail={`VaR 95% · ${format(result.var95Cents)}`}/>
    </div>
    <div className="rh-chart-grid"><LineChart title="Cash balance across futures" lines={[{name:'Median cash',values:result.fan.map(d=>d.p50),color:colors.cash}]} format={format} band={{low:result.fan.map(d=>d.p5),high:result.fan.map(d=>d.p95)}} xLabels={['Day '+result.fan[0]?.day,'Day '+result.fan.at(-1)?.day]}/>
      <Histogram values={losses} format={format}/>
      <OutcomePlot samples={result.outcomes} format={format} selected={index} onPick={setIndex}/>
      <LineChart title="Cumulative probability of revenue loss" lines={[{name:'Outcomes at or below loss',values:sortedLine,color:colors.debt}]} format={percent} xLabels={[format(losses[0]??0),format(losses.at(-1)??0)]} minZero/>
    </div>
    <section className="rh-panel"><header><h3>Scenario replay</h3><span className="rh-code">Sample {index+1} / {result.count}</span></header>
      <div className="rh-inset rh-stack"><div className="rh-actions"><label>Sample number<input type="number" min="1" max={result.count} value={index+1} onChange={e=>{const v=e.currentTarget.valueAsNumber;if(Number.isInteger(v)&&v>=1&&v<=result.count)setIndex(v-1);}}/></label>
        {Object.entries(result.representatives).map(([label,idx])=><button key={label} className="rh-link" onClick={()=>setIndex(idx)}>{label} · #{idx+1}</button>)}</div>
        <LineChart title="Representative cash trajectories" lines={reps} format={format} xLabels={['Day '+sample.days[0]?.day,'Day '+sample.days.at(-1)?.day]}/>
        <p>Sample {index+1} delivered {sample.summary.deliveredUnits} of {sample.summary.demandUnits} units and closed with {format(sample.summary.endingCashCents)}.</p>
        <details><summary>Sample event log ({sample.events.length})</summary><EventLog events={sample.events}/></details>
      </div></section>
    <section className="rh-panel"><header><h3>Risk statistics</h3></header><div className="rh-scroll-table"><table><thead><tr><th>Statistic</th><th>Closing cash</th><th>Revenue loss</th></tr></thead><tbody>
      {([['mean','Mean'],['median','Median'],['sd','Standard deviation'],['min','Minimum'],['p5','5th percentile'],['p25','25th percentile'],['p75','75th percentile'],['p95','95th percentile'],['max','Maximum']] as const).map(([key,label])=><tr key={key}><th>{label}</th><td>{format(result.cash[key])}</td><td>{format(result.loss[key])}</td></tr>)}
    </tbody></table></div><div className="rh-inset"><p className="rh-note">Expected revenue loss {format(result.expectedRevenueLossCents)} · Expected recovery cost {format(result.expectedRecoveryCostCents)}. These probabilities depend on the selected model and inputs.</p>
    <div className="rh-actions"><Button className="cc-button" onClick={()=>saveFile('rehearsal-samples.csv',exportCsv(result.outcomes.map(o=>({...o,seed:result.seed}))),'text/csv')}>Export samples CSV</Button>
    <Button className="cc-button" onClick={()=>saveFile('rehearsal-futures.json',JSON.stringify({config,result},null,2))}>Export futures JSON</Button></div></div></section>
  </>;
}

export function Stat({name,value,detail}:{name:string;value:string;detail:string}){
  return <div className="rh-stat"><span>{name}</span><strong>{value}</strong><small>{detail}</small></div>;
}

type EventRow=ReturnType<typeof simulate>['events'][number];
export function EventLog({events}:{events:EventRow[]}){
  const [limit,setLimit]=useState(12);
  return <>{events.length?<><ol className="rh-log">{events.slice(0,limit).map((e,i)=><li key={i}><small>D{String(e.day).padStart(2,'0')}</small><div><strong>{e.node}</strong><p>{e.cause} → {e.effect}</p></div><span>{e.quantity.toLocaleString()} {e.unit}</span></li>)}</ol>
    {limit<events.length&&<button className="rh-link" onClick={()=>setLimit(n=>n+25)}>Show more events ({events.length-limit})</button>}</>:<p className="rh-note">No events recorded on this day.</p>}</>;
}

