import { test, expect, type Page } from '@playwright/test';

/** Browser-edition coverage for the APOCALYPSE PROTOCOL screens: the HiGHS solve, the sensitivity
 *  sweep, the cascade replay and the Monte Carlo run, all with no backend and no API key. */

const shot = (page:Page, name:string) =>
  page.screenshot({path:`docs/screenshots/${name}.png`, fullPage:false});

async function openMission(page:Page){
  await page.goto('./#/control');
  await page.getByRole('button',{name:/OPERATION: BLACKOUT/}).click();
  await expect(page.getByRole('heading',{name:/Take control/})).toBeVisible();
}

test('landing page loads and offers no-key entry',async({page})=>{
  const errors:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto('./');
  await expect(page.getByText('BROWSER DEMO · DATA SAVED ON THIS DEVICE')).toBeVisible();
  await shot(page,'landing');
  expect(errors).toEqual([]);
});

test('Strategy lab solves a real integer program and reports honest solver evidence',async({page})=>{
  const errors:string[]=[],failed:string[]=[],assets:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{
    const u=r.url();
    if(r.status()>=400) failed.push(`${r.status()} ${u}`);
    else if(/\.(wasm|js|css)(\?|$)/.test(u)) assets.push(u);
  });
  await openMission(page);
  await page.getByRole('button',{name:'Strategy lab',exact:true}).click();
  await expect(page.getByRole('heading',{name:/Solve the recovery/})).toBeVisible();

  await page.getByRole('button',{name:/SOLVE RECOVERY MODEL/}).click();
  // The WebAssembly solver has to download, instantiate and solve inside a worker.
  const evidence = page.locator('.opt-evidence');
  await expect(evidence).toBeVisible({timeout:60000});

  // Status must be a real solver status, never an invented one.
  const status = (await evidence.locator('.status-chip').innerText()).trim();
  expect(['OPTIMAL','FEASIBLE','TIME LIMIT REACHED']).toContain(status);
  // The claim line must match the status exactly: optimality is only ever asserted when proven.
  const claim = await evidence.locator('.opt-claim').innerText();
  if(status==='OPTIMAL') expect(claim).toContain('Proven optimal');
  else expect(claim).not.toContain('Proven optimal');

  // Every evidence field must carry a real measurement.
  const field = async (label:string) =>
    (await evidence.locator('.opt-grid > div').filter({hasText:label}).locator('dd').innerText()).trim();
  expect(await field('Decision variables')).toMatch(/^[1-9][\d,]*$/);
  expect(await field('Constraints')).toMatch(/^[1-9][\d,]*$/);
  expect(await field('Solver runtime')).toMatch(/^\d+(\.\d+)? ms$/);
  expect(await field('Independent re-verification')).toBe('Passed');
  expect(await field('Optimality gap')).toMatch(/%$/);
  if(status==='OPTIMAL') expect(parseFloat(await field('Optimality gap'))).toBe(0);
  expect(await field('Max constraint residual')).toMatch(/^\d/);

  // The benchmark table must carry the exact row alongside the heuristics on one snapshot.
  const bench = page.locator('.opt-bench').first();
  await expect(bench.getByRole('row',{name:/No intervention/})).toBeVisible();
  await expect(bench.getByRole('row',{name:/Greedy BALANCED/})).toBeVisible();
  await expect(bench.locator('tr.opt-exact')).toHaveCount(1);

  // The comparison sentence must read as a well-formed signed delta, never "+-" or "--".
  const delta = await bench.locator('.opt-delta').innerText();
  expect(delta).not.toMatch(/[+-]{2}/);
  expect(delta).toMatch(/[+-]?\d+(\.\d+)? pp on-time service/);
  expect(delta).toContain('fulfilled');

  // Verify all JS, CSS, WASM and worker assets loaded cleanly without auth or API keys.
  expect(failed).toEqual([]);
  expect(assets.some(u=>/\.wasm(\?|$)/.test(u))).toBe(true);
  expect(assets.some(u=>/optimizer-browser\.worker.*\.js(\?|$)/.test(u))).toBe(true);
  expect(assets.some(u=>/\.css(\?|$)/.test(u))).toBe(true);

  await evidence.scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  await evidence.screenshot({path:'docs/screenshots/solver-evidence.png'});
  await bench.scrollIntoViewIfNeeded();
  await page.waitForTimeout(250);
  await bench.screenshot({path:'docs/screenshots/strategy-benchmark.png'});
  await page.evaluate(()=>window.scrollTo(0,0));
  await shot(page,'strategy-lab-solver');

  // Human approval and simulated execution of the verified integer plan in the browser edition.
  const solvedCard = page.locator('.opt-plan').first();
  await expect(solvedCard).toBeVisible();
  await solvedCard.getByRole('button',{name:'REVIEW & APPROVE'}).click();
  await page.getByRole('button',{name:'APPROVE THIS PLAN',exact:true}).click();
  await solvedCard.getByRole('button',{name:'EXECUTE APPROVED PLAN'}).click();
  await expect(page.getByText('INTERNAL EXECUTION VERIFIED')).toBeVisible();

  expect(errors).toEqual([]);
});

