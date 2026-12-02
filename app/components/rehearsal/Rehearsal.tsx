import { Component,useCallback,useEffect,useMemo,useRef,useState,type ReactNode } from 'react';
import { IconActivity,IconArrowLeft,IconArrowRight,IconChartArcs,IconDownload,IconPlayerPause,IconPlayerPlay,IconRefresh,IconTarget } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import type {Snapshot} from '../../../lib/model';
import {CRISES,DIFFICULTIES,MISSIONS,POLICIES,SAMPLE_COUNTS,makeConfig,validateConfig,simulate,type RehearsalConfig,type MonteCarloResult} from '../../../lib/rehearsal';
import { Corridor } from './Corridor';
import { EventLog,Futures,Stat } from './Futures';
import { Finance } from './Finance';
import { Settings } from './Settings';
import { LineChart,colors } from './Charts';
import { percent,saveFile,messageOf } from './files';
import './rehearsal.css';

const tabs=[['cascade','Cascade replay'],['futures','Stochastic futures'],['finance','Financial war room'],['council','Intelligence council'],['debrief','Mission debrief']] as const;
export type RehearsalTab=typeof tabs[number][0];
type Props={snapshot:Snapshot;workspaceId:string;revision:number;initialMission?:string|undefined;initialTab?:RehearsalTab|undefined;guided?:boolean|undefined};
type Trajectory=ReturnType<typeof simulate>;
type Compare={policy:RehearsalConfig['policy'];run:Trajectory};
type Fmt=(value:number)=>string;
type Preferences={config:RehearsalConfig;cursor:number;tab:RehearsalTab;count:number;currency:string;exchange:number};
type WorkerMessage={type:'progress';completed:number;total:number}|{type:'result';result:MonteCarloResult}|{type:'error';message:string};
function restored(snapshot:Snapshot,input:unknown):Preferences{
  if(!input||typeof input!=='object')throw new Error('Missing rehearsal settings.');
  const r=input as Partial<Preferences>;
  const config=validateConfig(snapshot,r.config);
  const currency=typeof r.currency==='string'&&/^[A-Z]{3}$/.test(r.currency)?r.currency:'USD';
  return {config,cursor:Number.isInteger(r.cursor)?Math.max(0,Math.min(config.horizon-1,r.cursor!)):0,
    tab:tabs.some(t=>t[0]===r.tab)?r.tab!:'cascade',count:SAMPLE_COUNTS.some(n=>n===r.count)?r.count!:100,
    currency,exchange:r.exchange&&Number.isFinite(r.exchange)&&r.exchange>0&&r.exchange<=1000000?r.exchange:1};
}
class SimulationBoundary extends Component<{children:ReactNode},{problem:string}>{
  override state={problem:''};
  static getDerivedStateFromError(error:Error){return {problem:error.message};}
  override render(){return this.state.problem?<section className="rh-panel rh-inset" role="alert"><h3>Rehearsal unavailable for this workspace</h3><p>{this.state.problem}</p><p>Open the Data Hangar to inspect the operational data or select another workspace.</p></section>:this.props.children;}
}
export default function Rehearsal(props:Props){
  const key=props.workspaceId+'-'+props.revision+'-'+(props.initialMission??'')+'-'+(props.initialTab??'')+'-'+Boolean(props.guided);
  return <SimulationBoundary key={key}><Console {...props}/></SimulationBoundary>;
}

