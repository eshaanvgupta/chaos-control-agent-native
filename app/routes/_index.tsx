import quickstartUrl from '../../submission/kiroween/JUDGE_QUICKSTART.md?url';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { IconArrowRight, IconArrowUpRight, IconPlayerPlay } from '@tabler/icons-react';
import { Network } from '@/components/chaos/Network';
import { seedSnapshot } from '../../lib/seed';
import { disrupt, optimize } from '../../lib/engine';
import { MISSIONS } from '../../lib/rehearsal/config';
import '../protocol.css';

const world = disrupt(seedSnapshot(), 'supplier-outage', 'SUP-1', 7);
const source = 'https://github.com/eshaanvgupta/chaos-control-agent-native';
export function meta() {
  return [{title:'CHAOS//CONTROL: APOCALYPSE PROTOCOL'}, {name:'description', content:'Rehearse operational disruptions, optimize recovery and trace the financial consequences of each decision.'}];
}
export default function Landing() {
  const [selected, setSelected] = useState('SUP-1');
  const projection = useMemo(() => optimize(world, 'BASELINE'), []);
  const supplier = world.suppliers.find(s => s.id === selected);
  const warehouse = world.warehouses.find(w => w.id === selected);
  const outstanding = world.orders.filter(o => o.zone === selected).reduce((n,o) => n + o.quantity-o.fulfilled, 0);
  return <div className="cc landing protocol-landing">
    <nav className="landing-nav"><a className="brand" href="/">◈ CHAOS<span>//</span>CONTROL</a><div><a href="#missions">Missions</a><form method="post" action="/guest/start"><button className="text-action">ENTER COMMAND CENTER</button></form></div></nav>
    <main>
      <section className="landing-hero">
        <div className="hero-copy"><div className="overline"><i className="live-dot"/> APOCALYPSE PROTOCOL</div>
          <h1>Don't predict the apocalypse.<br/><em>Rehearse it.</em></h1>
          <p>Every business has a breaking point. Find yours before reality does.</p>
          <div className="protocol-actions"><form method="post" action="/guest/start?rehearse=apocalypse"><button className="cc-button primary big">ENTER THE APOCALYPSE <IconArrowRight size={20}/></button></form>
            <form method="post" action="/guest/start?view=data"><button className="cc-button">IMPORT YOUR BUSINESS <IconArrowUpRight size={17}/></button></form></div>
          <div className="hero-links"><form method="post" action="/guest/start?rehearse=apocalypse&guided=1"><button><IconPlayerPlay size={16}/> Run guided demonstration</button></form><span>No account or API key required.</span></div>
        </div>
        <div className="hero-world"><div className="hero-orbit">LIVE MODEL<br/><strong>BLACKOUT</strong></div><Network snapshot={world} selected={selected} onSelect={setSelected} allocations={projection.allocations} compact/>
          <div className="hero-signal" aria-live="polite"><span className="status-chip coral">SYNTHETIC NETWORK</span><strong>{supplier?.name ?? warehouse?.name ?? selected}</strong><span>{supplier ? supplier.leadDays+' days to release stock' : warehouse ? warehouse.dailyCapacity+' units of daily handling capacity' : outstanding+' outstanding units'}</span></div>
        </div>
      </section>
      <section id="how" className="landing-system"><div><div className="overline">BUSINESS SURVIVAL INTELLIGENCE</div><h2>What breaks first?<br/><em>What buys time?</em></h2></div><p>Follow a disruption from supplier capacity to warehouse stock, customer service and cash. Compare recovery schedules in Strategy Lab. Replay the same uncertainty across fixed policies in the Survival Lab.</p></section>
      <section id="missions" className="landing-missions"><div className="section-heading"><div><div className="overline">EIGHT SYNTHETIC BUSINESS SCENARIOS</div><h2>Choose your crisis.</h2></div></div>
        <div className="mission-grid protocol-missions">{MISSIONS.map((m,i)=><form method="post" action={'/guest/start?rehearse='+m.id} key={m.id}><button className={'mission-card mission-0'+(1+i%3)}><span>MISSION {String(i+1).padStart(2,'0')} <IconArrowUpRight size={18}/></span><h3>{m.name}</h3><p>{m.briefing}</p><strong>START REHEARSAL <IconArrowRight size={15}/></strong></button></form>)}</div>
      </section>
    </main><footer><Link to="/" className="brand">CHAOS<span>//</span>CONTROL</Link><a href={quickstartUrl} target="_blank" rel="noreferrer">Project documentation ↗</a><a href={source} target="_blank" rel="noreferrer">Original GitHub repository ↗</a></footer>
  </div>;
}
