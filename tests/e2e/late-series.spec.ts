import { expect, Page, test } from '@playwright/test';
import { openCard, pick } from './dock';

/** What is drawn in a pane belongs to the series it names, also when images come late. */
const petct = process.env.LENIEWER_PETCT_STUDY;
test.skip(!petct, 'Set LENIEWER_PETCT_STUDY');

/** The first pane as it is drawn, not as the engine says. */
const drawn = (page: Page) => page.evaluate(() => {
  const e = (window as any).cornerstone.getEnabledElements()[0].viewport;
  const { width, height } = e.canvas;
  const data = e.canvas.getContext('2d').getImageData(0, 0, width, height).data;
  const grid: number[] = [];
  for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) grid.push(data[4 * (Math.floor(((y + 0.5) * height) / 24) * width + Math.floor(((x + 0.5) * width) / 24))]);
  return grid;
});
const farApart = (a: number[], b: number[]) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
const go = (page: Page, i: number) => page.evaluate(n => (window as any).cornerstone.getEnabledElements()[0].viewport.setImageIdIndex(n), i);
const window_ = (page: Page) => page.locator('[data-cy=viewport-pane] [data-part=wl]').first();
const number = (page: Page) => page.locator('[data-cy=viewport-pane] [data-part=n]').first();
const modality = (page: Page) => page.evaluate(() => {
  const { viewportGridService: g, displaySetService: d } = (window as any).services;
  return d.getDisplaySetByUID(g.getDisplaySetsUIDsForViewport(g.getActiveViewportId())[0]).Modality;
});
const other = (page: Page) => page.locator('.lw-film:not([data-shown=true])').first();

async function onePane(page: Page) {
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await page.waitForFunction(() => (window as any).cornerstone?.getEnabledElements()[0]?.viewport.getCurrentImageId?.(), null, { timeout: 30_000 });
  await page.evaluate(() => (window as any).commandsManager.runCommand('setViewportGridLayout', { numRows: 1, numCols: 1 }));
  await page.waitForTimeout(1500);
  if ((await modality(page)) !== 'CT') await other(page).dblclick();
  await expect.poll(() => modality(page)).toBe('CT');
  await page.waitForTimeout(1500);
}

/** The PET is in memory, the CT is not and comes late. */
async function slowCt(page: Page) {
  await page.evaluate(() => {
    const { cache } = (window as any).cornerstone;
    const { displaySetService } = (window as any).services;
    const ct = displaySetService.getActiveDisplaySets().find((d: any) => d.Modality === 'CT');
    ct.instances.forEach((i: any) => cache.getImageLoadObject(i.imageId) && cache.removeImageLoadObject(i.imageId, { force: true }));
  });
  await page.route(/\/frames\//, async r => {
    await new Promise(f => setTimeout(f, 2500));
    await r.continue();
  });
}

test('safety: a late image of the series before is not drawn over a key image', async ({ page }) => {
  await onePane(page);
  const flag = async (i: number) => {
    await go(page, i);
    await page.waitForTimeout(500);
    await page.locator('.lw-panes').focus();
    await page.keyboard.press('k');
    await expect(page.locator('[data-cy=leniewer-key-image-badge]')).toBeVisible();
  };
  await flag(10);
  await other(page).dblclick();
  await expect.poll(() => modality(page)).toBe('PT');
  await page.waitForTimeout(1500);
  await flag(40);
  const pet = await drawn(page);
  const suv = await window_(page).innerText();
  await openCard(page, 'keyImages');
  await page.waitForTimeout(500);
  const petBeside = await drawn(page);
  await slowCt(page);
  const entry = page.locator('[data-cy=leniewer-key-image-entry]');
  await entry.nth(0).click();
  await page.waitForTimeout(500);
  await entry.nth(1).click();
  await page.waitForTimeout(6000);
  expect(await modality(page)).toBe('PT');
  await expect(number(page)).toHaveText(/^41 \//);
  await expect(window_(page)).toHaveText(suv);
  expect(farApart(await drawn(page), petBeside), 'the PET image flagged is the one drawn').toBeLessThan(8);
  expect(pet.some(v => v > 0)).toBe(true);
});

test('safety: a series opened before does not leave its picture, window or zoom on the next', async ({ page }) => {
  await onePane(page);
  await other(page).dblclick();
  await expect.poll(() => modality(page)).toBe('PT');
  await page.waitForTimeout(1500);
  const pet = await drawn(page);
  const suv = await window_(page).innerText();
  await other(page).dblclick();
  await expect.poll(() => modality(page)).toBe('CT');
  await page.waitForTimeout(1500);
  await page.evaluate(() => {
    const v = (window as any).cornerstone.getEnabledElements()[0].viewport;
    v.setProperties({ voiRange: { lower: -560, upper: 239 } });
    v.setZoom(2.5);
    v.render();
  });
  await page.waitForTimeout(500);
  await other(page).dblclick();
  await expect.poll(() => modality(page)).toBe('PT');
  await page.waitForTimeout(1500);
  await slowCt(page);
  await other(page).dblclick();
  await page.waitForTimeout(600);
  await other(page).dblclick();
  await page.waitForTimeout(5000);
  expect(await modality(page)).toBe('PT');
  await expect(window_(page)).toHaveText(suv);
  expect(farApart(await drawn(page), pet), 'the PET is drawn as before').toBeLessThan(8);
});

test('safety: the image number is that of the image drawn after fusion and MIP', async ({ page }) => {
  await onePane(page);
  await go(page, 60);
  await expect(number(page)).toHaveText(/^61 \//);
  const slice = () => page.evaluate(() => (window as any).cornerstone.getEnabledElements()[0].viewport.getSliceIndex());
  for (const mode of ['leniewer.fusion', 'leniewer.fusion', 'leniewer.mip', 'leniewer.mip']) {
    await pick(page, mode);
    await page.waitForTimeout(2500);
    expect(await slice()).toBe(60);
    await expect(number(page)).toHaveText(/^61 \//);
  }
  await page.locator('.lw-panes').focus();
  await page.keyboard.press('ArrowDown');
  await expect(number(page)).toHaveText(/^62 \//);
});
