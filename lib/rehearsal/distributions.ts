import { z } from 'zod';

const finite = z.number().finite().min(-1e6).max(1e6);
const bounded = { min: finite, max: finite };
export const distributionSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('uniform'), ...bounded }),
  z.object({ type: z.literal('triangular'), ...bounded, mode: finite }),
  z.object({ type: z.literal('normal'), ...bounded, mean: finite, sd: finite.positive() }),
  z.object({ type: z.literal('lognormal'), ...bounded, mean: finite, sd: finite.positive() }),
  z.object({ type: z.literal('bernoulli'), p: z.number().min(0).max(1), low: finite, high: finite }),
  z.object({ type: z.literal('categorical'), values: z.array(finite).min(1).max(32), weights: z.array(finite.nonnegative()).min(1).max(32) }),
]).superRefine((d,ctx) => {
  const invalid = (message:string) => ctx.addIssue({code:'custom',message});
  if ('min' in d && d.min > d.max) invalid('Distribution bounds must be ordered.');
  if (d.type==='triangular' && (d.mode < d.min || d.mode > d.max)) invalid('The mode must be inside the interval.');
  if (d.type==='categorical' && (d.values.length !== d.weights.length || !d.weights.some(x=>x>0))) invalid('Provide one weight per outcome and a positive total weight.');
  if (d.type==='lognormal' && d.min<=0) invalid('Lognormal support must be positive.');
  if ((d.type==='normal' || d.type==='lognormal') && d.max>d.min) {
    const transform = d.type==='normal' ? (x:number)=>x : Math.log;
    if (cdf((transform(d.max)-d.mean)/d.sd)-cdf((transform(d.min)-d.mean)/d.sd) < 1e-8) invalid('Truncation interval has negligible probability.');
  }
});
export type Distribution = z.infer<typeof distributionSchema>;

export function bounds(d:Distribution):[number,number] {
  if (d.type==='categorical') return [Math.min(...d.values),Math.max(...d.values)];
  if (d.type==='bernoulli') return [Math.min(d.low,d.high),Math.max(d.low,d.high)];
  return [d.min,d.max];
}

// Mulberry32 with a separately mixed stream per sample. No shared mutable RNG.
export function generator(seed:number, sample=0) {
  let state = (seed ^ Math.imul(sample + 1,0x9e3779b1)) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state>>>15),state|1);
    t ^= t + Math.imul(t ^ (t>>>7),t|61);
    return ((t ^ (t>>>14)) >>> 0) / 4294967296;
  };
}

function cdf(x:number) {
  const t = 1/(1+0.2316419*Math.abs(x));
  const tail = Math.exp(-x*x/2) / Math.sqrt(2*Math.PI) * t *
    (0.319381530 + t*(-0.356563782+t*(1.781477937+t*(-1.821255978+t*1.330274429))));
  return x < 0 ? tail : 1-tail;
}

// Invert the conditional CDF by bisection. No clipping or mass at the endpoints.
export function draw(d:Distribution, u:number):number {
  if (!Number.isFinite(u) || u<0 || u>=1) throw new Error('A random variate must lie in [0,1).');
  if (d.type==='bernoulli') return u<d.p ? d.high : d.low;
  if (d.type==='categorical') {
    let mass=u*d.weights.reduce((a,v)=>a+v,0);
    for (let i=0;i<d.values.length;i++) {mass-=d.weights[i]!;if(mass<0)return d.values[i]!;}
    return d.values[d.values.length-1]!;
  }
  const span = d.max-d.min;
  if (!span) return d.min;
  if (d.type==='uniform') return d.min+u*span;
  if (d.type==='triangular') return u<(d.mode-d.min)/span
    ? d.min+Math.sqrt(u*span*(d.mode-d.min)) : d.max-Math.sqrt((1-u)*span*(d.max-d.mode));
  const log=d.type==='lognormal';
  let low=( (log? Math.log(d.min):d.min) -d.mean)/d.sd;
  let high=( (log? Math.log(d.max):d.max) -d.mean)/d.sd;
  const prob=cdf(low)+u*(cdf(high)-cdf(low));
  for(let i=0;i<44;i++){const mid=(low+high)/2;if(cdf(mid)<prob)low=mid;else high=mid;}
  const normal=d.mean+d.sd*(low+high)/2;
  return Math.max(d.min,Math.min(d.max,log?Math.exp(normal):normal));
}
