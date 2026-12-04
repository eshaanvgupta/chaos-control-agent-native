import { test, expect } from '@playwright/test';

test('a guest can rehearse a compound crisis and execute a verified integer plan', async ({page}) => {
  await page.goto('/');
  await page.getByRole('button', {name:'Run guided demonstration'}).click();
  await expect(page.getByText(/100 samples · seed/).first()).toBeVisible({timeout:60000});
  await page.getByRole('button', {name:'Strategy lab', exact:true}).click();
  await page.getByRole('button', {name:'SOLVE RECOVERY MODEL'}).click();
  await expect(page.locator('.opt-evidence')).toContainText('Passed', {timeout:45000});
  await page.getByRole('button', {name:'REVIEW & APPROVE', exact:true}).click();
  await page.getByRole('button', {name:'APPROVE THIS PLAN', exact:true}).click();
  await page.getByRole('button', {name:'EXECUTE APPROVED PLAN', exact:true}).click();
  await expect(page.getByText('INTERNAL EXECUTION VERIFIED')).toBeVisible();
});
