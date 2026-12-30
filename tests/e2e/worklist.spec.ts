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

  // Select another patient's study first (when the archive has one), so the
  // search below has to move the selection onto this patient's newest study.
  const otherPatient = rows.filter({ hasNotText: 'LENIEWER-SYN-001' }).first();
  if (await otherPatient.count()) {
    await otherPatient.click();
  }

  // Search by MRN narrows to this patient's studies
  await page.keyboard.press('/');
  await page.keyboard.type('LENIEWER-SYN-001');
  // current, prior, and a mismatched-identity study sharing the MRN
  await expect(rows).toHaveCount(3);

  // Enter on a filter chip toggles the chip; it must not open a study
  const ctChip = page.getByRole('button', { name: 'CT', exact: true });
  await ctChip.focus();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  await expect(page).not.toHaveURL(/\/reading/);
  if ((await ctChip.getAttribute('aria-pressed')) === 'true') {
    await ctChip.click(); // turn the chip back off
  }
  // Enter opens nothing until the list answers the filters
  await expect(page.locator('.lw-wl-total')).toHaveText('3 studies');

  // Same MRN with a different name/DOB is listed but flagged, never pre-ticked
  await expect(page.locator('[data-cy=leniewer-prior-mismatch]')).toHaveCount(1);
  await expect(page.locator('[data-cy=leniewer-prior-mismatch] input')).not.toBeChecked();

  // Newest study is selected and its verified prior is pre-ticked
  await expect(page.locator('[data-cy=leniewer-prior-verified]')).toHaveCount(1);
  await expect(page.locator('[data-cy=leniewer-worklist-priors] input:checked')).toHaveCount(1);
  // A row chosen within 0.4 s of a change of the list can't be opened yet
  await page.waitForTimeout(500);
  // Clicking the newest row moves focus off any control; Enter then opens it
  await rows.first().click();
  await page.keyboard.press('Enter');

  await expect(page).toHaveURL(new RegExp(`/reading\\?StudyInstanceUIDs=${current},${prior}`));
  await expect(page.locator('[data-viewportid]')).toHaveCount(2, { timeout: 30_000 });
  await expect(page.locator('[data-cy=leniewer-prior-chip]')).toHaveAttribute('aria-label', '1 prior');

  await page.getByRole('button', { name: 'Worklist' }).click();
  await expect(rows.first()).toBeVisible({ timeout: 30_000 });
});
