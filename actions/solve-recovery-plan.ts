import { defineAction } from '@agent-native/core/action';
import { z } from 'zod';
import { optionsSchema } from '../lib/model';
import { settingsSchema, perturbations } from '../lib/optimizer-settings';
import { solveRecovery } from '../server/lib/operations';

export default defineAction({
  description:'Solve a time-indexed integer recovery model on the authorized workspace or branch. A base solve stores a feasible plan for human review. A sensitivity solve returns a hypothetical result only.',
  schema:z.object({
    id:z.string().uuid(), branchId:z.string().uuid().optional(),
    options:optionsSchema, settings:settingsSchema, perturbation:z.enum(perturbations).default('base'),
  }),
  run:({id,branchId,options,settings,perturbation},ctx)=>solveRecovery(id,ctx,options,settings,perturbation,branchId),
});
