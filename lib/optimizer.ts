import type { Highs } from 'highs';
import { optionsSchema, validateSnapshot } from './model';
import { buildModel } from './optimizer-model';
import { settingsSchema, vary, type SolverRequest, type SolverResult, type SolverEvidence } from './optimizer-settings';
import { verifyAllocations } from './optimizer-verify';

export function solveModel(highs:Highs, input:SolverRequest):SolverResult {
  const start=performance.now(), request=vary(input);
  request.options=optionsSchema.parse(request.options);
  request.settings=settingsSchema.parse(request.settings);
  request.snapshot=validateSnapshot(request.snapshot);
  const evidence:SolverEvidence={
    status:'Solver error', verified:false, objectiveValue:null, gap:null, runtimeMs:0, variables:0, constraints:0,
    binding:[],maxViolation:null,settings:request.settings,message:'',
  };
  const finish=(message:string,plan:SolverResult['plan']=null):SolverResult=>{
    evidence.runtimeMs=Math.round((performance.now()-start)*10)/10;
    evidence.message=message;
    return {solver:evidence,plan};
  };
  if(request.settings.reserveCents>request.settings.cashCents) {
    evidence.status='Infeasible';
    return finish('Opening cash already falls below the mandatory reserve.');
  }
  try {
    const {columns,data,labels,lower,upper}=buildModel(request);
    evidence.variables=columns.length;evidence.constraints=labels.length;
    const native=highs.createModel();
    try {
      native.options.set({output_flag:false,random_seed:0,time_limit:12,mip_rel_gap:0,mip_abs_gap:0});
      native.passModel({...data,sense:highs.constants.objectiveSense.maximize});
      native.run();
      const status=native.getModelStatus(), codes=highs.constants.modelStatus;
      if(status===codes.infeasible || status===codes.unbounded) {
        evidence.status=status===codes.infeasible?'Infeasible':'Unbounded';
        return finish(status===codes.infeasible?'No plan meets these constraints. Try a lower service floor or more available capacity.':'The model objective has no finite bound.');
      }
      const primal=native.info.get('primal_solution_status')===highs.constants.solutionStatus.feasible;
      evidence.status=status===codes.optimal?'Optimal':status===codes.timeLimit?'Time limit reached':primal?'Feasible':'Solver error';
      if(!primal || !['Optimal','Feasible','Time limit reached'].includes(evidence.status))
        return finish(`HiGHS returned model status ${status} without a usable feasible incumbent.`);
      const solution=native.getSolution(), quantities=solution.colValue, allocations=[];
      for(const [i,col] of columns.entries()) {
        const value=quantities[i]!, q=Math.round(value);
        if(!Number.isFinite(value)||Math.abs(q-value)>1e-5||q<0) throw new Error('Invalid integer incumbent.');
        if(q) allocations.push({...col,quantity:q});
      }
      const rowSlacks=Array.from(solution.rowValue,(value,i)=>Math.min(upper[i]!-value,value-lower[i]!));
      const violation=rowSlacks.reduce((m,v)=>Math.max(m,-v),0);
      if(!Number.isFinite(violation)||violation>1e-5) throw new Error('Solver row residual exceeds numerical tolerance.');
      evidence.maxViolation=violation;
      evidence.binding=labels.filter((_,i)=> (Number.isFinite(upper[i]!) && Math.abs(solution.rowValue[i]!-upper[i]!)<1e-6) || (lower[i]!>0 && Math.abs(solution.rowValue[i]!-lower[i]!)<1e-6)).slice(0,30);
      evidence.objectiveValue=native.getObjectiveValue();
      const gap=native.info.get('mip_gap');
      evidence.gap=typeof gap==='number' && Number.isFinite(gap)?gap:null;
      // verifyAllocations issues evidence.verified itself; solveModel never asserts it.
      const plan=verifyAllocations(request.snapshot,request.options,evidence,allocations);
      return finish('Rechecked stock, sourcing, every dated lane, warehouse, deadline, service target and cash limit.',plan);
    } finally { native.dispose(); }
  } catch(error) {
    evidence.status='Solver error';evidence.verified=false;
    return finish(error instanceof Error?error.message:'Solver failed.');
  }
}
