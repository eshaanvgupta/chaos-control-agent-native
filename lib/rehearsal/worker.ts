import type { Snapshot } from '../model';
import type { RehearsalConfig } from './config';
import { runMonteCarlo,type MonteCarloResult } from './risk';

export type ScenarioRequest={snapshot:Snapshot;config:RehearsalConfig;count:number};
export type ScenarioMessage={type:'progress';completed:number;total:number}|{type:'result';result:MonteCarloResult}|{type:'error';message:string};
const send=(message:ScenarioMessage)=>self.postMessage(message);
self.onmessage=(event:MessageEvent<ScenarioRequest>)=>{
  try{
    const {snapshot,config,count}=event.data;
    const result=runMonteCarlo(snapshot,config,count,(completed,total)=>send({type:'progress',completed,total}));
    send({type:'result',result});
  }catch(e){send({type:'error',message:e instanceof Error?e.message:'Simulation failed.'});}
};