function Console({snapshot,workspaceId,revision,initialMission,initialTab,guided}:Props){
  const storageKey='cc-rehearsal-v1/'+workspaceId+'/'+revision;
  const defaultMission=MISSIONS.find(m=>m.id===initialMission)?.id??'blackout';
  const [prefs,setPrefs]=useState<Preferences>(()=>({config:makeConfig(snapshot,defaultMission),cursor:0,tab:initialTab??'cascade',count:100,currency:'USD',exchange:1}));
  const [hydrated,setHydrated]=useState(false),[playing,setPlaying]=useState(false),[notice,setNotice]=useState(''),[error,setError]=useState('');
  const [result,setResult]=useState<MonteCarloResult|null>(null),[progress,setProgress]=useState<number|null>(null);
  const worker=useRef<Worker|null>(null),autoRan=useRef(false);
  const config=prefs.config,tab=prefs.tab;
  const patch=useCallback((values:Partial<Preferences>)=>setPrefs(p=>({...p,...values})),[]);
  const compare=useMemo<Compare[]>(()=>POLICIES.map(policy=>({policy,run:simulate(snapshot,{...config,policy})})),[snapshot,config]);
  const active=compare.find(p=>p.policy===config.policy)!;
  const run=active.run,cursor=Math.min(prefs.cursor,run.days.length-1),day=run.days[cursor]!;
  const mission=MISSIONS.find(m=>m.id===config.missionId)!;
  const format=useMemo(()=>{const formatter=new Intl.NumberFormat(prefs.currency==='INR'?'en-IN':'en-US',{style:'currency',currency:prefs.currency,maximumFractionDigits:2});return (value:number)=>formatter.format(value/100*prefs.exchange);},[prefs.currency,prefs.exchange]);
  const abort=useCallback(()=>{worker.current?.terminate();worker.current=null;setProgress(null);},[]);
  function changeConfig(next:RehearsalConfig){abort();setError('');setResult(null);setPlaying(false);setNotice('Scenario recalculated.');patch({config:next,cursor:0});}
  function preset(missionId:string,difficulty:RehearsalConfig['difficulty'],sku:string){
    try{changeConfig(makeConfig(snapshot,missionId,difficulty,sku));}catch(ex){setError(messageOf(ex));}
  }
  useEffect(()=>{
    try{const text=localStorage.getItem(storageKey);if(text){const value=restored(snapshot,JSON.parse(text));
      if((!initialMission||value.config.missionId===defaultMission)&&!guided)setPrefs({...value,tab:initialTab??value.tab});}}
    catch{setNotice('Saved settings could not be restored. The mission uses its default assumptions.');}
    setHydrated(true);
    return ()=>{worker.current?.terminate();worker.current=null;};
  // Revision-bound component keys isolate workspaces, branches and restored configuration.
  },[storageKey]);
  useEffect(()=>{if(hydrated)try{localStorage.setItem(storageKey,JSON.stringify(prefs));}catch{setNotice('Browser settings could not be saved. Export the rehearsal to keep a copy.');}},[storageKey,prefs,hydrated]);
  useEffect(()=>{
    if(!playing)return;
    if(cursor>=run.days.length-1){setPlaying(false);return;}
    const id=window.setTimeout(()=>patch({cursor:cursor+1}),850);return ()=>clearTimeout(id);
  },[playing,cursor,run.days.length,patch]);
  const start=useCallback((count:number,demo=false)=>{
    abort();setPlaying(false);setProgress(0);setError('');setResult(null);setNotice(demo?'Guided run compares three recovery policies and samples their selected policy.':'Sampling in progress.');
    patch({tab:'futures',count,cursor:run.days.length-1});
    let next:Worker;
    try{
      next=new Worker(new URL('../../../lib/rehearsal/worker.ts',import.meta.url),{type:'module'});
      worker.current=next;
      next.onmessage=(ev:MessageEvent<WorkerMessage>)=>{
        if(worker.current!==next)return;const data=ev.data;
        if(data.type==='progress'){setProgress(data.completed);return;}
        abort();
        if(data.type==='error'){setError(data.message);setNotice('');return;}
        setResult(data.result);setNotice(demo?'Guided run finished. Inspect a sampled scenario, then open Mission debrief to compare policies.':'Sampling finished.');
      };
      next.onerror=()=>{if(worker.current===next){abort();setError('The simulation worker stopped. Retry with a smaller sample count.');setNotice('');}};
      next.postMessage({snapshot,config,count});
    }catch(ex){abort();setError(messageOf(ex));}
  },[abort,patch,snapshot,config,run.days.length]);
  useEffect(()=>{if(guided&&hydrated&&!autoRan.current){autoRan.current=true;start(100,true);}},[guided,hydrated,start]);

  async function importSettings(file?:File){
    if(!file)return;
    try{if(file.size>256000)throw new Error('Configuration files must be under 256 KB.');
      const record=JSON.parse(await file.text());
      if(record?.format!=='chaos-control/rehearsal-v1')throw new Error('Select a rehearsal settings export.');
      const next=restored(snapshot,record.settings);
      abort();setResult(null);setPlaying(false);setError('');setPrefs(next);setNotice('Rehearsal settings restored.');
    }catch(ex){setError(messageOf(ex));}
  }
  const scheduled=config.events.map(e=>CRISES.find(c=>c.id===e.kind)?.name).filter(Boolean);
  return <div className="rh-shell">
    <section className="rh-brief"><div className="rh-brief-main"><span className="rh-kicker"><i/> {snapshot.name} / {config.sku}</span><h2>{mission.name}</h2><p>{mission.briefing}</p>
      <div className="rh-objective"><IconTarget size={17}/><span>{mission.objective}</span></div></div>
      <div className="rh-brief-actions"><Button className="cc-button primary" onClick={()=>start(100,true)} disabled={progress!==null}><IconPlayerPlay size={16}/> Run guided demo</Button><span>3 policies · 100 seeded futures</span></div>
    </section>
    <div className="rh-control-bar">
      <label>Mission<select value={config.missionId} onChange={e=>preset(e.target.value,config.difficulty,config.sku)}>{MISSIONS.map(m=><option key={m.id} value={m.id}>{m.name}</option>)}</select></label>
      <label>Difficulty<select value={config.difficulty} onChange={e=>preset(config.missionId,e.target.value as RehearsalConfig['difficulty'],config.sku)}>{DIFFICULTIES.map(d=><option key={d}>{d}</option>)}</select></label>
      <label>Product corridor<select value={config.sku} onChange={e=>preset(config.missionId,config.difficulty,e.target.value)}>{snapshot.products.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label>Recovery policy<select value={config.policy} onChange={e=>changeConfig({...config,policy:e.target.value as RehearsalConfig['policy']})}>{POLICIES.map(p=><option key={p}>{p}</option>)}</select></label>
      <label>Random seed<input type="number" min="0" max="4294967295" value={config.seed} onChange={e=>{const n=e.currentTarget.valueAsNumber;if(Number.isInteger(n)&&n>=0&&n<=0xffffffff)changeConfig({...config,seed:n});}}/></label>
    </div>
    <Settings key={JSON.stringify(config)} snapshot={snapshot} config={config} onApply={changeConfig}/>
    <nav className="rh-tabs" aria-label="Rehearsal sections">{tabs.map(([id,label])=><button key={id} aria-current={tab===id?'page':undefined} onClick={()=>{patch({tab:id});setPlaying(false);}}>{label}</button>)}</nav>
    {notice&&<p role="status" className="rh-status">{notice}</p>}{error&&tab!=='futures'&&<p role="alert" className="rh-error">{error}</p>}
    {tab==='cascade'&&<div className="rh-stack">
      <div className="rh-transport"><div><span className="rh-code">Replay day</span><strong>{String(day.day).padStart(2,'0')} <small>/ {String(run.days.at(-1)!.day).padStart(2,'0')}</small></strong></div>
        <div className="rh-slider"><label htmlFor="rh-playhead">Simulation timeline</label><input id="rh-playhead" type="range" min={0} max={run.days.length-1} value={cursor} onChange={e=>{setPlaying(false);patch({cursor:Number(e.target.value)});}}/></div>
        <div className="rh-playback">
          <button aria-label="Rewind simulation" onClick={()=>{setPlaying(false);patch({cursor:0});}}><IconRefresh size={16}/></button>
          <button aria-label="Previous simulation day" disabled={cursor===0} onClick={()=>{setPlaying(false);patch({cursor:cursor-1});}}><IconArrowLeft size={16}/></button>
          <button aria-label={playing?'Pause simulation':'Play simulation'} aria-pressed={playing} onClick={()=>{if(!playing&&cursor===run.days.length-1)patch({cursor:0});setPlaying(!playing);}}>{playing?<IconPlayerPause size={17}/>:<IconPlayerPlay size={17}/>}</button>
          <button aria-label="Next simulation day" disabled={cursor===run.days.length-1} onClick={()=>{setPlaying(false);patch({cursor:cursor+1});}}><IconArrowRight size={16}/></button>
        </div></div>
      <div className="rh-kpis"><Stat name="Available cash" value={format(day.cashCents)} detail={'Receivables '+format(day.receivableCents)}/>
        <Stat name="Inventory on hand" value={day.inventoryUnits.toLocaleString()} detail={day.inTransitUnits+' units in transit'}/>
        <Stat name="On-time service" value={percent(day.service)} detail={'Mission floor '+percent(config.serviceTarget)}/>
        <Stat name="Recognized revenue" value={format(day.revenueCents)} detail={'Collections today '+format(day.collectionCents)}/></div>
      <div className="rh-main-grid"><Corridor snapshot={snapshot} sku={config.sku} events={run.events} day={day.day}/>
        <section className="rh-panel"><header><h3><IconActivity size={16}/> Cascade inspector</h3><span className="rh-code">Day {day.day}</span></header><div className="rh-inset"><EventLog key={day.day} events={run.events.filter(e=>e.day===day.day)}/></div></section></div>
      <LineChart title="Cash through the rehearsal" lines={[{name:'Available cash',color:colors.cash,values:run.days.map(d=>d.cashCents)}]} format={format} cursor={cursor} xLabels={['Day '+run.days[0]!.day,'Day '+run.days.at(-1)!.day]}/>
      <div className="rh-actions"><Button className="cc-button" onClick={()=>patch({tab:'debrief',cursor:run.days.length-1})}>View mission debrief <IconArrowRight size={15}/></Button></div>
    </div>}
    {tab==='futures'&&<Futures snapshot={snapshot} config={config} result={result} count={prefs.count} setCount={count=>patch({count})} run={()=>start(prefs.count)} cancel={()=>{abort();setNotice('Simulation cancelled.');}} progress={progress} format={format} error={error}/>}
    {tab==='finance'&&<Finance run={run} config={config} format={format}/>}
    {tab==='council'&&<Council active={active} comparison={compare} result={result} config={config} format={format} revision={revision}/>}
    {tab==='debrief'&&<div className="rh-stack"><div className="rh-section-title"><h3>{run.summary.survived?'Mission targets achieved':'Mission targets missed'}</h3><span className="rh-code">Score {run.summary.score} / 100</span></div>
      <p>{mission.objective} The {config.policy.toLowerCase()} policy served {percent(run.summary.service)} on time and reached a minimum cash balance of {format(run.summary.minimumCashCents)}.</p>
      <div className="rh-kpis"><Stat name="Demand delivered" value={run.summary.deliveredUnits+' / '+run.summary.demandUnits} detail="Units across the horizon"/>
      <Stat name="Ending cash" value={format(run.summary.endingCashCents)} detail={'Opening '+format(config.openingCashCents)}/>
      <Stat name="Recovery cost" value={format(run.summary.recoveryCostCents)} detail={'Lost sales '+format(run.summary.revenueLossCents)}/>
      <Stat name="Mission score" value={String(run.summary.score)} detail="70% service · 30% reserve coverage"/></div>
      <Comparison rows={compare} format={format}/><section className="rh-panel rh-inset"><h3>Mission record</h3><dl className="rh-dl"><div><dt>Dataset</dt><dd>{snapshot.name} · {config.sku}</dd></div><div><dt>Source revision</dt><dd>{revision}</dd></div><div><dt>Difficulty / policy</dt><dd>{config.difficulty} / {config.policy}</dd></div><div><dt>Scheduled crises</dt><dd>{scheduled.join(', ')||'None'}</dd></div><div><dt>Service target</dt><dd>{percent(config.serviceTarget)}</dd></div><div><dt>Liquidity floor</dt><dd>{format(config.reserveCents)}</dd></div></dl>
      <Button className="cc-button" onClick={()=>saveFile('mission-debrief.json',JSON.stringify({workspaceId,revision,config,comparison:compare.map(r=>({policy:r.policy,summary:r.run.summary})),trajectory:run,stochastic:result?{count:result.count,seed:result.seed,survivalProbability:result.survivalProbability}:null},null,2))}><IconDownload size={16}/> Export mission debrief</Button></section></div>}
    <details className="rh-settings"><summary>Display &amp; saved rehearsal</summary><div className="rh-settings-body">
    <Currency key={prefs.currency+prefs.exchange} currency={prefs.currency} rate={prefs.exchange} onChange={(currency,exchange)=>patch({currency,exchange})}/>
    <p className="rh-note">Settings and replay position are saved on this device for workspace revision {revision}. A settings file can be loaded into a workspace containing the same product and entities.</p>
    <div className="rh-actions"><Button className="cc-button" onClick={()=>saveFile('rehearsal-settings.json',JSON.stringify({format:'chaos-control/rehearsal-v1',settings:prefs},null,2))}>Export settings</Button><label>Import settings<input type="file" accept=".json,application/json" onChange={e=>{const file=e.target.files?.[0];e.target.value='';void importSettings(file);}}/></label></div></div></details>
  </div>;
}

function Currency({currency,rate,onChange}:{currency:string;rate:number;onChange:(currency:string,rate:number)=>void}){
  const [code,setCode]=useState(currency),[exchange,setExchange]=useState(rate),[error,setError]=useState('');
  return <form className="rh-actions" onSubmit={e=>{e.preventDefault();try{new Intl.NumberFormat('en',{style:'currency',currency:code});onChange(code,code==='USD'?1:exchange);setError('');}catch{setError('Enter a three-letter currency code.');}}}>
    <label>Display currency<input value={code} pattern="[A-Z]{3}" maxLength={3} required onChange={e=>setCode(e.target.value.toUpperCase())}/></label>
    {code!=='USD'&&<label>Your {code||'currency units'} per USD<input type="number" min=".000001" max="1000000" step="any" required value={exchange} onChange={e=>setExchange(e.currentTarget.valueAsNumber)}/></label>}
    <Button type="submit" className="cc-button">Apply display currency</Button>{error&&<p role="alert">{error}</p>}</form>;
}

function Comparison({rows,format}:{rows:Compare[];format:Fmt}){
  return <section className="rh-panel"><header><h3><IconChartArcs size={17}/> Policy comparison</h3><span className="rh-code">Identical crisis schedule</span></header><div className="rh-scroll-table"><table><thead><tr>{['Policy','Delivered','On time','Recovery cost','Profit','Closing cash','Score'].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>{rows.map(({policy,run:{summary:s}})=><tr key={policy}><th>{policy}</th><td>{s.deliveredUnits}</td><td>{percent(s.service)}</td><td>{format(s.recoveryCostCents)}</td><td>{format(s.profitCents)}</td><td>{format(s.endingCashCents)}</td><td>{s.score}</td></tr>)}</tbody></table></div></section>;
}

function Council({active,comparison,result,config,format,revision}:{active:Compare;comparison:Compare[];result:MonteCarloResult|null;config:RehearsalConfig;format:Fmt;revision:number}){
  const s=active.run.summary;
  const best=[...comparison].sort((a,b)=>b.run.summary.score-a.run.summary.score||b.run.summary.profitCents-a.run.summary.profitCents)[0]!;
  const low=active.run.days.reduce((a,b)=>a.cashCents<b.cashCents?a:b);
  const firstShort=active.run.events.find(e=>/short|unfulfilled|backlog|delay/i.test(e.effect));
  const discrepancy=active.run.days.reduce((n,d,i)=>{
    const opening=active.run.days[i-1]?.cashCents??config.openingCashCents;
    const predicted=opening+d.collectionCents+d.financingCents-d.procurementCents-d.transportCents-d.fixedCents-d.handlingCents-d.penaltyCents-d.interestCents-d.emergencyCents;
    return Math.max(n,Math.abs(predicted-d.cashCents));
  },0);
  const rows=[
    ['SENTINEL','Operational risk',firstShort?`Day ${firstShort.day} · ${firstShort.node}: ${firstShort.cause} → ${firstShort.effect}.`:`Delivered ${s.deliveredUnits} of ${s.demandUnits} units over the modeled horizon.`,'Inspect the daily event trail for the constrained entity.'],
    ['TACTICIAN','Recovery planning',comparison.map(p=>`${p.policy} ${percent(p.run.summary.service)} on time`).join(' · ')+'.','Use Strategy Lab for a revision-bound shipment plan.'],
    ['ORACLE','Stochastic forecasting',result?`${result.count.toLocaleString()} draws at seed ${result.seed} give ${percent(result.survivalProbability)} survival under these assumptions.`:'No stochastic sample has been evaluated for this configuration.',result?`Inspect sample #${result.representatives.worst+1} in Stochastic futures.`:'Run Monte Carlo to quantify the distribution.'],
    ['TREASURER','Financial intelligence',`Day ${low.day} closed at ${format(low.cashCents)}. The configured cash reserve is ${format(config.reserveCents)}.`,s.minimumCashCents<config.reserveCents?`Cover the ${format(config.reserveCents-s.minimumCashCents)} reserve shortfall or compare a lower-spend policy.`:'Compare cash timing and receivables before committing procurement.'],
    ['WARDEN','Independent cash check',`Maximum daily cash reconciliation difference is ${format(discrepancy)} across ${active.run.days.length} days. Source revision ${revision}.`,discrepancy?'Review the ledger discrepancy.':'Execution requires a separate human approval in Strategy Lab.'],
    ['COMMANDER','Decision synthesis',`${best.policy} has the highest mission score, ${best.run.summary.score}/100, with ${format(best.run.summary.profitCents)} operating profit.`,'Review the policy table for costs and service before selecting an intervention.'],
  ];
  return <div className="rh-stack"><p className="rh-note">Deterministic specialist findings for {config.sku}. The scenario engine applies the configured assumptions to the current workspace snapshot.</p><div className="rh-council">{rows.map(([name,role,evidence,recommendation])=><article className="rh-panel rh-inset" key={name}><span className="rh-code">{role}</span><h3>{name}</h3><p>{evidence}</p><p className="rh-next">{recommendation}</p></article>)}</div><Comparison rows={comparison} format={format}/></div>;
}

