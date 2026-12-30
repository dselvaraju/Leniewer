import { BrowserContext, expect, Page, test } from '@playwright/test';
import { openCard, pick } from './dock';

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

/** One pane with a CT of two flagged images behind another series, nothing in memory, and images that come late. */
async function twoFlagged(page: Page, delay: number) {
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
  await page.route(/\/frames\//, async r => { await new Promise(f => setTimeout(f, delay)); await r.continue(); });
  return { flagged, entry };
}
const middle = async (page: Page) => {
  const box = (await page.locator('[data-cy=viewport-pane]').first().boundingBox())!;
  return [box.x + box.width / 2, box.y + box.height / 2] as const;
};

for (const [name, press] of [
  ['nothing', async () => undefined],
  ['a click on the image', async (page: Page) => page.mouse.click(...(await middle(page)))],
  ['Shift', async (page: Page) => page.keyboard.press('Shift')],
] as [string, (page: Page) => Promise<unknown>][])
  test(`safety: of two key images clicked while their series loads, the last one stays, also after ${name}`, async ({ page }) => {
    const { flagged, entry } = await twoFlagged(page, 1500);
    await entry.nth(0).click();
    await page.waitForTimeout(400);
    await entry.nth(1).click();
    await page.waitForTimeout(300);
    await press(page);
    await expect.poll(() => shown(page), { timeout: 20_000 }).toBe(flagged[1]);
    await page.waitForTimeout(5000);
    expect(await shown(page)).toBe(flagged[1]);
  });

const wheel = async (page: Page, notches: number) => {
  await page.mouse.move(...(await middle(page)));
  for (let i = 0; i < Math.abs(notches); i++) {
    await page.mouse.wheel(0, Math.sign(notches) * 100);
    await page.waitForTimeout(150);
  }
};
const index = (page: Page) => page.evaluate(() => (window as any).cornerstone.getEnabledElements()[0].viewport.getCurrentImageIdIndex());

test('safety: moves the reader makes while a key image loads are kept, also back onto it and past it', async ({ page }) => {
  const { flagged, entry } = await twoFlagged(page, 1500);
  await entry.nth(0).click();
  await page.waitForTimeout(400);
  await entry.nth(1).click();
  await expect.poll(() => shown(page), { timeout: 20_000 }).toBe(flagged[1]);
  const at = await index(page);
  await wheel(page, 1);
  expect(await index(page)).toBe(at + 1);
  await wheel(page, -1);
  expect(await index(page)).toBe(at);
  await wheel(page, -3);
  expect(await index(page)).toBe(at - 3);
  await page.waitForTimeout(5000);
  expect(await index(page)).toBe(at - 3);
});

test('safety: a move made while the first image of a series loads is kept, and the zoom is put back', async ({ page }) => {
  await twoFlagged(page, 1500);
  const pane = () => page.evaluate(() => {
    const v = (window as any).cornerstone.getEnabledElements()[0].viewport;
    return { series: /series\/([^/]+)/.exec(v.getImageIds()[0])?.[1], zoom: v.getZoom() };
  });
  const pet = (await pane()).series;
  await page.evaluate(() => {
    const v = (window as any).cornerstone.getEnabledElements()[0].viewport;
    v.setZoom(2);
    v.render();
  });
  await page.locator('.lw-film:not([data-shown=true])').first().dblclick();
  await expect.poll(async () => (await pane()).series, { timeout: 20_000 }).not.toBe(pet);
  await page.waitForTimeout(300);
  const at = await index(page);
  await wheel(page, at > 5 ? -2 : 2);
  const moved = await index(page);
  expect(Math.abs(moved - at)).toBe(2);
  await page.waitForTimeout(5000);
  expect(await index(page)).toBe(moved);
  await page.locator('.lw-film:not([data-shown=true])').first().dblclick();
  await expect.poll(async () => (await pane()).series, { timeout: 20_000 }).toBe(pet);
  await expect.poll(async () => (await pane()).zoom, { timeout: 20_000 }).toBeCloseTo(2, 1);
});

test('a key image clicked in planes says where to see it', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(`/reading?StudyInstanceUIDs=${mr}`);
  await expect.poll(() => shown(page), { timeout: 30_000 }).not.toBe('');
  await page.waitForTimeout(1000);
  await page.locator('.lw-panes').focus();
  await page.keyboard.press('k');
  await expect(badge(page).first()).toBeVisible();
  await pick(page, 'leniewer.mpr');
  await expect(page.locator('[data-part=plane]').first()).toBeVisible({ timeout: 30_000 });
  await openCard(page, 'keyImages');
  await page.locator('[data-cy=leniewer-key-image-entry]').click();
  await expect(page.locator('body')).toContainText('Planes show the whole series', { timeout: 10_000 });
  expect(errors).toEqual([]);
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
