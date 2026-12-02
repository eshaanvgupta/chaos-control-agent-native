import { useMemo, useState } from 'react';
import { IconAlertTriangle, IconArrowRight, IconCheck, IconChevronDown, IconDownload, IconScale, IconShieldCheck, IconTopologyStar3 } from '@tabler/icons-react';
import { useActionMutation } from '@agent-native/core/client/hooks';
import { Button } from '@/components/ui/button';
import type { Options, Plan, Snapshot, Strategy } from '../../../lib/model';
import { evaluate, optimize } from '../../../lib/engine';
import { lineRevenue, objectiveLabels, objectiveNames, perturbations, settingsSchema,
  type Perturbation, type SolverEvidence, type SolverSettings } from '../../../lib/optimizer-settings';
import './optimizer.css';

type StoredPlan={id:string;branchId:string|null;baseRevision:number;plan:Plan;approved:boolean;applied:boolean;rejected:boolean;createdAt:string};
type SolveResponse={solver:SolverEvidence;plan:Plan|null;id:string|null};
type Props={id:string;snapshot:Snapshot;branchId?:string|undefined;options:Options;rows:StoredPlan[];
  onReview:(planId:string)=>void;onExecute:(planId:string)=>Promise<void>|void};
type Bench={name:string;kind:'heuristic'|'exact'|'none';units:number;costCents:number;contributionCents:number;
  exposureCents:number;service:number;runtimeMs:number;note:string};