test('sensitivity sweep re-solves every perturbation',async({page})=>{
  await openMission(page);
  await page.getByRole('button',{name:'Strategy lab',exact:true}).click();
  await page.getByRole('button',{name:/RUN SENSITIVITY SWEEP/}).click();
  const sweep = page.locator('.opt-bench').filter({hasText:'Sensitivity sweep'});
  await expect(sweep).toBeVisible({timeout:90000});
  // base plus seven perturbations, each a separate re-solve
  await expect(sweep.locator('tbody tr')).toHaveCount(8,{timeout:120000});
  await expect(sweep.getByRole('row',{name:/service target/})).toBeVisible();
  await shot(page,'sensitivity-sweep');
});

test('cascade replay, Monte Carlo, financial war room and council all compute',async({page})=>{
  const errors:string[]=[],failed:string[]=[],assets:string[]=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('response',r=>{
    const u=r.url();
    if(r.status()>=400) failed.push(`${r.status()} ${u}`);
    else if(/\.(js|css)(\?|$)/.test(u)) assets.push(u);
  });
  await openMission(page);
  await page.getByRole('button',{name:'Survival lab',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Operation Blackout'})).toBeVisible({timeout:30000});

  // Cascade replay: stepping the timeline must change the inspected day.
  await expect(page.getByText('Cascade inspector')).toBeVisible();
  await page.getByRole('button',{name:'Next simulation day'}).click();
  await expect(page.locator('.rh-transport strong')).toContainText('01');
  await shot(page,'cascade-replay');

  // Monte Carlo in a Web Worker, with a seed and sample count shown beside the result.
  await page.getByRole('button',{name:'Stochastic futures',exact:true}).click();
  await page.getByRole('button',{name:'Run Monte Carlo',exact:true}).click();
  await expect(page.getByText(/100 samples · seed/)).toBeVisible({timeout:90000});
  await expect(page.getByText('Conditional survival')).toBeVisible();
  await expect(page.getByText(/Tail loss \(CVaR 95%\)/)).toBeVisible();
  await shot(page,'monte-carlo');

  // Financial war room.
  await page.getByRole('button',{name:'Financial war room',exact:true}).click();
  await expect(page.getByText('Financial statement')).toBeVisible();
  await expect(page.getByText('Opening to closing cash')).toBeVisible();
  await shot(page,'financial-war-room');

  // WARDEN must report a zero cash-reconciliation discrepancy.
  await page.getByRole('button',{name:'Intelligence council',exact:true}).click();
  const warden = page.locator('.rh-council article').filter({hasText:'WARDEN'});
  await expect(warden).toBeVisible();
  await expect(warden).toContainText('$0.00');
  await shot(page,'intelligence-council');

  // Mission debrief closes the loop.
  await page.getByRole('button',{name:'Mission debrief',exact:true}).click();
  await expect(page.getByText(/Mission targets (achieved|missed)/)).toBeVisible();
  await shot(page,'mission-debrief');

  expect(failed).toEqual([]);
  expect(assets.some(u=>/worker-.*\.js(\?|$)/.test(u))).toBe(true);
  expect(assets.some(u=>/Rehearsal-.*\.css(\?|$)/.test(u))).toBe(true);
  expect(errors).toEqual([]);
});

test('mobile layout does not overflow on the new screens',async({page})=>{
  // The sidebar collapses on a phone viewport, so each view is selected at desktop width and the
  // layout is then measured after resizing. This tests the responsive rules, not the navigation.
  await openMission(page);
  for(const view of ['Strategy lab','Survival lab','Operations world']){
    await page.setViewportSize({width:1440,height:900});
    await page.getByRole('button',{name:view,exact:true}).click();
    await page.setViewportSize({width:390,height:844});
    await page.waitForTimeout(500);
    const overflow = await page.evaluate(()=>document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow,`${view} overflows horizontally by ${overflow}px`).toBeLessThanOrEqual(1);
  }
});

test('a mobile user can open the survival lab, cancel a large run and run again', async ({page})=>{
  await openMission(page);
  await page.setViewportSize({width:390,height:844});
  await page.getByRole('button',{name:'Survival lab',exact:true}).click();
  await page.getByRole('button',{name:'Stochastic futures',exact:true}).click();
  const count=page.getByLabel('Sample count');
  await count.selectOption('10000');
  await page.getByRole('button',{name:'Run Monte Carlo',exact:true}).click();
  await page.getByRole('button',{name:'Cancel simulation',exact:true}).click();
  await expect(page.getByText('Simulation cancelled.')).toBeVisible();
  await count.selectOption('100');
  await page.getByRole('button',{name:'Run Monte Carlo',exact:true}).click();
  await expect(page.getByText(/100 samples · seed/)).toBeVisible();
});
