import { expect, Page, test } from '@playwright/test';
import { pick, toolState } from './dock';

/** Defects of PET/CT fusion found in the final test round. */
const petct = process.env.LENIEWER_PETCT_STUDY;
test.skip(!petct, 'Set LENIEWER_PETCT_STUDY (a study with CT and PET on one frame of reference)');

async function fuse(page: Page) {
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, { timeout: 60_000 });
  await pick(page, 'leniewer.fusion');
  await expect(page.locator('.lw-fusion-chip').first()).toContainText('PT', { timeout: 30_000 });
  await page.waitForTimeout(2000);
}

/** Colour map and window of the base (0) or the fused layer (1). */
const layer = (page: Page, i: number) =>
  page.evaluate(n => {
    const vp = (window as any).cornerstone.getEnabledElements().find((e: any) => e.viewport.getActors().length > 1).viewport;
    const { colormap, voiRange } = vp.getProperties(vp.getActors()[n].referencedId);
    return { name: colormap?.name, ramp: colormap?.opacityMapping, voiRange };
  }, i);

test('safety: Reset on a fused pane leaves the CT grey', async ({ page }) => {
  await fuse(page);
  expect((await layer(page, 0)).name).toBe('Grayscale');
  await page.locator('.lw-panes').focus();
  await page.keyboard.press('Space');
  await page.waitForTimeout(2000);
  const ct = await layer(page, 0);
  expect(ct.name, 'colour map of the CT').toBe('Grayscale');
  expect(ct.ramp ?? null, 'no uptake ramp on the CT').toBeNull();
});

// The hot spot is at z -117.5; slices well above it are left out. With a wide gap the engine refuses a volume by itself.
for (const [from, to] of [[-80, -50], [-100, -40], [-100, -10]])
test(`safety: PET slices missing from the archive (z ${from} to ${to}) never move the uptake without a word`, async ({ page }) => {
  await page.route(/\/metadata/, async r => {
    const response = await r.fetch();
    const rows: any[] = await response.json();
    await r.fulfill({ response, json: rows.filter(x => !(x['00080060']?.Value?.[0] === 'PT' && x['00200032'].Value[2] > from && x['00200032'].Value[2] < to)) });
  });
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, { timeout: 60_000 });
  // Not fused at all, and the reason is given.
  const { on, off } = await toolState(page, 'leniewer.fusion');
  expect(on).toBe(false);
  expect(off).toContain('PET slices are missing');
  await page.evaluate(() => (window as any).commandsManager.runCommand('leniewerToggleFusion'));
  await expect(page.locator('[data-cy=lw-notice]').first()).toContainText('PET slices are missing');
  await expect(page.locator('.lw-fusion-chip')).toHaveCount(0);
});
