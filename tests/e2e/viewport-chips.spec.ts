import { expect, test } from '@playwright/test';
import { pick } from './dock';

const petct = process.env.LENIEWER_PETCT_STUDY;

test.describe('Leniewer viewport chips', () => {
  test.skip(!petct, 'Set LENIEWER_PETCT_STUDY (a study with CT and PET on one frame of reference)');

  test('fused view: Leniewer blend chip sets the overlay opacity and colour map', async ({ page }) => {
    await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
    await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, {
      timeout: 60_000,
    });
    // No engine corner controls anywhere.
    await expect(page.locator('[data-cy^=ModalityLoadBadge]')).toHaveCount(0);

    await pick(page, 'leniewer.fusion');
    const chip = page.locator('[data-cy^=lw-fusion-]').first();
    await expect(chip).toContainText('PT', { timeout: 30_000 });
    await chip.click();
    await page.locator('[data-cy=lw-fusion-opacity]').fill('40');
    await expect(chip).toContainText('40%');
    await page.getByRole('menuitemcheckbox', { name: 'Blue to white' }).click();
    await chip.click();
    await expect(page.getByRole('menuitemcheckbox', { name: 'Blue to white' })).toHaveAttribute('aria-checked', 'true');
    await page.keyboard.press('Escape');
    await expect(page.locator('body')).not.toContainText('OHIF');
  });
});

test('worklist on a 1366 px laptop: Description stays on screen', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await page.goto('/');
  await expect(page.locator('[data-cy=leniewer-worklist-row]').first()).toBeVisible({ timeout: 30_000 });
  await page.locator('[data-cy=lw-view-compact]').click();
  const head = page.locator('.lw-wl-table th', { hasText: 'Description' });
  const preview = page.locator('[data-cy=leniewer-worklist-preview]');
  const [h, p] = [await head.boundingBox(), await preview.boundingBox()];
  expect(h && p && h.x + h.width <= p.x).toBeTruthy();
});
