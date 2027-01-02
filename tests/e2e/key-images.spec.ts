import { expect, test } from '@playwright/test';
import { openCard } from './dock';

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
  await expect(pane).toContainText(/(\d+) \/ \1/);
  const flaggedLabel = (await pane.innerText()).match(/\d+ \/ \d+/)![0];
  await page.keyboard.press('k');
  await expect(badge).toBeVisible();
  await expect(page.locator('[data-cy="leniewer.keyImage"]')).toHaveAttribute('data-active', 'true');

  // Going to the first image (Home) hides the marker
  await page.keyboard.press('Home');
  await expect(pane).toContainText(/(^|\D)1 \/ \d+/);
  await expect(badge).toHaveCount(0);

  // The panel lists it; clicking jumps back to the flagged image
  await openCard(page, 'keyImages');
  const panel = page.locator('[data-cy=leniewer-key-images-panel]');
  await expect(panel).toContainText('Key images (1)');
  // Current and prior share series numbers, so each entry carries its study date
  await expect(panel.locator('[data-cy=leniewer-key-image-meta]')).toContainText(/\d{2} [A-Z][a-z]{2} \d{4}/);
  await panel.locator('[data-cy=leniewer-key-image-entry]').click();
  await expect(pane).toContainText(flaggedLabel, { timeout: 15_000 });
  await expect(badge).toBeVisible();

  // The dock button unflags it
  await page.locator('[data-cy="leniewer.keyImage"]').click();
  await expect(badge).toHaveCount(0);
  await expect(panel).toContainText('Key images (0)');
});

test('what the archive holds is remembered after the study is opened again', async ({ page }) => {
  // Not read back, a flag removed here would return from the archive on the next open.
  await page.addInitScript(
    uid => localStorage.setItem(`leniewer.keyImages.synced.v2.${uid}`, JSON.stringify({ kosUid: '1.2.3', signature: '1.2.4#1', time: Date.now() + 1e9, count: 1 })),
    petct!
  );
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
  await openCard(page, 'keyImages');
  await expect(page.locator('[data-cy=leniewer-key-images-panel]')).toContainText('Removed here. The archive still has 1 key image.');
});
