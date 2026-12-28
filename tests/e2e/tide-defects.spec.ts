import { expect, Page, test } from '@playwright/test';
import { pick, toolState } from './dock';

/**
 * Defects found in the gate 4 test of the Tide reading screen (slice 1). Each
 * test states what should happen and fails until the defect is fixed.
 * Needs the fixtures and the public samples in the archive.
 */
const current = process.env.LENIEWER_CURRENT_STUDY;
const otherPatient = process.env.LENIEWER_OTHER_PATIENT_STUDY ?? '1.2.826.0.1.3680043.8.498.83548674239052930645227865266663807854';
const PETCT = '1.3.6.1.4.1.14519.5.2.1.7009.2403.740750314460464803393314950185';
const PETCT_PRIOR = '1.3.6.1.4.1.14519.5.2.1.7009.2403.262394308741976679007320486646';
const CR = '1.3.6.1.4.1.14519.5.2.1.7009.2403.182164692508660719110608717013';

test.skip(!current, 'Set LENIEWER_CURRENT_STUDY');

async function open(page: Page, ...studies: string[]) {
  await page.goto(`/reading?StudyInstanceUIDs=${studies.join(',')}`);
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, { timeout: 30_000 });
}
const overlap = (a: any, b: any) => Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > 1;

test('safety: a 3D pane names its own patient when two patients are open', async ({ page }) => {
  await open(page, current!, otherPatient);
  await page.locator('[data-cy=lw-series-thumb]').last().click();
  const pane = page.locator('[data-cy=viewport-pane]');
  await expect(pane.first()).toContainText('Other, Person');
  await page.locator('[data-dock="3d"]').click();
  await expect(pane).toHaveCount(4, { timeout: 30_000 });
  const box = (await pane.first().boundingBox())!;
  await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
  await expect(pane).toHaveCount(1);
  await expect(pane).toContainText('Other, Person');
  await expect(pane.locator('[data-cy=lw-viewport-study-tag]')).toHaveText(/Different patient/);
});

test('the fusion chip does not cover the relation tag', async ({ page }) => {
  await open(page, PETCT, PETCT_PRIOR);
  await pick(page, 'leniewer.fusion');
  const pane = page.locator('[data-cy=viewport-pane]').first();
  const chip = pane.locator('.lw-fusion-chip');
  await expect(chip).toBeVisible({ timeout: 60_000 });
  const tag = pane.locator('[data-cy=lw-viewport-study-tag]');
  expect(overlap(await chip.boundingBox(), await tag.boundingBox())).toBe(false);
});

test('an X-ray opens with no corner text on the image, also with a long ID', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await open(page, CR);
  await expect(page.locator('[data-part=id]')).toBeVisible();
  await page.waitForTimeout(1000);
  const covered = await page.evaluate(() => {
    const vp = (window as any).cornerstone.getEnabledElements()[0].viewport;
    const image = vp.getImageData();
    const canvas = vp.canvas.getBoundingClientRect();
    const [a, b] = [[0, 0, 0], [image.dimensions[0] - 1, image.dimensions[1] - 1, 0]].map(p => vp.worldToCanvas(image.imageData.indexToWorld(p)));
    const left = canvas.x + Math.min(a[0], b[0]);
    const right = canvas.x + Math.max(a[0], b[0]);
    return [...document.querySelectorAll('.lw-corner [data-part]')].filter(e => {
      const words = document.createRange();
      words.selectNodeContents(e);
      const r = words.getBoundingClientRect();
      return r.left < right && r.right > left;
    }).map(e => e.textContent);
  });
  expect(covered).toEqual([]);
});

test('after Reset, Flip is no longer shown as on', async ({ page }) => {
  await open(page, current!);
  await page.locator('.lw-panes').focus();
  await page.keyboard.press('h');
  expect((await toolState(page, 'flipHorizontal')).on).toBe(true);
  await page.locator('.lw-panes').focus();
  await page.keyboard.press('Space');
  await expect.poll(() => page.evaluate(() => (window as any).cornerstone.getEnabledElements()[0].viewport.getCamera().flipHorizontal)).toBe(false);
  await page.waitForTimeout(500);
  expect((await toolState(page, 'flipHorizontal')).on).toBe(false);
});

test('every film gets its picture when fusion starts straight after opening', async ({ page }) => {
  await page.goto(`/reading?StudyInstanceUIDs=${PETCT},${PETCT_PRIOR}`);
  await expect(page.locator('[data-cy=lw-dock-planes]')).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(1000);
  await pick(page, 'leniewer.fusion');
  const films = page.locator('[data-cy=lw-series-thumb]');
  await expect(films).toHaveCount(4);
  await expect(films.locator('img')).toHaveCount(4, { timeout: 30_000 });
});
