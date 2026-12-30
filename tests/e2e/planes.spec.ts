import { expect, test } from '@playwright/test';
import { dockTool, pick, toolState } from './dock';

const ct = process.env.LENIEWER_CURRENT_STUDY;
test.skip(!ct, 'Set LENIEWER_CURRENT_STUDY');

test('planes: a large axial, coronal over sagittal, each named, with the crosshair in their colours', async ({ page }) => {
  await page.goto(`/reading?StudyInstanceUIDs=${ct}`);
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, { timeout: 30_000 });
  await pick(page, 'leniewer.mpr');
  const plane = (name: string) => page.locator('[data-cy=viewport-pane]', { has: page.locator(`[data-viewportid="mpr-${name}"]`) });
  for (const [name, title] of [['axial', 'Axial'], ['coronal', 'Coronal'], ['sagittal', 'Sagittal']]) {
    await expect(plane(name).locator('.lw-corner--tl > :first-child')).toHaveText(title, { timeout: 30_000 });
    await expect(plane(name).locator('[data-part=id]')).toBeVisible();
  }
  const [axial, coronal, sagittal, all] = await Promise.all([plane('axial'), plane('coronal'), plane('sagittal'), page.locator('.lw-panes')].map(l => l.boundingBox()));
  expect(axial!.width / all!.width).toBeCloseTo(2 / 3, 1);
  expect(axial!.height).toBeCloseTo(all!.height, -1);
  expect(coronal!.x).toBeGreaterThanOrEqual(axial!.x + axial!.width - 1);
  expect(sagittal!.x).toBeCloseTo(coronal!.x, 0);
  expect(coronal!.y).toBeLessThan(sagittal!.y);
  expect(coronal!.height).toBeCloseTo(sagittal!.height, -1);

  await (await dockTool(page, 'Crosshairs')).click();
  const lines = (name: string) => plane(name).locator('.svg-layer line').evaluateAll(els => [...new Set(els.map(e => e.getAttribute('stroke')))].sort());
  // In each plane the two others cross.
  await expect.poll(() => lines('axial')).toEqual(['#AFC8FF', '#FFB3DC']);
  await expect.poll(() => lines('coronal')).toEqual(['#8FF0D2', '#FFB3DC']);
  await expect.poll(() => lines('sagittal')).toEqual(['#8FF0D2', '#AFC8FF']);
  expect((await toolState(page, 'Crosshairs')).on).toBe(true);
});
