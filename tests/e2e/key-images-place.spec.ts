import { BrowserContext, expect, Page, test } from '@playwright/test';
import { openCard } from './dock';

/** A key image is the picture that was flagged, wherever it is opened from. */
const { LENIEWER_MR_STUDY: mr, LENIEWER_CURRENT_STUDY: ct, LENIEWER_PETCT_STUDY: petct, LENIEWER_OTHER_PATIENT_STUDY: other } = process.env;
test.skip(!mr || !ct || !petct || !other, 'Set LENIEWER_MR_STUDY, _CURRENT_STUDY, _PETCT_STUDY and _OTHER_PATIENT_STUDY');

const shown = (page: Page) => page.evaluate(() => (window as any).cornerstone?.getEnabledElements()[0]?.viewport.getCurrentImageId?.() ?? '');
const go = (page: Page, i: number) => page.evaluate(n => (window as any).cornerstone.getEnabledElements()[0].viewport.setImageIdIndex(n), i);
const badge = (page: Page) => page.locator('[data-cy=leniewer-key-image-badge]');

for (const [name, study] of [['MR', mr], ['CT', petct]])
  test(`safety: a key image of ${name} opened from another series is the flagged one`, async ({ page }) => {
    await page.goto(`/reading?StudyInstanceUIDs=${study}`);
    await expect.poll(() => shown(page), { timeout: 30_000 }).not.toBe('');
    // One pane, whatever the study opens with.
    await page.evaluate(() => (window as any).commandsManager.runCommand('setViewportGridLayout', { numRows: 1, numCols: 1 }));
    await expect(page.locator('[data-cy=viewport-pane]')).toHaveCount(1);
    await page.waitForTimeout(1500);
    await go(page, 4);
    await page.waitForTimeout(500);
    const flagged = await shown(page);
    await page.locator('.lw-panes').focus();
    await page.keyboard.press('k');
    await expect(badge(page)).toBeVisible();
    await go(page, 9);
    await expect(badge(page)).toHaveCount(0);
    const left = await shown(page);
    expect(left).not.toBe(flagged);

    const seriesOf = (id: string) => /series\/([^/]+)/.exec(id)?.[1];
    await page.locator('.lw-film:not([data-shown=true])').first().dblclick();
    await expect.poll(async () => seriesOf(await shown(page)), { timeout: 20_000 }).not.toBe(seriesOf(flagged));
    await openCard(page, 'keyImages');
    await page.locator('[data-cy=leniewer-key-image-entry]').click();
    await expect.poll(() => shown(page), { timeout: 20_000 }).toBe(flagged);
    await page.waitForTimeout(1500);
    expect(await shown(page)).toBe(flagged);
    await expect(badge(page)).toBeVisible();
  });

