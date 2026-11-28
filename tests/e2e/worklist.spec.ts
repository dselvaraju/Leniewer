import { expect, test } from '@playwright/test';

const current = process.env.LENIEWER_CURRENT_STUDY;
const prior = process.env.LENIEWER_PRIOR_STUDY;

test.skip(!current || !prior, 'Set LENIEWER_CURRENT_STUDY and LENIEWER_PRIOR_STUDY');

test('worklist: keyboard opens the newest study with its prior, and returns', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Worklist' })).toBeVisible();
  await expect(page.locator('body')).not.toContainText('OHIF');
  await expect(page.locator('body')).not.toContainText('Study List');

  const rows = page.locator('[data-cy=leniewer-worklist-row]');
  await expect(rows.first()).toBeVisible({ timeout: 30_000 });

  // Search by MRN narrows to this patient's studies
  await page.keyboard.press('/');
  await page.keyboard.type('LENIEWER-SYN-001');
  await expect(rows).toHaveCount(2);

  // Newest study is selected and its prior is pre-ticked
  await expect(page.locator('[data-cy=leniewer-worklist-priors] input:checked')).toHaveCount(1);
  await page.locator('[data-cy=leniewer-worklist-search]').blur();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(new RegExp(`/reading\\?StudyInstanceUIDs=${current},${prior}`));
  await expect(page.locator('[data-viewportid]')).toHaveCount(2, { timeout: 30_000 });
  await expect(page.locator('[data-cy=leniewer-patient-banner]')).toContainText('1 prior');

  await page.getByRole('button', { name: 'Worklist' }).click();
  await expect(rows.first()).toBeVisible({ timeout: 30_000 });
});
