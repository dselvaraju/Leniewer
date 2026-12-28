import { expect, Page, test } from '@playwright/test';
import { openCard, pick, setLayout } from './dock';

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

type Frames = (all: any[]) => any[];
const withGap: Frames = all => [...all.slice(0, 40), ...all.slice(60)];
const twice: Frames = all => all.flatMap(x => [x, x]);
const turned = (indexes: (i: number) => number): Frames => all =>
  all.map((x, i) => ({ ...x, '00200037': { vr: 'DS', Value: [[1, 0, 0, 0, 1, 0], [0, 1, 0, 0, 0, -1], [1, 0, 0, 0, 0, -1]][indexes(i)] } }));

/** The CT as one enhanced image of these frames, its geometry with the frames only, as in real files. */
async function asOneImage(page: Page, frames: Frames, change?: (image: any, rows: any[]) => void) {
  const from = new Map<string, string[]>();
  const sq = (item: object) => ({ vr: 'SQ', Value: [item] });
  await page.route(/\/metadata/, async r => {
    const response = await r.fetch();
    const all: any[] = (await response.json()).sort((a: any, b: any) => z(a) - z(b));
    const rows = frames(all);
    const image = structuredClone(rows[0]);
    image['00280008'] = { vr: 'IS', Value: [rows.length] };
    image['00080016'] = { vr: 'UI', Value: ['1.2.840.10008.5.1.4.1.1.2.1'] };
    image['52009229'] = sq({ '00289110': sq({ '00280030': image['00280030'], '00180050': image['00180050'] }) });
    image['52009230'] = { vr: 'SQ', Value: rows.map(x => ({ '00209113': sq({ '00200032': x['00200032'] }), '00209116': sq({ '00200037': x['00200037'] }) })) };
    for (const tag of ['00200032', '00200037', '00280030', '00180050', '00201041']) delete image[tag];
    change?.(image, rows);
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

const enhanced: [string, Frames, string | undefined][] = [
  ['all its frames', all => all, undefined],
  ['missing frames', withGap, 'planes and 3D would show'],
  ['two frames at each position', twice, 'can’t be turned into a volume'],
  ['missing frames and two at each position', all => twice(withGap(all)), 'can’t be turned into a volume'],
  ['one frame at another angle', turned(i => (i === 5 ? 1 : 0)), 'can’t be turned into a volume'],
  ['missing frames and one at another angle', all => turned(i => (i === 5 ? 1 : 0))(withGap(all)), 'can’t be turned into a volume'],
  ['frames in three directions', all => turned(i => i % 3)(all.slice(0, 9)), 'can’t be turned into a volume'],
];
for (const [name, frames, reason] of enhanced) {
  test(`safety: an enhanced image with ${name} is ${reason ? 'not ' : ''}built into a volume`, async ({ page }) => {
    await asOneImage(page, frames);
    await page.goto(`/reading?StudyInstanceUIDs=${ct}&hangingProtocolId=mpr`);
    const volumes = () => page.evaluate(() => ((window as any).cornerstone?.getEnabledElements() ?? []).filter((e: any) => e.viewport.type !== 'stack' && e.viewport.getActors().length).length);
    if (reason) {
      await page.locator('.lw-film').first().dblclick();
      await expect(page.locator('body')).toContainText(reason);
      await page.waitForTimeout(4000);
      expect(await volumes()).toBe(0);
    } else {
      await expect.poll(volumes, { timeout: 30_000 }).toBeGreaterThan(0);
      expect(await page.evaluate(() => (window as any).cornerstone.cache.getVolumes()[0].spacing[2])).toBeCloseTo(2.5, 2);
    }
  });
}

/** The CT as reconstructed SPECT: one position for the image, and the slice of each frame. */
const asSpect = (type: string) => (image: any, rows: any[]) => {
  for (const tag of ['52009229', '52009230']) delete image[tag];
  const places = [...new Set(rows.map(z))].sort((a, b) => a - b);
  image['00080060'] = { vr: 'CS', Value: ['NM'] };
  image['00080016'] = { vr: 'UI', Value: ['1.2.840.10008.5.1.4.1.1.20'] };
  image['00080008'] = { vr: 'CS', Value: ['ORIGINAL', 'PRIMARY', type, 'EMISSION'] };
  image['00280030'] = rows[0]['00280030'];
  image['00180050'] = image['00180088'] = { vr: 'DS', Value: [2.5] };
  image['00540080'] = { vr: 'US', Value: rows.map(r => places.indexOf(z(r)) + 1) };
  if (/GATED/.test(type)) {
    image['00540070'] = { vr: 'US', Value: rows.map((_, i) => Math.floor(i / places.length) + 1) };
    image['00540071'] = { vr: 'US', Value: [rows.length / places.length] };
  }
  image['00540022'] = { vr: 'SQ', Value: [{ '00200032': rows[0]['00200032'], '00200037': rows[0]['00200037'] }] };
};
for (const [type, frames, volume] of [
  ['RECON TOMO', all => all.slice(0, 40), true],
  ['RECON GATED TOMO', all => [...all.slice(0, 40), ...all.slice(0, 40)], false],
] as [string, Frames, boolean][]) {
  test(`safety: SPECT of type ${type} is ${volume ? '' : 'not '}built into a volume`, async ({ page }) => {
    await asOneImage(page, frames, asSpect(type));
    await page.goto(`/reading?StudyInstanceUIDs=${ct}&hangingProtocolId=mpr`);
    const volumes = () => page.evaluate(() => (window as any).cornerstone?.cache.getVolumes().map((v: any) => [v.dimensions[2], Math.round(v.spacing[2] * 100) / 100, v.imageIds.length]) ?? []);
    if (volume) return void (await expect.poll(volumes, { timeout: 30_000 }).toEqual([[40, 2.5, 40]]));
    await page.locator('.lw-film').first().dblclick();
    await expect(page.locator('body')).toContainText('can’t be turned into a volume');
    await page.waitForTimeout(4000);
    expect(await volumes()).toEqual([]);
    // Read as images, it shares no space with other series: its place there would be false.
    await page.goto(`/reading?StudyInstanceUIDs=${ct}`);
    await expect
      .poll(() => page.evaluate(() => { const [e] = (window as any).cornerstone?.getEnabledElements() ?? []; return e?.viewport.getCurrentImageId?.() ? e.viewport.getFrameOfReferenceUID() : ''; }), { timeout: 30_000 })
              // Its own, so that two such images do not share one either.
        .toMatch(/^[\d.]+\.unplaced$/);
    const [space, sop, original] = await page.evaluate(() => {
      const cs = (window as any).cornerstone;
      const { viewport } = cs.getEnabledElements()[0];
      const image = cs.metaData.get('instance', viewport.getCurrentImageId());
      return [viewport.getFrameOfReferenceUID(), image.SOPInstanceUID, image.FrameOfReferenceUID];
    });
    expect(space).toBe(`${sop}.unplaced`);
    expect(original).toBeTruthy();
    expect(original).not.toContain('unplaced');
  });
}

test('safety: a key image of a file of many frames names its frame and opens it; no control names a gate', async ({ page }) => {
  await asOneImage(page, all => [...all.slice(0, 40), ...all.slice(0, 40)], asSpect('RECON GATED TOMO'));
  await page.goto(`/reading?StudyInstanceUIDs=${ct}`);
  const pane = page.locator('[data-cy=viewport-pane]').first();
  await expect(pane).toContainText('1 / 80', { timeout: 30_000 });
  const go = (i: number) => page.evaluate(n => (window as any).cornerstone.getEnabledElements()[0].viewport.setImageIdIndex(n), i);
  await go(45);
  await expect(pane).toContainText('46 / 80');
  await expect(page.locator('body')).not.toContainText(/TimeSlotVector/);
  await page.locator('.lw-panes').focus();
  await page.keyboard.press('k');
  await expect(page.locator('[data-cy=leniewer-key-image-badge]')).toBeVisible();
  await go(79);
  await expect(pane).toContainText('80 / 80');
  await openCard(page, 'keyImages');
  const entry = page.locator('[data-cy=leniewer-key-image-entry]');
  await expect(entry).toContainText('frame 46');
  await entry.click();
  await expect(pane).toContainText('46 / 80');
  await expect(page.locator('[data-cy=leniewer-key-image-badge]')).toBeVisible();
});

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

for (const name of ['3D', 'planes'])
  test(`safety: a film opened in an enlarged pane after ${name} carries no plane name and has the usual tools`, async ({ page }) => {
    const { LENIEWER_MR_STUDY: mr, LENIEWER_CR_STUDY: cr } = process.env;
    test.skip(!mr || !cr, 'Set LENIEWER_MR_STUDY and LENIEWER_CR_STUDY');
    await page.goto(`/reading?StudyInstanceUIDs=${mr},${cr}`);
    await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, { timeout: 60_000 });
    if (name === '3D') await page.locator('[data-dock="3d"]').click();
    else await pick(page, 'leniewer.mpr');
    await expect(page.locator('[data-part=plane]').first()).toBeVisible({ timeout: 30_000 });
    await setLayout(page, '2x2');
    const pane = page.locator('[data-cy=viewport-pane]');
    await expect(pane).toHaveCount(4);
    await page.waitForTimeout(1500);
    const box = (await pane.first().boundingBox())!;
    await page.mouse.dblclick(box.x + box.width / 2, box.y + box.height / 2);
    await expect(pane).toHaveCount(1);
    await page.locator('.lw-film', { hasText: 'Chest PA' }).first().dblclick();
    await expect(pane).toContainText('Synthetic, Chest', { timeout: 20_000 });
    await expect(page.locator('[data-part=plane]')).toHaveCount(0);
    const group = await page.evaluate(() => { const s = (window as any).services; return s.toolGroupService.getToolGroupForViewport(s.viewportGridService.getActiveViewportId())?.id; });
    expect(group).toBe('default');
  });
