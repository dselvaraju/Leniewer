import { expect, test } from '@playwright/test';
import { pick, setLayout } from './dock';

/**
 * Darkroom reading shell: series tray, inspector, layout picker and command
 * palette are Leniewer's own, and the engine's study browser, panel strip and
 * layout selector are gone.
 */
const current = process.env.LENIEWER_CURRENT_STUDY;
const prior = process.env.LENIEWER_PRIOR_STUDY;

test.skip(!current || !prior, 'Set LENIEWER_CURRENT_STUDY and LENIEWER_PRIOR_STUDY');

async function open(page) {
  await page.goto(`/reading?StudyInstanceUIDs=${current},${prior}`);
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, {
    timeout: 30_000,
  });
}

test('series tray lists current and prior; a click shows the series in the active viewport', async ({ page }) => {
  await open(page);
  const tray = page.locator('[data-cy=lw-series-tray]');
  await expect(tray.locator('[data-cy=lw-tray-current]')).toContainText('Current');
  await expect(tray.locator('[data-cy=lw-tray-prior]')).toContainText('Prior');
  await expect(tray.locator('[data-cy=lw-series-thumb]').first()).toBeVisible();

  // The engine's study browser and side-panel strip are not rendered.
  await expect(page.locator('[data-cy=studyBrowser-panel], [data-cy=side-panel-header-left]')).toHaveCount(0);

  // Each viewport says which study it shows.
  await expect(page.locator('[data-cy=lw-viewport-study-tag]', { hasText: 'Current' }).first()).toBeVisible();
  await expect(page.locator('[data-cy=lw-viewport-study-tag]', { hasText: 'Prior' }).first()).toBeVisible();

  // Patient safety: another study with the same MRN but a different name or
  // birth date (the fixtures' "other patient") is flagged, never one click away.
  await expect(tray.locator('[data-cy=lw-tray-mismatch]').first()).toBeVisible({ timeout: 15_000 });
  await expect(tray.locator('[data-cy=lw-tray-mismatch]').first()).toContainText('Check before comparing: different name, different birth date');
  await expect(tray.locator('[data-cy=lw-tray-older-study]', { hasText: /other patient/i })).toHaveCount(0);
  await expect(tray.locator('[data-cy=lw-tray-mismatch] button')).toHaveCount(0);

  // Click the prior's first series: the active viewport now shows it.
  await tray.locator('[data-cy=lw-tray-prior] [data-cy=lw-series-thumb]').first().click();
  await expect(tray.locator('[data-cy=lw-tray-prior] [data-cy=lw-series-thumb][data-active=true]')).toHaveCount(1);

  // Opened from the prior alone, the newer study is listed as newer, not older.
  await page.goto(`/reading?StudyInstanceUIDs=${prior}`);
  await expect(page.locator('[data-cy=lw-tray-newer] [data-cy=lw-tray-older-study]').first()).toBeVisible({ timeout: 30_000 });
  await page.goto(`/reading?StudyInstanceUIDs=${current},${prior}`);
  await expect(tray.locator('[data-cy=lw-series-thumb]').first()).toBeVisible({ timeout: 30_000 });

  // Compact mode keeps thumbnails and survives a reload.
  await page.locator('[data-cy=lw-tray-toggle]').click();
  await expect(tray).toHaveAttribute('data-compact', 'true');
  await page.reload();
  await expect(page.locator('[data-cy=lw-series-tray]')).toHaveAttribute('data-compact', 'true', { timeout: 30_000 });
  await page.locator('[data-cy=lw-tray-toggle]').click();
});

test('inspector lists a new measurement and deletes it', async ({ page }) => {
  await open(page);
  await page.locator('[data-cy=lw-rail-findings]').click();
  const inspector = page.locator('[data-cy=lw-inspector]');
  await expect(inspector.locator('[data-cy=lw-findings-empty]')).toBeVisible();

  await pick(page, 'Length');
  const box = (await page.locator('[data-viewportid]').first().boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.35, box.y + box.height * 0.5);
  await page.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.5);
  const finding = inspector.locator('[data-cy=lw-finding]');
  await expect(finding).toHaveCount(1, { timeout: 10_000 });
  await expect(finding).toContainText(/\d+(\.\d+)? mm/);
  // No engine tracking prompt over the image: findings are simply listed.
  await expect(page.getByText('Track measurements for this series?')).toHaveCount(0);

  // A Length with no extent (both clicks on one point) is dropped, never listed as 0 mm.
  await page.mouse.click(box.x + box.width * 0.4, box.y + box.height * 0.3);
  await page.mouse.click(box.x + box.width * 0.4, box.y + box.height * 0.3);
  await page.waitForTimeout(500);
  await expect(finding).toHaveCount(1);

  await finding.hover();
  await finding.locator('[data-cy=lw-finding-delete]').click();
  await expect(inspector.locator('[data-cy=lw-findings-empty]')).toBeVisible();

  await page.locator('[data-cy=lw-inspector-close]').click();
  await expect(page.locator('[data-cy=lw-inspector-rail]')).toBeVisible();
});

test('layout picker and command palette', async ({ page }) => {
  await open(page);
  // 1 × 3: three viewport panes, filled or empty depending on the series available.
  await setLayout(page, '1x3');
  await expect(page.locator('[data-cy=viewport-pane]')).toHaveCount(3, { timeout: 15_000 });
  await page.locator('[data-cy=lw-dock-compare]').click();
  await page.locator('[data-cy=lw-layout-1x1]').click();
  await expect(page.locator('[data-viewportid]')).toHaveCount(1, { timeout: 15_000 });

  await page.keyboard.press('Control+k');
  const palette = page.locator('[data-cy=lw-command-palette]');
  await expect(palette).toBeVisible();
  await page.locator('[data-cy=lw-command-input]').fill('ellipse');
  await expect(palette.locator('[data-cy=lw-command]').first()).toContainText('Ellipse');
  await page.keyboard.press('Enter');
  await expect(palette).toHaveCount(0);
  await expect(page.locator('[data-cy=lw-dock-region]')).toContainText('Ellipse');
  await expect(page.locator('[data-cy=lw-dock-region]')).toHaveAttribute('data-active', 'true');

  // Settings opens from the palette too.
  await page.keyboard.press('Control+k');
  await page.locator('[data-cy=lw-command-input]').fill('shortcuts');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-cy=settings-shortcuts]')).toBeVisible();
});
