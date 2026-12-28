import { expect, Page, test } from '@playwright/test';
import { pick, setLayout } from './dock';

/** A series the engine itself refuses is not built into a volume from an empty plane either. */
const ct = process.env.LENIEWER_CURRENT_STUDY;
test.skip(!ct, 'Set LENIEWER_CURRENT_STUDY');
const z = (r: any) => r['00200032'].Value[2];

for (const kind of ['two images at each position', 'one image at another angle']) {
  test(`safety: a series with missing slices and ${kind} is not built into a volume`, async ({ page }) => {
    await page.route(/\/metadata/, async r => {
      const response = await r.fetch();
      const all: any[] = (await response.json()).sort((a: any, b: any) => z(a) - z(b));
      const rows = [...all.slice(0, 40), ...all.slice(50)];
      if (kind.startsWith('two')) for (let i = 1; i < rows.length; i += 2) rows[i]['00200032'].Value = [...rows[i - 1]['00200032'].Value];
      else rows[rows.length - 1]['00200037'].Value = [1, 0, 0, 0, 0.98, 0.199];
      await r.fulfill({ response, json: rows });
    });
    await page.goto(`/reading?StudyInstanceUIDs=${ct}&hangingProtocolId=mpr`);
    await page.locator('.lw-film').first().dblclick();
    await page.waitForTimeout(4000);
    const volumes = await page.evaluate(() => (window as any).cornerstone.getEnabledElements().filter((e: any) => e.viewport.type !== 'stack' && e.viewport.getActors().length).length);
    await expect(page.locator('body')).toContainText(/can’t be turned into a volume|planes and 3D would show/);
    expect(volumes, 'panes that show the series as a volume').toBe(0);
  });
}

/** The CT as one enhanced image, with or without its frames 41 to 60. */
async function asOneImage(page: Page, gap: boolean) {
  const from = new Map<string, string[]>();
  const sq = (item: object) => ({ vr: 'SQ', Value: [item] });
  await page.route(/\/metadata/, async r => {
    const response = await r.fetch();
    const all: any[] = (await response.json()).sort((a: any, b: any) => z(a) - z(b));
    const rows = gap ? [...all.slice(0, 40), ...all.slice(60)] : all;
    const image = structuredClone(rows[0]);
    image['00280008'] = { vr: 'IS', Value: [rows.length] };
    image['00080016'] = { vr: 'UI', Value: ['1.2.840.10008.5.1.4.1.1.2.1'] };
    image['52009229'] = sq({ '00289110': sq({ '00280030': image['00280030'] }), '00209116': sq({ '00200037': image['00200037'] }) });
    image['52009230'] = { vr: 'SQ', Value: rows.map(x => ({ '00209113': sq({ '00200032': x['00200032'] }) })) };
    from.set(image['00080018'].Value[0], rows.map(x => x['00080018'].Value[0]));
    await r.fulfill({ response, json: [image] });
  });
  await page.route(/\/frames\/\d+/, async r => {
    const url = r.request().url();
    const [, image, frame] = url.match(/instances\/([^/]+)\/frames\/(\d+)/)!;
    const uid = from.get(image)?.[Number(frame) - 1];
    await r.continue(uid ? { url: url.replace(/instances\/[^/]+\/frames\/\d+/, `instances/${uid}/frames/1`) } : {});
  });
}

for (const gap of [false, true]) {
  test(`safety: an enhanced image ${gap ? 'with missing frames is not' : 'with all its frames is'} built into a volume`, async ({ page }) => {
    await asOneImage(page, gap);
    await page.goto(`/reading?StudyInstanceUIDs=${ct}&hangingProtocolId=mpr`);
    const volumes = () => page.evaluate(() => ((window as any).cornerstone?.getEnabledElements() ?? []).filter((e: any) => e.viewport.type !== 'stack' && e.viewport.getActors().length).length);
    if (gap) {
      await page.locator('.lw-film').first().dblclick();
      await expect(page.locator('body')).toContainText('planes and 3D would show');
      await page.waitForTimeout(4000);
      expect(await volumes()).toBe(0);
    } else {
      await expect.poll(volumes, { timeout: 30_000 }).toBeGreaterThan(0);
    }
  });
}

test('after planes, a pane of a layout the reader chose shows any film again', async ({ page }) => {
  const { LENIEWER_MR_STUDY: mr, LENIEWER_CR_STUDY: cr } = process.env;
  test.skip(!mr || !cr, 'Set LENIEWER_MR_STUDY and LENIEWER_CR_STUDY');
  await page.goto(`/reading?StudyInstanceUIDs=${mr},${cr}`);
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, { timeout: 60_000 });
  await pick(page, 'leniewer.mpr');
  await expect(page.locator('[data-part=plane]').first()).toBeVisible({ timeout: 30_000 });
  await setLayout(page, '1x1');
  await page.locator('.lw-film', { hasText: /PA|LAT|Chest/ }).first().dblclick();
  await expect
    .poll(() => page.evaluate(() => { const [e] = (window as any).cornerstone.getEnabledElements(); return `${e?.viewport.type} ${e?.viewport.getCurrentImageId?.() ? 'image' : ''}`; }), { timeout: 20_000 })
    .toBe('stack image');
  await expect(page.locator('body')).not.toContainText('can’t be turned into a volume');
});
