import { expect, test } from '@playwright/test';

const current = process.env.LENIEWER_CURRENT_STUDY;

test.skip(!current, 'Set LENIEWER_CURRENT_STUDY (synthetic fixtures loaded)');

test('worklist: patient name search matches fragments, any case', async ({ page }) => {
  await page.goto('/');
  const rows = page.locator('[data-cy=leniewer-worklist-row]');
  await expect(rows.first()).toBeVisible({ timeout: 30_000 });

  // The mismatched-identity fixture is Other^Person: lower-case fragments find it
  await page.keyboard.press('/');
  await page.keyboard.type('othe pers');
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Other');

  // Family-name fragment of the synthetic patients finds their studies
  await page.keyboard.press('Control+A');
  await page.keyboard.type('Synth');
  await expect(rows.first()).toContainText('Synthetic');
  expect(await rows.count()).toBeGreaterThanOrEqual(2);
});
