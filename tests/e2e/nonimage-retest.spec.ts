import { readFileSync } from 'node:fs';
import { expect, Page, test } from '@playwright/test';

/**
 * Defects found at the gate 4 retest of a8825b6 (docs/features/ecg-pdf-video-open.md, "Test report").
 * Each test failed on that commit.
 */
const ct = process.env.LENIEWER_CURRENT_STUDY;
const cr = process.env.LENIEWER_CR_STUDY;
const mg = process.env.LENIEWER_MG_STUDY;
test.use({ viewport: { width: 1440, height: 1000 } });

const message = (page: Page) => page.locator('[data-cy=lw-item-message]');

async function open(page: Page, uid: string) {
  await page.goto(`/reading?StudyInstanceUIDs=${uid}`);
  await expect(page.locator('[data-cy=lw-series-thumb]').first()).toBeVisible({ timeout: 30_000 });
}

/** SOP Instance UIDs of the CT in image order. */
async function slices(page: Page) {
  const all: any[] = await (await page.request.get(`/pacs/dicom-web/studies/${ct}/metadata`)).json();
  return all
    .filter(i => i['00080060'].Value[0] === 'CT')
    .sort((a, b) => a['00200013'].Value[0] - b['00200013'].Value[0])
    .map(i => i['00080018'].Value[0] as string);
}

const sopOf = (url: string) => url.split('/instances/')[1].split('/')[0];

/** Runs the export of the image on screen. Undefined when Leniewer does not offer it. */
async function exportImage(page: Page): Promise<Buffer | undefined> {
  await page.evaluate(() => (window as any).commandsManager.run('leniewerOpenExport'));
  const button = page.getByRole('button', { name: 'Export image' });
  await expect(button).toBeVisible();
  if (await button.isDisabled()) return undefined;
  const download = page.waitForEvent('download', { timeout: 5_000 }).catch(() => undefined);
  await button.click();
  const file = await download;
  return file && readFileSync((await file.path())!);
}

test('slices whose request hangs are drawn as empty when the message says so', async ({ page }) => {
  test.skip(!ct, 'Set LENIEWER_CURRENT_STUDY');
  const hang = new Set((await slices(page)).slice(100, 112));
  await page.route(/\/frames/, r => (hang.has(sopOf(r.request().url())) ? undefined : r.continue()));
  await open(page, ct!);
  await page.locator('[data-cy="leniewer.mpr"]').click();
  await expect(message(page).first()).toContainText('The gap is drawn as empty', { timeout: 60_000 });
  // Left edge of the axial view, which is outside the patient on every slice.
  await expect
    .poll(
      () =>
        page.evaluate(() => {
          const c = (window as any).services.cornerstoneViewportService.getCornerstoneViewport('mpr-axial').getCanvas();
          return Math.max(...c.getContext('2d').getImageData(4, c.height / 2, 1, 1).data.slice(0, 3));
        }),
      { timeout: 5_000 }
    )
    .toBeLessThan(20);
});

test('an image that failed is not exported as a picture of the image before it', async ({ page }) => {
  test.skip(!ct, 'Set LENIEWER_CURRENT_STUDY');
  const lost = (await slices(page))[1];
  await page.route(/\/frames/, r => (sopOf(r.request().url()) === lost ? r.fulfill({ status: 500, body: '' }) : r.continue()));
  await open(page, ct!);
  await page.locator('[data-cy=viewport-pane]').first().hover();
  await page.waitForTimeout(1_000);
  await page.mouse.wheel(0, 100);
  await expect(message(page)).toContainText('image 2 of', { timeout: 10_000 });
  expect(await exportImage(page)).toBeUndefined();
});

test('an exported view with missing slices carries the warning', async ({ page }) => {
  test.skip(!ct, 'Set LENIEWER_CURRENT_STUDY');
  const lost = new Set((await slices(page)).slice(80, 120));
  await page.route(/\/frames/, r => (lost.has(sopOf(r.request().url())) ? r.fulfill({ status: 500, body: '' }) : r.continue()));
  await open(page, ct!);
  await page.locator('[data-cy="leniewer.mpr"]').click();
  await expect(message(page).first()).toContainText('40 of 200', { timeout: 40_000 });
  await expect(message(page).first()).not.toContainText('still loading', { timeout: 40_000 });
  const file = await exportImage(page);
  if (!file) return; // refusing is as good
  // The picture itself is grey, and only words or a mark added to it can sit in the black corners.
  const marked = await page.evaluate(async b64 => {
    const image = new Image();
    image.src = `data:image/png;base64,${b64}`;
    await image.decode();
    const c = document.createElement('canvas');
    [c.width, c.height] = [image.width, image.height];
    const ctx = c.getContext('2d')!;
    ctx.drawImage(image, 0, 0);
    const strips = [0, c.height - 90].map(y => ctx.getImageData(0, y, c.width, 90).data);
    return strips.some(d => d.some((v, i) => i % 4 !== 3 && v > 60));
  }, file.toString('base64'));
  expect(marked).toBe(true);
});

test('a window preset key on an empty mammogram slot raises no fault message', async ({ page }) => {
  test.skip(!mg, 'Set LENIEWER_MG_STUDY');
  // Only the first view arrives, so the other slots of the layout stay empty.
  await page.route(/\/studies\/[\d.]+\/metadata/, async r => {
    const response = await r.fetch();
    const all: any[] = await response.json();
    await r.fulfill({ response, json: all.filter(i => i['0020000D'].Value[0] !== mg).concat(all.filter(i => i['0020000D'].Value[0] === mg).slice(0, 1)) });
  });
  await open(page, mg!);
  await page.waitForTimeout(2_000);
  const panes = page.locator('[data-cy=viewport-pane]');
  for (let i = 0; i < (await panes.count()); i++) {
    await panes.nth(i).click({ position: { x: 80, y: 12 } });
    await page.keyboard.press('2');
    await page.waitForTimeout(500);
  }
  await expect(page.locator('[data-cy=lw-notice]')).toHaveCount(0);
});

test('MPR on a single X-ray does not blank the screen', async ({ page }) => {
  test.skip(!cr, 'Set LENIEWER_CR_STUDY');
  await open(page, cr!);
  await page.waitForTimeout(1_500);
  const mpr = page.locator('[data-cy="leniewer.mpr"]');
  if (await mpr.isDisabled()) return;
  await mpr.click();
  await page.waitForTimeout(2_000);
  await mpr.click();
  await page.waitForTimeout(2_000);
  await page.locator('[data-cy=lw-series-thumb]').first().click();
  await page.waitForTimeout(1_500);
  await expect(page.locator('[data-cy=leniewer-layout]')).toBeVisible();
});
