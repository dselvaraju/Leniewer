import { expect, Page, test } from '@playwright/test';
import { pick, toolState } from './dock';

/**
 * Defects found in the gate 4 test of the Tide reading screen (slice 1). Each
 * test states what should happen and fails until the defect is fixed.
 * Needs the synthetic fixtures in the archive.
 */
const current = process.env.LENIEWER_CURRENT_STUDY;
const otherPatient = process.env.LENIEWER_OTHER_PATIENT_STUDY;
const PETCT = process.env.LENIEWER_PETCT_STUDY;
const PETCT_PRIOR = process.env.LENIEWER_PETCT_PRIOR_STUDY;
const CR = process.env.LENIEWER_CR_STUDY;

test.skip(!current || !otherPatient || !PETCT || !PETCT_PRIOR || !CR, 'Set LENIEWER_CURRENT_STUDY, _OTHER_PATIENT_STUDY, _PETCT_STUDY, _PETCT_PRIOR_STUDY and _CR_STUDY');

async function open(page: Page, ...studies: string[]) {
  await page.goto(`/reading?StudyInstanceUIDs=${studies.join(',')}`);
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, { timeout: 30_000 });
}
const overlap = (a: any, b: any) => Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > 1;

test('safety: a 3D pane names its own patient when two patients are open', async ({ page }) => {
  await open(page, current!, otherPatient!);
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
  await open(page, PETCT!, PETCT_PRIOR!);
  await pick(page, 'leniewer.fusion');
  const pane = page.locator('[data-cy=viewport-pane]').first();
  const chip = pane.locator('.lw-fusion-chip');
  await expect(chip).toBeVisible({ timeout: 60_000 });
  const tag = pane.locator('[data-cy=lw-viewport-study-tag]');
  expect(overlap(await chip.boundingBox(), await tag.boundingBox())).toBe(false);
});

test('an X-ray opens with no corner text on the image, also with a long ID', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  const longId = '1.3.6.1.4.1.14519.5.2.1.7009.2403.18216469';
  await page.route(/\/pacs\/dicom-web\/studies/, async route => {
    const res = await route.fetch();
    if (!/json/.test(res.headers()['content-type'] ?? '')) return route.fulfill({ response: res });
    const body = await res.json();
    for (const d of Array.isArray(body) ? body : []) if (d['00100020']) d['00100020'].Value = [longId];
    return route.fulfill({ response: res, json: body });
  });
  await open(page, CR!);
  await expect(page.locator('[data-part=id]').first()).toBeVisible();
  await expect(page.locator('.lw-cap, .lw-line').first()).toContainText(longId);
  await page.waitForTimeout(1000);
  const covered = await page.evaluate(() =>
    (window as any).cornerstone.getEnabledElements().flatMap(({ viewport: vp }: any) => {
      const image = vp.getImageData();
      const canvas = vp.canvas.getBoundingClientRect();
      const [a, b] = [[0, 0, 0], [image.dimensions[0] - 1, image.dimensions[1] - 1, 0]].map(p => vp.worldToCanvas(image.imageData.indexToWorld(p)));
      const left = canvas.x + Math.min(a[0], b[0]);
      const right = canvas.x + Math.max(a[0], b[0]);
      const top = canvas.y + Math.min(a[1], b[1]);
      const bottom = canvas.y + Math.max(a[1], b[1]);
      return [...vp.element.closest('[data-cy=viewport-pane]').querySelectorAll('.lw-corner [data-part]')].filter((e: any) => {
        const words = document.createRange();
        words.selectNodeContents(e);
        const r = words.getBoundingClientRect();
        return r.left < right && r.right > left && r.top < bottom && r.bottom > top;
      }).map((e: any) => e.textContent);
    })
  );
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
  await expect(films).toHaveCount(3);
  await expect(films.locator('img')).toHaveCount(3, { timeout: 30_000 });
});
