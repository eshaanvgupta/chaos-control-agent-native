import loadHighs from 'highs';
import wasmUrl from 'highs/runtime?url';
import { solveModel } from './optimizer';
import type { SolverRequest } from './optimizer-settings';

self.onmessage = async (event:MessageEvent<SolverRequest>) => {
  try {
    const runtime=await loadHighs({locateFile:()=>new URL(wasmUrl,self.location.href).href});
    self.postMessage({result:solveModel(runtime,event.data)});
  } catch { self.postMessage({error:'Unable to initialize the local HiGHS solver.'}); }
};
