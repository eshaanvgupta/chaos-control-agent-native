import { useMemo, useState } from 'react';
import type { Snapshot } from '../../../lib/model';

type RecordedEvent={node:string;cause:string;effect:string;quantity:number;unit:string;day:number};
type Node={id:string;name:string;type:'Supplier'|'Warehouse'|'Demand zone';units:number;capacity:number|null};
type Lane=Snapshot['lanes'][number];
function network(snapshot:Snapshot, sku:string){
  const nodes=new Map<string,Node>();
  for(const s of snapshot.suppliers.filter(s=>s.sku===sku)) nodes.set(s.id,{id:s.id,name:s.name,type:'Supplier',units:s.quantity,capacity:null});
  for(const w of snapshot.warehouses) nodes.set(w.id,{id:w.id,name:w.name,type:'Warehouse',units:snapshot.inventory.find(i=>i.sku===sku&&i.warehouseId===w.id)?.quantity??0,capacity:w.active?w.dailyCapacity:0});
  for(const o of snapshot.orders.filter(o=>o.sku===sku)){
    const node=nodes.get(o.zone)??{id:o.zone,name:o.zone,type:'Demand zone',units:0,capacity:null};
    node.units+=o.quantity-o.fulfilled;
    nodes.set(o.zone,node);
  }
  const lanes=snapshot.lanes.filter(l=>nodes.has(l.from)&&nodes.has(l.to));
  return {nodes:[...nodes.values()],lanes};
}
function topology(nodes:Node[],lanes:Lane[]){
  const incoming=new Map(nodes.map(n=>[n.id,new Set<string>()])),outgoing=new Map(nodes.map(n=>[n.id,new Set<string>()]));
  for(const l of lanes.filter(l=>!l.blocked&&l.capacity>0)){incoming.get(l.to)!.add(l.from);outgoing.get(l.from)!.add(l.to);}
  const between=new Map(nodes.map(n=>[n.id,0]));
  // Exact directed, unweighted Brandes. Large imports retain degree and concentration diagnostics.
  if(nodes.length<=100){
    for(const source of nodes){
      const queue=[source.id],distance=new Map([[source.id,0]]),paths=new Map([[source.id,1]]),before=new Map<string,string[]>();
      for(let i=0;i<queue.length;i++){
        const v=queue[i]!;
        for(const w of outgoing.get(v)!){
          if(!distance.has(w)){distance.set(w,distance.get(v)!+1);queue.push(w);}
          if(distance.get(w)===distance.get(v)!+1){paths.set(w,(paths.get(w)??0)+paths.get(v)!);const prev=before.get(w)??[];prev.push(v);before.set(w,prev);}
        }
      }
      const dependency=new Map<string,number>();
      for(const w of queue.reverse()){
        for(const v of before.get(w)??[])dependency.set(v,(dependency.get(v)??0)+(paths.get(v)!/paths.get(w)!)*(1+(dependency.get(w)??0)));
        if(w!==source.id)between.set(w,between.get(w)!+(dependency.get(w)??0));
      }
    }
  }
  return {incoming,outgoing,between};
}
const symbols = {'Supplier':'S','Warehouse':'W','Demand zone':'D'};
export function Corridor({snapshot,sku,events,day}:{snapshot:Snapshot;sku:string;events:RecordedEvent[];day:number}){
  const net=useMemo(()=>network(snapshot,sku),[snapshot,sku]);
  const graph=useMemo(()=>topology(net.nodes,net.lanes),[net]);
  const [selection,setSelection]=useState(''),[search,setSearch]=useState('');
  const filtered=net.nodes.filter(n=>(n.name+' '+n.id).toLowerCase().includes(search.toLowerCase()));
  const node=filtered.find(n=>n.id===selection)??filtered[0];
  const related=net.lanes.filter(l=>node&&(l.from===node.id||l.to===node.id));
  const nodeEvents=events.filter(e=>e.day===day&&node&&(e.node===node.id||related.some(l=>l.id===e.node)));
  const positions=new Map<string,{x:number;y:number}>();
  const ordered=Object.keys(symbols) as Node['type'][];
  ordered.forEach((kind,column)=>{
    const group=net.nodes.filter(n=>n.type===kind);
    const subset=group.slice(0,5);
    if(node?.type===kind&&!subset.some(n=>n.id===node.id))subset[subset.length-1]=node;
    subset.forEach((n,i)=>positions.set(n.id,{x:80+column*222,y:67+(subset.length>1?i/(subset.length-1):0.5)*142}));
  });
  const affected=new Set(events.filter(e=>e.day===day).map(e=>e.node));
  const incomingLanes=related.filter(l=>l.to===node?.id&&!l.blocked);
  const supplierCap=new Map<string,number>();
  for(const lane of incomingLanes)supplierCap.set(lane.from,(supplierCap.get(lane.from)??0)+lane.capacity);
  const total=[...supplierCap.values()].reduce((n,v)=>n+v,0);
  const concentration=total?[...supplierCap.values()].reduce((n,v)=>n+(v/total)**2,0):null;
  return <section className="rh-panel"><header><h3>Dependency graph</h3><span className="rh-code">{net.nodes.length} nodes · {net.lanes.length} lanes</span></header>
    <svg className="rh-network" viewBox="0 0 606 248" role="group" aria-label="Select a node in the product corridor">
      <defs><pattern id="rh-grid" width="18" height="18" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".9" fill="#52644c"/></pattern></defs>
      <rect width="606" height="248" fill="url(#rh-grid)" opacity=".38"/>
      {ordered.map((kind,c)=><text key={kind} x={80+c*222} y="26" textAnchor="middle" className="rh-graph-label">{kind.toUpperCase()}</text>)}
      {net.lanes.map(l=>{
        const a=positions.get(l.from),b=positions.get(l.to);if(!a||!b)return null;
        const active=l.from===node?.id||l.to===node?.id;
        return <path key={l.id} d={`M${a.x},${a.y} C${a.x+84},${a.y} ${b.x-84},${b.y} ${b.x},${b.y}`} stroke={affected.has(l.id)||l.blocked?'#ff9365':active?'#a2bc78':'#3b5550'} strokeDasharray={l.blocked?'3 4':undefined} fill="none" opacity={active?.95:.54}><title>{l.id} · {l.from} → {l.to} · {l.capacity} units/day</title></path>;
      })}
      {net.nodes.map(n=>{
        const p=positions.get(n.id);if(!p)return null;
        const selected=n.id===node?.id,active=affected.has(n.id);
        return <g key={n.id} transform={`translate(${p.x} ${p.y})`} tabIndex={0} role="button" aria-label={`Inspect ${n.name}`} aria-pressed={selected} onClick={()=>{setSearch('');setSelection(n.id);}} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setSearch('');setSelection(n.id);}}}>
          <rect x="-56" y="-13" width="112" height="26" rx="3" fill={selected?'#38432b':'#152421'} stroke={active?'#ff9365':selected?'#caff59':'#4e6760'}/>
          <text textAnchor="middle" y="4" fill={active?'#ffb08d':'#e7f2dd'}>{symbols[n.type]} · {n.id.slice(0,12)}</text><title>{n.name}</title>
        </g>;
      })}
    </svg>
    <div className="rh-legend rh-inset"><span><i style={{background:'#a2bc78'}}/>Connected lane</span><span><i style={{background:'#ff9365'}}/>Event or blocked lane</span>{net.nodes.length>positions.size&&<span>Search all nodes below</span>}</div>
    <div className="rh-inspect">
      <div className="rh-form-grid"><label>Find entity<input type="search" placeholder="Name or identifier" value={search} onChange={e=>setSearch(e.target.value)}/></label>
      <label>Inspect entity<select value={node?.id??''} onChange={e=>setSelection(e.target.value)}>{filtered.map(n=><option key={n.id} value={n.id}>{n.name}</option>)}{!filtered.length&&<option value="">No matches</option>}</select></label></div>
      {node&&<><strong>{node.name}</strong><dl className="rh-dl">
        <div><dt>{node.type==='Supplier'?'Available supply at opening':node.type==='Warehouse'?'Opening stock':'Open order units'}</dt><dd>{node.units.toLocaleString()} units</dd></div>
        {node.capacity!==null&&<div><dt>Opening throughput</dt><dd>{node.capacity} units/day</dd></div>}
        <div><dt>Incoming / outgoing neighbors</dt><dd>{graph.incoming.get(node.id)?.size} / {graph.outgoing.get(node.id)?.size}</dd></div>
        {net.nodes.length<=100&&<div><dt title="Share of directed shortest paths passing through this node, excluding endpoints">Betweenness centrality</dt><dd>{(graph.between.get(node.id)!/Math.max(1,(net.nodes.length-1)*(net.nodes.length-2))).toFixed(3)}</dd></div>}
        {concentration!==null&&<div><dt title="Sum of squared capacity shares of incoming partners. A value of 1 means a single partner supplies all inbound capacity.">Inbound concentration</dt><dd>{concentration.toFixed(3)}</dd></div>}
      </dl>{nodeEvents.length>0&&<p className="rh-note">{nodeEvents[0]!.cause} → {nodeEvents[0]!.effect} · {nodeEvents[0]!.quantity} {nodeEvents[0]!.unit}</p>}</>}
    </div></section>;
}

