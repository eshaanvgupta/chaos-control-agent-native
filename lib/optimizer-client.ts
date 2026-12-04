import type { SolverRequest, SolverResult } from './optimizer-settings';
export function solveInWorker(request:SolverRequest):Promise<SolverResult> {
  const worker=new Worker(new URL('./optimizer-browser.worker.ts',import.meta.url),{type:'module'});
  return new Promise((resolve,reject)=>{
    const timeout=setTimeout(()=>finish(undefined,'The local solver did not finish within 30 seconds.'),30000);
    function finish(result?:SolverResult,error?:string){
      clearTimeout(timeout); worker.terminate();
      if(result) resolve(result); else reject(new Error(error??'Unable to run the local solver.'));
    }
    worker.onmessage=e=>finish(e.data.result,e.data.error);
    worker.onerror=()=>finish(undefined,'The solver worker could not load its local assets.');
    worker.postMessage(request);
  });
}
