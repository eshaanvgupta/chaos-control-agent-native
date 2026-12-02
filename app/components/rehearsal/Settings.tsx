import { useState } from 'react';
import type { Snapshot } from '../../../lib/model';
import { CRISES, targetsFor, validateConfig, type RehearsalConfig, type CrisisEvent } from '../../../lib/rehearsal';
import { Button } from '@/components/ui/button';

export function Settings({snapshot,config,onApply}:{snapshot:Snapshot;config:RehearsalConfig;onApply:(cfg:RehearsalConfig)=>void}){
  const [draft,setDraft]=useState(config),[error,setError]=useState(''),[uncertainty,setUncertainty]=useState(()=>JSON.stringify(config.uncertainty,null,2));
  const edit=(idx:number,patch:Partial<CrisisEvent>)=>setDraft(previous=>({...previous,events:previous.events.map((ev,i)=>i===idx?{...ev,...patch}:ev)}));
  function apply(e:React.FormEvent){e.preventDefault();try{
    const candidate={...draft,uncertainty:JSON.parse(uncertainty)};
    const parsed=validateConfig(snapshot,candidate);
    onApply(parsed);setError('');
  }catch(ex){setError(ex instanceof Error?ex.message:'Review these scenario assumptions.');}}
  function addEvent(){
    const kind=CRISES[0]!.id,available=targetsFor(snapshot,draft.sku,kind);
    setDraft(c=>({...c,events:[...c.events,{kind,target:available[0]??'*',startDay:0,duration:3,severity:0.75,probability:1,recoveryRate:.25,correlationGroup:''}]}));
  }
  return <details className="rh-settings"><summary>Scenario assumptions &amp; crisis editor</summary>
    <form onSubmit={apply} className="rh-settings-body">
      <div className="rh-form-grid"><label>Planning horizon (days)<input type="number" required min="1" max="60" value={draft.horizon} onChange={e=>setDraft({...draft,horizon:e.currentTarget.valueAsNumber})}/></label>
        <label>Opening cash (USD)<input type="number" required min="0" max="1000000" step=".01" value={draft.openingCashCents/100} onChange={e=>setDraft({...draft,openingCashCents:Math.round(e.currentTarget.valueAsNumber*100)})}/></label>
        <label>Fixed daily spend (USD)<input type="number" required min="0" max="1000000" step=".01" value={draft.fixedDailyCents/100} onChange={e=>setDraft({...draft,fixedDailyCents:Math.round(e.currentTarget.valueAsNumber*100)})}/></label>
        <label>Collection lag (days)<input type="number" required min="0" max="60" value={draft.paymentDays} onChange={e=>setDraft({...draft,paymentDays:e.currentTarget.valueAsNumber})}/></label>
        <label>Cash reserve target (USD)<input type="number" required min="0" max="1000000" step=".01" value={draft.reserveCents/100} onChange={e=>setDraft({...draft,reserveCents:Math.round(e.currentTarget.valueAsNumber*100)})}/></label>
        <label>Service target (%)<input type="number" required min="0" max="100" step=".1" value={Math.round(draft.serviceTarget*1000)/10} onChange={e=>setDraft({...draft,serviceTarget:e.currentTarget.valueAsNumber/100})}/></label>
      </div>
      <h4>Scheduled disruptions</h4><p className="rh-note">Day offsets start at zero. Events sharing a correlation group use a common occurrence draw.</p>
      {draft.events.map((ev,i)=><fieldset key={i} className="rh-event-editor"><legend>Event {i+1}</legend><div className="rh-form-grid">
        <label>Disruption<select value={ev.kind} onChange={e=>{const kind=CRISES.find(c=>c.id===e.target.value)!.id;edit(i,{kind,target:targetsFor(snapshot,draft.sku,kind)[0]??'*'});}}>{CRISES.map(c=><option key={c.id} value={c.id}>{c.category} / {c.name}</option>)}</select></label>
        <label>Affected entity<select value={ev.target} onChange={e=>edit(i,{target:e.target.value})}>{Array.from(new Set(['*',...targetsFor(snapshot,draft.sku,ev.kind)])).map(n=><option key={n} value={n}>{n==='*'?'All applicable entities':n}</option>)}</select></label>
        <label>Start day<input type="number" required min="0" max="59" value={ev.startDay} onChange={e=>edit(i,{startDay:e.currentTarget.valueAsNumber})}/></label>
        <label>Duration (days)<input type="number" required min="1" max="60" value={ev.duration} onChange={e=>edit(i,{duration:e.currentTarget.valueAsNumber})}/></label>
        {([['severity','Severity'],['probability','Occurrence probability'],['recoveryRate','Daily recovery rate']] as const).map(([key,label])=><label key={key}>{label} (%)<input type="number" required min="0" max="100" step=".1" value={Math.round(ev[key]*1000)/10} onChange={e=>edit(i,{[key]:e.currentTarget.valueAsNumber/100})}/></label>)}
        <label>Correlation group<input maxLength={40} value={ev.correlationGroup} onChange={e=>edit(i,{correlationGroup:e.target.value})}/></label>
      </div><button type="button" className="rh-link" onClick={()=>setDraft({...draft,events:draft.events.filter((_,index)=>index!==i)})}>Remove event {i+1}</button></fieldset>)}
      <button type="button" className="rh-link" onClick={addEvent} disabled={draft.events.length>=24}>+ Add disruption</button>
      <details><summary>Uncertainty distributions</summary><label>Distribution parameters (JSON)<textarea rows={9} spellCheck={false} value={uncertainty} onChange={e=>setUncertainty(e.target.value)}/></label>
      <p className="rh-note">Demand, procurement and fuel use multipliers. Delays use days. Cancellation is a fraction. The editor accepts uniform, triangular, bounded normal, bounded lognormal, Bernoulli and categorical distributions.</p></details>
      {error&&<p role="alert" className="rh-error">{error}</p>}
      <Button type="submit" className="cc-button">Apply assumptions</Button>
    </form></details>;
}