test('safety: of two key images clicked while their series loads, the last one stays; the reader can still move on', async ({ page }) => {
  // Every image comes late, and none is kept from an earlier visit.
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await expect.poll(() => shown(page), { timeout: 30_000 }).not.toBe('');
  await page.evaluate(() => (window as any).commandsManager.runCommand('setViewportGridLayout', { numRows: 1, numCols: 1 }));
  await page.waitForTimeout(1500);
  const flagged: string[] = [];
  for (const i of [10, 60]) {
    await go(page, i);
    await page.waitForTimeout(500);
    flagged.push(await shown(page));
    await page.locator('.lw-panes').focus();
    await page.keyboard.press('k');
    await expect(badge(page)).toBeVisible();
  }
  await openCard(page, 'keyImages');
  const entry = page.locator('[data-cy=leniewer-key-image-entry]');
  await expect(entry).toHaveCount(2);
  await page.locator('.lw-film:not([data-shown=true])').first().dblclick();
  await expect.poll(() => shown(page), { timeout: 20_000 }).not.toBe(flagged[1]);
  await page.waitForTimeout(1000);
  await page.evaluate(() => (window as any).cornerstone.cache.purgeCache());
  await page.route(/\/frames\//, async r => { await new Promise(f => setTimeout(f, 1500)); await r.continue(); });
  await entry.nth(0).click();
  await page.waitForTimeout(300);
  await entry.nth(1).click();
  await expect.poll(() => shown(page), { timeout: 20_000 }).toBe(flagged[1]);
  await page.waitForTimeout(6000);
  expect(await shown(page)).toBe(flagged[1]);

  const box = (await page.locator('[data-cy=viewport-pane]').first().boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.wheel(0, 100);
  await page.waitForTimeout(3000);
  expect(await shown(page)).not.toBe(flagged[1]);
});

/** The stored files of a study, as a reader would have them on the device. */
async function filesOf(page: Page, study: string, count: number) {
  const root = `/pacs/dicom-web/studies/${study}`;
  const rows: any[] = await (await page.request.get(`${root}/instances?limit=${count}`)).json();
  return Promise.all(
    rows.slice(0, count).map(async (row, i) => {
      const url = `${root}/series/${row['0020000E'].Value[0]}/instances/${row['00080018'].Value[0]}`;
      const body = await (await page.request.get(url, { headers: { Accept: 'multipart/related; type="application/dicom"' } })).body();
      const start = body.indexOf('DICM') - 128;
      return { name: `${i}.dcm`, mimeType: 'application/dicom', buffer: body.subarray(start, body.lastIndexOf('\r\n--')) };
    })
  );
}

async function openLocal(context: BrowserContext, files: any[]) {
  const page = await context.newPage();
  await page.goto('/');
  await page.locator('[data-cy=leniewer-local-files-input]').first().setInputFiles(files);
  await expect.poll(() => shown(page), { timeout: 30_000 }).toMatch(/^dicomfile:/);
  await page.waitForTimeout(1000);
  return page;
}

test('safety: a flag on a file of this device stays with that file', async ({ page, context }) => {
  await page.goto('/');
  const mine = await filesOf(page, ct!, 2);
  const theirs = await filesOf(page, other!, 1);

  const first = await openLocal(context, [mine[0]]);
  await first.locator('.lw-panes').focus();
  await first.keyboard.press('k');
  await expect(badge(first)).toBeVisible();
  const flagged = await first.evaluate(() => { const cs = (window as any).cornerstone; return cs.metaData.get('instance', cs.getEnabledElements()[0].viewport.getCurrentImageId()).SOPInstanceUID; });
  await first.close();

  // Another patient's file gets the same id in a new visit.
  const second = await openLocal(context, theirs);
  await expect(badge(second)).toHaveCount(0);
  await second.close();

  // The same file again, now read after another one.
  const third = await openLocal(context, [mine[1], mine[0]]);
  await openCard(third, 'keyImages');
  await third.locator('[data-cy=leniewer-key-image-entry]').click();
  await expect(badge(third)).toBeVisible();
  const again = await third.evaluate(() => { const cs = (window as any).cornerstone; return cs.metaData.get('instance', cs.getEnabledElements()[0].viewport.getCurrentImageId()).SOPInstanceUID; });
  expect(again).toBe(flagged);
});

test('files of two patients opened together from this device: both are there, each with its own flags', async ({ page, context }) => {
  await page.goto('/');
  const both = await openLocal(context, [...(await filesOf(page, ct!, 1)), ...(await filesOf(page, other!, 1))]);
  const patients = () => both.evaluate(() => new Set((window as any).services.displaySetService.getActiveDisplaySets().map((d: any) => d.StudyInstanceUID)).size);
  await expect.poll(patients, { timeout: 20_000 }).toBe(2);
  await both.locator('.lw-panes').focus();
  await both.keyboard.press('k');
  await expect(badge(both)).toHaveCount(1);
  await both.locator('.lw-film:not([data-shown=true])').first().dblclick();
  await both.waitForTimeout(1500);
  await expect(badge(both)).toHaveCount(0);
});
