import { expect, Page, test } from '@playwright/test';
import { openCard, pick } from './dock';

/** The probe writes the value of the pixel under it, whatever image it lies on. */
const study = process.env.LENIEWER_FINDINGS_STUDY;
test.skip(!study, 'Set LENIEWER_FINDINGS_STUDY (tests/fixtures/generate_findings.py)');

async function open(page: Page, series: string) {
  await page.goto(`/reading?StudyInstanceUIDs=${study}`);
  await page.waitForFunction(() => (window as any).cornerstone?.getEnabledElements()[0]?.viewport.getCurrentImageId?.(), null, { timeout: 30_000 });
  await page.evaluate(modality => {
    const { services } = window as any;
    const ds = services.displaySetService.getActiveDisplaySets().find((d: any) => d.Modality === modality);
    services.viewportGridService.setDisplaySetsForViewports([{ viewportId: services.viewportGridService.getActiveViewportId(), displaySetInstanceUIDs: [ds.displaySetInstanceUID] }]);
  }, series);
  await page.waitForTimeout(1500);
}
const goTo = async (page: Page, image: number, pane = 0) => {
  await page.evaluate(({ image, pane }) => (window as any).cornerstone.getEnabledElements()[pane].viewport.setImageIdIndex(image), { image, pane });
  await page.waitForTimeout(500);
};
/** The pixel under a point of the page, read from the image itself. */
const pixel = (page: Page, at: { x: number; y: number }, pane = 0) =>
  page.evaluate(({ at, pane }) => {
    const { cornerstone } = window as any;
    const { viewport } = cornerstone.getEnabledElements()[pane];
    const { left, top } = viewport.element.getBoundingClientRect();
    const world = viewport.canvasToWorld([at.x - left, at.y - top]);
    const imageId = viewport.getCurrentImageId();
    const [x, y] = cornerstone.utilities.worldToImageCoords(imageId, world).map(Math.floor); // counted from the edge of the first pixel
    const image = cornerstone.cache.getImage(imageId);
    return { x, y, value: image.getPixelData()[y * image.columns + x] };
  }, { at, pane });
const lines = (page: Page, pane = 0) => page.locator('[data-cy=viewport-pane]').nth(pane).locator('svg text').evaluateAll(all => all.map(t => [...t.children].map(c => c.textContent).join(' ')));
const spot = async (page: Page, fx: number, fy: number, pane = 0) => {
  const b = (await page.locator('[data-viewportid]').nth(pane).boundingBox())!;
  return { x: Math.round(b.x + b.width * fx), y: Math.round(b.y + b.height * fy) };
};

/** Where a pixel of the image lies on the page. */
const placeOf = (page: Page, x: number, y: number) =>
  page.evaluate(({ x, y }) => {
    const { cornerstone } = window as any;
    const { viewport } = cornerstone.getEnabledElements()[0];
    const { left, top } = viewport.element.getBoundingClientRect();
    const [cx, cy] = viewport.worldToCanvas(cornerstone.utilities.imageToWorldCoords(viewport.getCurrentImageId(), [x + 0.5, y + 0.5]));
    return { x: Math.round(left + cx), y: Math.round(top + cy) };
  }, { x, y });

for (const series of ['CT', 'XA'])
  test(`${series}: the value on the first, a middle and the last image is that of the pixel, also after a move, and in the list`, async ({ page }) => {
    await open(page, series);
    const last = await page.evaluate(() => (window as any).cornerstone.getEnabledElements()[0].viewport.getImageIds().length - 1);
    await pick(page, 'Probe');
    const written: string[] = [];
    for (const image of [0, Math.floor(last / 2), last]) {
      await goTo(page, image);
      const from = await placeOf(page, 40 + image, 84); // the lesion, on this image only
      await page.mouse.click(from.x, from.y);
      const expected = async (at: { x: number; y: number }) => {
        const p = await pixel(page, at);
        return new RegExp(`^\\(${p.x}, ${p.y}, ${image}\\) ${p.value}\\b`);
      };
      await expect.poll(() => lines(page).then(l => l.join('|')), { message: `image ${image + 1}` }).toMatch(await expected(from));
      const to = await placeOf(page, 8 + 2 * written.length, 110 - written.length); // air
      await page.waitForTimeout(500);
      await page.mouse.move(from.x, from.y);
      await page.mouse.down();
      await page.mouse.move(to.x, to.y, { steps: 6 });
      await page.mouse.up();
      await expect.poll(() => lines(page).then(l => l.join('|')), { message: `image ${image + 1}, moved` }).toMatch(await expected(to));
      written.push(String((await pixel(page, to)).value));
      expect(written.at(-1)).toBe(series === 'CT' ? '-1000' : '0');
    }
    await openCard(page, 'findings');
    const rows = page.locator('[data-cy=lw-inspector]');
    for (const value of written) await expect(rows).toContainText(value);
    expect(await rows.innerText()).not.toMatch(/undefined|null|NaN/);
  });

test('two panes on different images of one series: each probe names its own image', async ({ page }) => {
  await open(page, 'CT');
  await page.evaluate(async () => {
    const { commandsManager, services } = window as any;
    commandsManager.run('setViewportGridLayout', { numRows: 1, numCols: 2 });
    await new Promise(r => setTimeout(r, 800));
    const { viewports } = services.viewportGridService.getState();
    const [first, second] = [...viewports.values()];
    services.viewportGridService.setDisplaySetsForViewports([{ viewportId: second.viewportId, displaySetInstanceUIDs: first.displaySetInstanceUIDs }]);
  });
  await page.waitForTimeout(1500);
  await goTo(page, 3, 0);
  await goTo(page, 8, 1);
  await pick(page, 'Probe');
  const at = await spot(page, 0.5, 0.5, 1);
  await page.mouse.click(at.x, at.y);
  if (!(await lines(page, 1)).length) await page.mouse.click(at.x, at.y); // the first press makes the pane the active one
  const p = await pixel(page, at, 1);
  await expect.poll(() => lines(page, 1).then(l => l.join('|'))).toMatch(new RegExp(`^\\(${p.x}, ${p.y}, 8\\) ${p.value}\\b`));
});

test('on a plane the value is that of the volume', async ({ page }) => {
  await open(page, 'CT');
  await pick(page, 'leniewer.mpr');
  await expect(page.locator('[data-viewportid]')).toHaveCount(3, { timeout: 30_000 });
  await page.waitForTimeout(2500);
  await pick(page, 'Probe');
  const at = await spot(page, 0.45, 0.5, 1);
  await page.mouse.click(at.x, at.y);
  await page.waitForTimeout(500);
  if (!(await lines(page, 1)).length) await page.mouse.click(at.x, at.y);
  const value = await page.evaluate(({ x, y }) => {
    const { cornerstone } = window as any;
    const { viewport } = cornerstone.getEnabledElements().find((e: any) => document.querySelectorAll('[data-viewportid]')[1].contains(e.viewport.element) || e.viewport.element === document.querySelectorAll('[data-viewportid]')[1]);
    const { left, top } = viewport.element.getBoundingClientRect();
    const { imageData, voxelManager } = cornerstone.cache.getVolume(viewport.getVolumeId());
    return voxelManager.getAtIJKPoint(cornerstone.utilities.transformWorldToIndex(imageData, viewport.canvasToWorld([x - left, y - top])).map(Math.round));
  }, at);
  await expect.poll(() => lines(page, 1).then(l => l.join('|'))).toMatch(new RegExp(`^\\(\\d+, \\d+, \\d+\\) ${value}\\b`));
});
