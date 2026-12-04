import loadHighs from 'highs';
import { createRequire } from 'node:module';
import { solveModel } from '../../lib/optimizer';
import type { SolverRequest } from '../../lib/optimizer-settings';

let runtime:ReturnType<typeof loadHighs>|undefined;
export async function runSolver(request:SolverRequest) {
  runtime??=loadHighs({locateFile:()=>createRequire(import.meta.url).resolve('highs/runtime')}).catch(error=>{runtime=undefined;throw error;});
  return solveModel(await runtime,request);
}
