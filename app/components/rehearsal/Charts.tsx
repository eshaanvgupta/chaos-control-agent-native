import { useId } from 'react';

type Line = { name: string; values: number[]; color: string };
type Format = (value: number) => string;

const plot = { left: 72, right: 578, top: 14, bottom: 161 };
const ticks = [0, 0.25, 0.5, 0.75, 1] as const;
const position = (v: number, low: number, high: number, start: number, end: number) =>
  start + (v - low) / (high - low || 1) * (end - start);

export const colors = { cash: '#caff59', debt: '#ff9365', service:'#63e4da', grid:'#2b3d3b', muted:'#a8bbb1' };

export function LineChart({ title, lines, format, band, cursor, xLabels, minZero = false }: {
  title:string; lines:Line[]; format:Format; band?:{low:number[];high:number[]}; cursor?:number;
  xLabels?:[string,string]; minZero?:boolean;
}) {
  const id=useId();
  const all=lines.flatMap(line=>line.values).concat(band?.low??[],band?.high??[]);
  if(!all.length) return <p>No observations in this period.</p>;
  const low=Math.min(...all, ...(minZero?[0]:[])), high=Math.max(...all,low+1);
  const n=lines[0]?.values.length??1;
  const x=(i:number)=>position(i,0,Math.max(1,n-1),plot.left,plot.right);
  const y=(v:number)=>position(v,low,high,plot.bottom,plot.top);
  const points=(values:number[])=>values.map((v,i)=>`${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return <figure className="rh-chart">
    <figcaption>{title}</figcaption>
    <svg viewBox="0 0 600 192" role="img" aria-labelledby={id}>
      <title id={id}>{title}. {lines.map(l=>`${l.name}, first ${format(l.values[0]??0)}, last ${format(l.values.at(-1)??0)}`).join('. ')}</title>
      {ticks.map(t=>{const value=low+t*(high-low);return <g key={t}>
        <line x1={plot.left} x2={plot.right} y1={y(value)} y2={y(value)} stroke={colors.grid} strokeDasharray="3 5"/>
        <text x={plot.left-8} y={y(value)+4} textAnchor="end">{format(value)}</text>
      </g>;})}
      {band&&<polygon fill={colors.cash} fillOpacity=".17"
        points={points(band.high)+' '+band.low.map((v,i)=>`${x(i).toFixed(1)},${y(v).toFixed(1)}`).reverse().join(' ')}/>}
      {lines.map(l=><g key={l.name}>
        <polyline points={points(l.values)} stroke={l.color} fill="none" strokeWidth="2.5" strokeLinejoin="round"/>
        <circle cx={x(n-1)} cy={y(l.values.at(-1)??0)} fill={l.color} r="3"/>
      </g>)}
      {cursor!==undefined&&<line x1={x(cursor)} x2={x(cursor)} y1={plot.top} y2={plot.bottom} stroke={colors.service} strokeDasharray="3 3"/>}
      <text x={plot.left} y={184}>{xLabels?.[0]??'Day 1'}</text><text x={plot.right} textAnchor="end" y={184}>{xLabels?.[1]??`Day ${n}`}</text>
    </svg>
    <div className="rh-legend">{lines.map(l=><span key={l.name}><i style={{background:l.color}}/>{l.name}</span>)}{band&&<span><i style={{background:'#73933b'}}/>5th–95th percentile</span>}</div>
  </figure>;
}

export function Histogram({ values, format }: { values:number[]; format:Format }) {
  const low=Math.min(...values),high=Math.max(...values);
  const count=low===high?1:12;
  const bins=Array<number>(count).fill(0);
  for(const v of values){const index=Math.min(count-1,Math.floor((v-low)/(high-low||1)*count));bins[index]=(bins[index]??0)+1;}
  const peak=Math.max(...bins,1);
  const width=(plot.right-plot.left)/count;
  return <figure className="rh-chart"><figcaption>Revenue loss distribution</figcaption>
    <svg viewBox="0 0 600 192" role="img" aria-label={`Histogram of ${values.length} revenue loss outcomes from ${format(low)} to ${format(high)}`}>
      {ticks.map(t=><g key={t}><line x1={plot.left} x2={plot.right} y1={plot.bottom-t*(plot.bottom-plot.top)} y2={plot.bottom-t*(plot.bottom-plot.top)} stroke={colors.grid}/><text x={plot.left-8} textAnchor="end" y={plot.bottom-t*(plot.bottom-plot.top)+4}>{Math.round(t*peak)}</text></g>)}
      {bins.map((v,i)=><rect key={i} x={plot.left+i*width+2} y={plot.bottom-(v/peak)*(plot.bottom-plot.top)} width={width-4} height={(v/peak)*(plot.bottom-plot.top)} fill={colors.debt}><title>{format(low+i*(high-low)/count)} – {format(low+(i+1)*(high-low)/count)} · {v} samples</title></rect>)}
      <text x={plot.left} y={184}>{format(low)}</text><text x={plot.right} textAnchor="end" y={184}>{format(high)}</text>
    </svg></figure>;
}

export function OutcomePlot({samples,format,onPick,selected}:{samples:{index:number;endingCashCents:number;service:number}[];format:Format;onPick:(index:number)=>void;selected:number}){
  const xs=samples.map(s=>s.endingCashCents),low=Math.min(...xs),high=Math.max(...xs);
  const density=Array.from({length:6},()=>Array<number>(8).fill(0));
  const x=(v:number)=>position(v,low,high,plot.left,plot.right), y=(v:number)=>position(v,0,1,plot.bottom,plot.top);
  for(const s of samples){const row=Math.min(5,Math.floor(s.service*6)),col=Math.min(7,Math.floor((s.endingCashCents-low)/(high-low||1)*8));density[row]![col]=(density[row]![col]??0)+1;}
  const peak=Math.max(...density.flat(),1);
  const tick=Math.max(1,Math.ceil(samples.length/150));
  const shown=samples.filter((s,i)=>i%tick===0||s.index===selected);
  return <figure className="rh-chart"><figcaption>Service against ending cash</figcaption><svg viewBox="0 0 600 192" role="img" aria-label="Scenario scatter plot. Brighter cells contain more sampled outcomes. Use the sample selector for keyboard inspection.">
    {density.map((row,r)=>row.map((value,c)=><rect key={r+'-'+c} x={plot.left+c*(plot.right-plot.left)/8} y={plot.bottom-(r+1)*(plot.bottom-plot.top)/6} width={(plot.right-plot.left)/8-1} height={(plot.bottom-plot.top)/6-1} fill={colors.cash} opacity={0.04+0.4*Math.sqrt(value/peak)}><title>{value} outcomes in this cell</title></rect>))}
    {shown.map(s=><circle key={s.index} cx={x(s.endingCashCents)} cy={y(s.service)} r={s.index===selected?5:2.8} fill={s.index===selected?colors.debt:colors.service} onClick={()=>onPick(s.index)}><title>Sample {s.index+1} · {format(s.endingCashCents)} · {Math.round(s.service*100)}% service</title></circle>)}
    {ticks.map(t=><text key={t} x={plot.left-8} textAnchor="end" y={y(t)+4}>{t*100}%</text>)}
    <text x={plot.left} y={184}>{format(low)}</text><text x={plot.right} textAnchor="end" y={184}>{format(high)}</text>
    </svg><div className="rh-legend"><span><i style={{background:colors.service}}/>Sampled outcomes</span><span><i style={{background:colors.cash}}/>All samples, binned by density</span></div></figure>;
}

