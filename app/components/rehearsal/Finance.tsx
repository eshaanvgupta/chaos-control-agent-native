import type {RehearsalConfig,simulate} from '../../../lib/rehearsal';
import { colors,LineChart } from './Charts';
import { Stat } from './Futures';

type Run=ReturnType<typeof simulate>;
type Format=(v:number)=>string;
export const dailyTotal=(run:Run,key: Exclude<keyof Run['days'][number],'day'>)=>run.days.reduce((sum,d)=>sum+Number(d[key]),0);

function Waterfall({items,format}:{items:{name:string;amount:number;total?:boolean}[];format:Format}){
  let running=0;
  const bars=items.map(item=>{const start=item.total?0:running;const end=start+item.amount;running=end;return {...item,start,end};});
  const min=Math.min(0,...bars.map(b=>Math.min(b.start,b.end))),max=Math.max(min+1,...bars.map(b=>Math.max(b.start,b.end)));
  const x=(value:number)=>110+(value-min)/(max-min)*385;
  return <figure className="rh-chart"><figcaption>Opening to closing cash</figcaption><svg viewBox={`0 0 600 ${bars.length*33+14}`} role="img" aria-label={items.map(i=>i.name+' '+format(i.amount)).join(', ')}>
    <line x1={x(0)} x2={x(0)} y1="4" y2={bars.length*33+2} stroke={colors.grid}/>
    {bars.map((b,i)=><g key={b.name}><text x="102" y={i*33+25} textAnchor="end">{b.name}</text>
      <rect x={Math.min(x(b.start),x(b.end))} y={i*33+11} width={Math.max(1,Math.abs(x(b.end)-x(b.start)))} height="16" fill={b.total?colors.service:b.amount<0?colors.debt:colors.cash}/>
      <text x="594" y={i*33+25} textAnchor="end">{format(b.amount)}</text></g>)}
  </svg></figure>;
}

export function Finance({run,config,format}:{run:Run;config:RehearsalConfig;format:Format}){
  const final=run.days.at(-1)!;
  const collected=dailyTotal(run,'collectionCents');
  const cashOut=config.openingCashCents+collected-run.summary.endingCashCents;
  return <div className="rh-stack"><div className="rh-kpis">
    <Stat name="Closing cash" value={format(run.summary.endingCashCents)} detail={'Opening '+format(config.openingCashCents)}/>
    <Stat name="Operating profit" value={format(run.summary.profitCents)} detail={'Revenue '+format(run.summary.revenueCents)}/>
    <Stat name="Receivables" value={format(final.receivableCents)} detail="Recognized and awaiting collection"/>
    <Stat name="Lowest cash" value={format(run.summary.minimumCashCents)} detail={run.summary.firstCashBreach===null?'No cash depletion during horizon':'First cash breach · day '+run.summary.firstCashBreach}/>
    </div><div className="rh-chart-grid"><LineChart title="Cash and receivables" lines={[{name:'Cash balance',values:run.days.map(d=>d.cashCents),color:colors.cash},{name:'Receivables',values:run.days.map(d=>d.receivableCents),color:colors.service}]} format={format} minZero xLabels={['Day '+run.days[0]!.day,'Day '+final.day]}/>
    <Waterfall items={[{name:'Opening cash',amount:config.openingCashCents,total:true},{name:'Collections',amount:collected},{name:'Net other flows',amount:-cashOut},{name:'Closing cash',amount:run.summary.endingCashCents,total:true}]} format={format}/></div>
    <section className="rh-panel"><header><h3>Financial statement</h3><span className="rh-code">Horizon · {config.horizon} days</span></header><div className="rh-fin-list">
    {([['Recognized revenue',run.summary.revenueCents],['Cash collected',collected],['Cost of goods sold',dailyTotal(run,'costOfGoodsCents')],['Gross profit',run.summary.revenueCents-dailyTotal(run,'costOfGoodsCents')],['Procurement spend',dailyTotal(run,'procurementCents')],['Transport spend',dailyTotal(run,'transportCents')],['Warehouse handling',dailyTotal(run,'handlingCents')],['Emergency spend',dailyTotal(run,'emergencyCents')],['Fixed operating costs',dailyTotal(run,'fixedCents')],['Contract penalties',dailyTotal(run,'penaltyCents')],['Interest expense',dailyTotal(run,'interestCents')],['Operating profit',run.summary.profitCents],['Reserve funding gap',Math.max(0,config.reserveCents-run.summary.minimumCashCents)]] as [string,number][]).map(([name,value])=><div key={name}><span>{name}</span><strong>{format(value)}</strong></div>)}
    </div></section><details className="rh-settings"><summary>Daily financial ledger</summary><div className="rh-scroll-table"><table><thead><tr>{['Day','Revenue','Collections','Receivables','Procurement','Transport','Closing cash'].map(v=><th key={v}>{v}</th>)}</tr></thead><tbody>{run.days.map(d=><tr key={d.day}><th>{d.day}</th>{[d.revenueCents,d.collectionCents,d.receivableCents,d.procurementCents,d.transportCents,d.cashCents].map((v,i)=><td key={i}>{format(v)}</td>)}</tr>)}</tbody></table></div></details></div>;
}

