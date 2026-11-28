import { expect, test } from '@playwright/test';

const petct = process.env.LENIEWER_PETCT_STUDY;

test.skip(!petct, 'Set LENIEWER_PETCT_STUDY');

test('key images: K flags the current image, the panel lists it and jumps back', async ({ page }) => {
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, {
    timeout: 30_000,
  });
  const pane = page.locator('[data-cy=viewport-pane]').first();
  const badge = page.locator('[data-cy=leniewer-key-image-badge]');
  await pane.click({ position: { x: 200, y: 200 } });

  // Go to the last image (End) and flag it
  await page.keyboard.press('End');
  await expect(pane).toContainText(/I:\d+ \((\d+)\/\1\)/);
  const flaggedLabel = (await pane.innerText()).match(/I:\d+ \(\d+\/\d+\)/)![0];
  await page.keyboard.press('k');
  await expect(badge).toBeVisible();
  await expect(page.locator('[data-cy="leniewer.keyImage"]')).toHaveAttribute('data-active', 'true');

  // Going to the first image (Home) hides the marker
  await page.keyboard.press('Home');
  await expect(pane).toContainText(/I:\d+ \(1\//);
  await expect(badge).toHaveCount(0);

  // The panel lists it; clicking jumps back to the flagged image
  await page.locator('[data-cy=keyImages-btn]').click();
  const panel = page.locator('[data-cy=leniewer-key-images-panel]');
  await expect(panel).toContainText('Key images (1)');
  // Current and prior share series numbers, so each entry carries its study date
  await expect(panel.locator('[data-cy=leniewer-key-image-meta]')).toContainText(/\d{2}-[A-Z][a-z]{2}-\d{4}/);
  await panel.locator('[data-cy=leniewer-key-image-entry]').click();
  await expect(pane).toContainText(flaggedLabel, { timeout: 15_000 });
  await expect(badge).toBeVisible();

  // The ribbon button unflags it
  await page.locator('[data-cy="leniewer.keyImage"]').click();
  await expect(badge).toHaveCount(0);
  await expect(panel).toContainText('Key images (0)');
});