const money=(n:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(n/100);
const dollars=(cents:number)=>Math.round(cents)/100;
/** Only HiGHS proving optimality may be reported as optimal. Everything else keeps its own wording. */
const claim=(s:SolverEvidence)=>s.status==='Optimal'?'Proven optimal for this model'
  :s.status==='Feasible'?'Feasible incumbent, optimality not proven'
  :s.status==='Time limit reached'?'Best incumbent found before the time limit'
  :s.status;
const tone=(s:SolverEvidence)=>s.status==='Optimal'?'ok':s.status==='Feasible'||s.status==='Time limit reached'?'warn':'bad';

function download(name:string,body:string){
  const url=URL.createObjectURL(new Blob([body],{type:'application/json'})),a=document.createElement('a');
  a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}

export function OptimizerPanel({id,snapshot,branchId,options,rows,onReview,onExecute}:Props){
  const [settings,setSettings]=useState<SolverSettings>(()=>settingsSchema.parse({}));
  const [result,setResult]=useState<SolveResponse|null>(null);
  const [trials,setTrials]=useState<{perturbation:Perturbation;solver:SolverEvidence;plan:Plan|null}[]>([]);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState<''|'solve'|'sensitivity'>('');
  const solve=useActionMutation('solve-recovery-plan');
  const patch=(values:Partial<SolverSettings>)=>setSettings(s=>({...s,...values}));

  // Identical snapshot, budget and horizon for every benchmark row.
  const heuristics=useMemo(()=>{
    const idle=evaluate(snapshot,[],0);
    const list:Bench[]=[{name:'No intervention',kind:'none',units:0,costCents:0,contributionCents:0,
      exposureCents:idle.exposureCents,service:idle.service,runtimeMs:0,note:'Existing allocations only. No new sourcing or shipment is scheduled.'}];
    for(const strategy of ['ECONOMY','BALANCED','RESCUE'] as Strategy[]){
      const started=performance.now();
      let plan:Plan;
      try{plan=optimize(snapshot,strategy,options);}catch{continue;}
      const runtimeMs=Math.round((performance.now()-started)*10)/10;
      list.push({name:'Greedy '+strategy,kind:'heuristic',units:plan.metrics.fulfilledUnits,costCents:plan.metrics.costCents,
        contributionCents:lineRevenue(snapshot,plan.allocations)-plan.metrics.costCents,exposureCents:plan.metrics.exposureCents,
        service:plan.metrics.service,runtimeMs,note:'Deterministic greedy allocation. Feasible, with no optimality claim.'});
    }
    return list;
  },[snapshot,options]);

  const benchmarks=useMemo(()=>{
    if(!result?.plan) return heuristics;
    const p=result.plan,s=result.solver;
    return [...heuristics,{name:'MIP · '+s.settings.objective,kind:'exact' as const,units:p.metrics.fulfilledUnits,costCents:p.metrics.costCents,
      contributionCents:lineRevenue(snapshot,p.allocations)-p.metrics.costCents,exposureCents:p.metrics.exposureCents,
      service:p.metrics.service,runtimeMs:s.runtimeMs,note:claim(s)+'. '+s.message}];
  },[heuristics,result,snapshot]);

  const best=useMemo(()=>{
    const exact=benchmarks.find(b=>b.kind==='exact');
    if(!exact) return null;
    const reference=heuristics.filter(b=>b.kind==='heuristic').sort((a,b)=>b.contributionCents-a.contributionCents)[0];
    if(!reference) return null;
    return {exact,reference,
      units:exact.units-reference.units,cost:exact.costCents-reference.costCents,
      contribution:exact.contributionCents-reference.contributionCents,service:exact.service-reference.service};
  },[benchmarks,heuristics]);

  async function run(perturbation:Perturbation='base'){
    setError('');setBusy(perturbation==='base'?'solve':'sensitivity');
    try{
      const response:SolveResponse=await solve.mutateAsync({id,branchId,options,settings,perturbation});
      if(perturbation==='base'){setResult(response);setTrials([]);}
      return response;
    }catch(e){setError(e instanceof Error?e.message:'The solver could not run.');return null;}
    finally{setBusy('');}
  }

  async function sensitivity(){
    setError('');setBusy('sensitivity');setTrials([]);
    const collected:typeof trials=[];
    try{
      for(const perturbation of perturbations){
        const response:SolveResponse=await solve.mutateAsync({id,branchId,options,settings,perturbation});
        collected.push({perturbation,solver:response.solver,plan:response.plan});
        setTrials([...collected]);
      }
    }catch(e){setError(e instanceof Error?e.message:'The sensitivity sweep stopped early.');}
    finally{setBusy('');}
  }

  const solver=result?.solver;
  const optimized=rows.filter(r=>r.plan.strategy==='OPTIMIZED');
  const weighted=settings.objective==='balanced';

  return <section className="opt-wrap">
    <div className="opt-head">
      <div><div className="overline">MATHEMATICAL OPTIMIZATION / HiGHS MIXED-INTEGER SOLVER</div>
        <h2>Solve the recovery, don&apos;t guess it.</h2>
        <p>A time-indexed integer program schedules sourcing, dated route departures and warehouse handling against stock,
          capacity, deadline, service and working-capital constraints. Every solution is re-verified against the physical
          model before it can be approved.</p></div>
      <div className="opt-head-actions">
        <Button className="cc-button primary big" disabled={!!busy} onClick={()=>void run('base')}>
          <IconTopologyStar3 size={18}/>{busy==='solve'?'SOLVING…':'SOLVE RECOVERY MODEL'}<IconArrowRight size={17}/></Button>
        <Button className="cc-button" disabled={!!busy} onClick={()=>void sensitivity()}>
          <IconScale size={16}/>{busy==='sensitivity'?'RUNNING SWEEP…':'RUN SENSITIVITY SWEEP'}</Button>
      </div>
    </div>

    <div className="opt-settings">
      <label>OBJECTIVE
        <select value={settings.objective} onChange={e=>patch({objective:e.target.value as SolverSettings['objective']})}>
          {objectiveNames.map(name=><option key={name} value={name}>{objectiveLabels[name]}</option>)}
        </select></label>
      <label>MINIMUM ON-TIME SERVICE (%)
        <input type="number" min="0" max="100" step="1" value={settings.targetPct}
          onChange={e=>patch({targetPct:Math.min(100,Math.max(0,e.currentTarget.valueAsNumber||0))})}/></label>
      <label>AVAILABLE WORKING CAPITAL (USD)
        <input type="number" min="0" max="1000000" step="0.01" value={dollars(settings.cashCents)}
          onChange={e=>patch({cashCents:Math.max(0,Math.round((e.currentTarget.valueAsNumber||0)*100))})}/></label>
      <label>MANDATORY CASH RESERVE (USD)
        <input type="number" min="0" max="1000000" step="0.01" value={dollars(settings.reserveCents)}
          onChange={e=>patch({reserveCents:Math.max(0,Math.round((e.currentTarget.valueAsNumber||0)*100))})}/></label>
      <label>EXCLUDE SUPPLIER
        <select value={settings.excludeSupplier} onChange={e=>patch({excludeSupplier:e.target.value})}>
          <option value="">No sourcing restriction</option>
          {[...new Map(snapshot.suppliers.map(p=>[p.id,p.name])).entries()].map(([pid,name])=><option key={pid} value={pid}>{name}</option>)}
        </select></label>
      {weighted&&(['service','cost','revenue'] as const).map(key=><label key={key}>{key.toUpperCase()} WEIGHT
        <input type="range" min="0" max="1" step="0.05" value={settings.weights[key]}
          onChange={e=>patch({weights:{...settings.weights,[key]:e.currentTarget.valueAsNumber}})}/>
        <span className="mono">{settings.weights[key].toFixed(2)}</span></label>)}
    </div>
    <p className="opt-hint">Spend is capped by the lower of the Strategy-lab budget ({money(options.budgetCents)}) and
      working capital minus reserve. Horizon {options.horizon} days. {weighted
        ? 'Weighted goal programming normalizes service, revenue and cost before combining them.'
        : 'Single-objective solve: weights apply to the balanced objective only.'}</p>

    {error&&<p className="opt-alert" role="alert"><IconAlertTriangle size={16}/> {error}</p>}

    {solver&&<div className="opt-evidence">
      <header><h3><IconShieldCheck size={17}/> Solver evidence</h3>
        <span className={`status-chip ${tone(solver)==='ok'?'':'coral'}`}>{solver.status.toUpperCase()}</span></header>
      <p className="opt-claim">{claim(solver)}. {solver.message}</p>
      <dl className="opt-grid">
        <div><dt>Objective value</dt><dd>{solver.objectiveValue===null?'—':solver.objectiveValue.toLocaleString('en-US',{maximumFractionDigits:2})}</dd></div>
        <div><dt>Optimality gap</dt><dd>{solver.gap===null?'Not reported':(solver.gap*100).toFixed(4)+'%'}</dd></div>
        <div><dt>Solver runtime</dt><dd>{solver.runtimeMs} ms</dd></div>
        <div><dt>Decision variables</dt><dd>{solver.variables.toLocaleString()}</dd></div>
        <div><dt>Constraints</dt><dd>{solver.constraints.toLocaleString()}</dd></div>
        <div><dt>Max constraint residual</dt><dd>{solver.maxViolation===null?'—':solver.maxViolation.toExponential(2)}</dd></div>
        <div><dt>Independent re-verification</dt><dd className={solver.verified?'lime-text':'opt-bad'}>
          {solver.verified?'Passed':'Not verified'}</dd></div>
        <div><dt>Scheduled allocation lines</dt><dd>{result?.plan?.allocations.length??0}</dd></div>
      </dl>
      {solver.binding.length>0&&<details className="opt-details"><summary>Binding constraints ({solver.binding.length}) <IconChevronDown size={14}/></summary>
        <ul className="opt-binding">{solver.binding.map(b=><li key={b}>{b}</li>)}</ul>
        <p className="opt-fine">A binding row is at its bound in this solution: relaxing it is what would change the objective.</p></details>}
      {result?.plan&&<details className="opt-details"><summary>Model assumptions &amp; unserved demand <IconChevronDown size={14}/></summary>
        {result.plan.reasons.slice(0,6).map(r=><p key={r} className="opt-fine">{r}</p>)}
        {result.plan.assumptions.map(a=><p key={a} className="opt-fine">{a}</p>)}
        <button className="text-action" onClick={()=>download(`solver-evidence-${Date.now()}.json`,
          JSON.stringify({solver,plan:result.plan,options,benchmarks},null,2))}>Download solver evidence <IconDownload size={15}/></button></details>}
    </div>}

    <div className="opt-bench">
      <header><h3>Strategy benchmark</h3><span className="mono">IDENTICAL SNAPSHOT · BUDGET · HORIZON</span></header>
      <div className="opt-table"><table><thead><tr>
        <th>Strategy</th><th>Fulfilled units</th><th>On-time service</th><th>Recovery cost</th>
        <th>Incremental contribution</th><th>Revenue exposure</th><th>Runtime</th></tr></thead>
        <tbody>{benchmarks.map(b=><tr key={b.name} className={b.kind==='exact'?'opt-exact':undefined}>
          <th><span title={b.note}>{b.name}</span><small>{b.kind==='exact'?'Mixed-integer program':b.kind==='heuristic'?'Greedy heuristic':'Baseline'}</small></th>
          <td>{b.units.toLocaleString()}</td><td>{b.service}%</td><td>{money(b.costCents)}</td>
          <td className={b.contributionCents<0?'opt-bad':undefined}>{money(b.contributionCents)}</td>
          <td>{money(b.exposureCents)}</td><td>{b.runtimeMs} ms</td></tr>)}</tbody></table></div>
      {best?<p className="opt-delta">Against the strongest heuristic ({best.reference.name}): {best.units>=0?'+':''}{best.units.toLocaleString()} fulfilled
        units, {best.service-0>=0?'+':''}{(best.service-best.reference.service).toFixed(1)} pp on-time service,
        {' '}{best.cost>=0?'+':''}{money(best.cost)} recovery cost and {best.contribution>=0?'+':''}{money(best.contribution)} incremental
        contribution. {best.contribution<0?'The exact model is behind the heuristic on contribution under this objective — the selected objective is not contribution.':'Differences come from the chosen objective, not from a different dataset.'}</p>
        :<p className="opt-fine">Solve the model to add the mixed-integer row and the measured comparison.</p>}
    </div>

    {trials.length>0&&<div className="opt-bench">
      <header><h3>Sensitivity sweep</h3><span className="mono">CONTROLLED PERTURBATION &amp; RE-SOLVE</span></header>
      <div className="opt-table"><table><thead><tr>
        <th>Perturbation</th><th>Status</th><th>Objective</th><th>On-time service</th><th>Cost</th><th>Runtime</th></tr></thead>
        <tbody>{trials.map(t=><tr key={t.perturbation}>
          <th>{t.perturbation}</th>
          <td className={t.solver.status==='Optimal'?'lime-text':t.solver.status==='Infeasible'?'opt-bad':undefined}>{t.solver.status}</td>
          <td>{t.solver.objectiveValue===null?'—':t.solver.objectiveValue.toLocaleString('en-US',{maximumFractionDigits:2})}</td>
          <td>{t.plan?t.plan.metrics.service+'%':'—'}</td>
          <td>{t.plan?money(t.plan.metrics.costCents):'—'}</td>
          <td>{t.solver.runtimeMs} ms</td></tr>)}</tbody></table></div>
      <p className="opt-fine">This model contains integer decisions, so classical LP shadow prices and reduced costs would be
        misleading. Each row tightens one input by a fixed amount and re-solves the full integer program instead.
        Sensitivity runs are hypothetical: they are never stored as approvable plans.</p>
    </div>}

    {optimized.length>0&&<div className="opt-bench">
      <header><h3>Solved plans awaiting human approval</h3><span className="mono">REVISION-BOUND · APPROVAL SEPARATE FROM EXECUTION</span></header>
      <div className="opt-plans">{optimized.map(row=><article key={row.id} className="opt-plan">
        <div className="opt-plan-top">
          <span className="overline">{row.plan.solver?.settings.objective?.toUpperCase()??'OPTIMIZED'}</span>
          {row.approved&&<span className="status-chip"><IconCheck size={12}/> APPROVED</span>}</div>
        <strong>{row.plan.metrics.service}% <small>on-time service</small></strong>
        <dl><dt>Recovery cost</dt><dd>{money(row.plan.metrics.costCents)}</dd>
          <dt>Fulfilled orders</dt><dd>{row.plan.metrics.fulfilledOrders} / {row.plan.metrics.totalOrders}</dd>
          <dt>Solver status</dt><dd>{row.plan.solver?.status??'—'}</dd>
          <dt>Verified</dt><dd>{row.plan.solver?.verified?'Yes':'No'}</dd></dl>
        <Button className={`cc-button ${row.approved?'primary':''}`}
          onClick={()=>row.approved?void onExecute(row.id):onReview(row.id)}>
          {row.approved?'EXECUTE APPROVED PLAN':'REVIEW & APPROVE'}<IconArrowRight size={16}/></Button>
      </article>)}</div>
      <p className="opt-fine">Execution advances the internal simulation only. No supplier order, payment or shipment leaves
        this application. The server re-solves and compares the stored allocations before any approved plan is applied.</p>
    </div>}
  </section>;
}
