import { expect, Page, test } from '@playwright/test';
import { pick } from './dock';

/** PET over CT: no colour where there is no uptake, and the reader's colours stay. */
const petct = process.env.LENIEWER_PETCT_STUDY;
test.skip(!petct, 'Set LENIEWER_PETCT_STUDY (a study with CT and PET on one frame of reference)');

const HOT = 40;

type Look = { tint: number; hottest: number; name?: string; opacity?: number; ramp?: { value: number; opacity: number }[]; upper?: number };

/** How strongly coloured the picture is: the usual pixel, and the strongest. */
const look = (page: Page): Promise<Look> =>
  page.evaluate(() => {
    const vp = (window as any).cornerstone.getEnabledElements().find((e: any) => e.viewport.getActors().length > 1)?.viewport;
    if (!vp) return { tint: -1, hottest: -1 };
    const canvas: HTMLCanvasElement = vp.getCanvas();
    const copy = document.createElement('canvas');
    copy.width = canvas.width;
    copy.height = canvas.height;
    const g = copy.getContext('2d')!;
    g.drawImage(canvas, 0, 0);
    const { data } = g.getImageData(0, 0, copy.width, copy.height);
    const tints: number[] = [];
    for (let i = 0; i < data.length; i += 16) {
      const max = Math.max(data[i], data[i + 1], data[i + 2]);
      tints.push(max - Math.min(data[i], data[i + 1], data[i + 2]));
    }
    tints.sort((a, b) => a - b);
    const p = vp.getProperties(vp.getActors()[1].referencedId);
    return {
      tint: tints[Math.floor(tints.length / 2)],
      hottest: tints[tints.length - 1],
      name: p.colormap?.name,
      opacity: p.colormap?.opacity,
      ramp: p.colormap?.opacityMapping,
      upper: p.voiRange?.upper,
    };
  });

test.beforeEach(async ({ page }) => {
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, { timeout: 60_000 });
  await pick(page, 'leniewer.fusion');
  await expect(page.locator('.lw-fusion-chip').first()).toContainText('PT', { timeout: 30_000 });
});

const setPetWindow = (page: Page, lower: number, upper: number) =>
  page.evaluate(
    range => {
      const vp = (window as any).cornerstone.getEnabledElements().find((e: any) => e.viewport.getActors().length > 1).viewport;
      vp.setProperties({ voiRange: range }, vp.getActors()[1].referencedId);
      vp.render();
    },
    { lower, upper }
  );

/** Scrolls to a slice through the hot spot. */
async function toHotSpot(page: Page) {
  // This map ends in white: a wider window keeps the hot spot orange.
  await setPetWindow(page, 0, 10);
  await page.locator('.lw-pane, [data-cy=viewport-pane]').first().hover();
  for (let i = 0; i < 80; i++) {
    if ((await look(page)).hottest > HOT) return;
    await page.mouse.wheel(0, 100);
    await page.waitForTimeout(150);
  }
  throw new Error('No slice shows the hot spot in colour');
}

test('a fused PET colours the hot spot and leaves the rest of the CT grey', async ({ page }) => {
  await toHotSpot(page);
  const seen = await look(page);
  expect(seen.tint, 'no veil over tissue without uptake').toBeLessThanOrEqual(12);
  expect(seen.name).toBe('hot_iron');
  expect(seen.opacity).toBeCloseTo(0.6);
  await expect(page.locator('.lw-fusion-chip').first()).toContainText('60%');
  // The slice number still counts the CT's slices.
  const [, at, of] = (await page.locator('[data-cy=viewport-pane]').first().innerText()).match(/(\d+) \/ (\d+)/)!;
  expect(Number(at)).toBeLessThanOrEqual(Number(of));
});

test('every colour map leaves tissue without uptake grey, and the blend is kept', async ({ page }) => {
  await toHotSpot(page);
  const chip = page.locator('.lw-fusion-chip').first();
  await chip.click();
  await page.locator('[data-cy=lw-fusion-opacity]').fill('40');
  await page.keyboard.press('Escape');
  for (const label of ['Rainbow', 'Black body', 'Grayscale', 'Blue to white']) {
    await chip.click();
    await page.getByRole('menuitemcheckbox', { name: label }).click();
    await expect.poll(async () => (await look(page)).opacity, { message: label }).toBeCloseTo(0.4);
    expect((await look(page)).tint, label).toBeLessThanOrEqual(12);
    await expect(chip).toContainText('40%');
  }
});

test('the ramp follows the PET window, and the chosen colours stay when the engine mounts the layer again', async ({ page }) => {
  const chip = page.locator('.lw-fusion-chip').first();
  await chip.click();
  await page.getByRole('menuitemcheckbox', { name: 'Black body' }).click();
  await setPetWindow(page, 0, 10);
  await expect.poll(async () => (await look(page)).ramp?.map(p => p.value)).toEqual([0, 4, 10]);
  // The engine stamping its own colours again, as it does when it mounts a layer.
  await page.evaluate(() => {
    const vp = (window as any).cornerstone.getEnabledElements().find((e: any) => e.viewport.getActors().length > 1).viewport;
    vp.setProperties({ colormap: { name: 'hsv', opacity: 0.9 } }, vp.getActors()[1].referencedId);
    vp.render();
  });
  await expect.poll(async () => (await look(page)).name).toBe('Black-Body Radiation');
  await expect.poll(async () => (await look(page)).opacity).toBeCloseTo(0.6);
});

test('the blend in the chip is the blend on the image, also after MIP was on', async ({ page }) => {
  // Everything above the window's top is white in this map.
  await setPetWindow(page, -1, 0.0001);
  const chip = page.locator('.lw-fusion-chip').first();
  const middle = () =>
    page.evaluate(() => {
      const vp = (window as any).cornerstone.getEnabledElements().find((e: any) => e.viewport.getActors().length > 1).viewport;
      const canvas: HTMLCanvasElement = vp.getCanvas();
      const copy = document.createElement('canvas');
      copy.width = canvas.width;
      copy.height = canvas.height;
      const g = copy.getContext('2d')!;
      g.drawImage(canvas, 0, 0);
      return g.getImageData(Math.round(canvas.width / 2), Math.round(canvas.height * 0.42), 1, 1).data[0];
    });
  const blend = async (percent: number) => {
    await chip.click();
    await page.locator('[data-cy=lw-fusion-opacity]').fill(String(percent));
    await page.keyboard.press('Escape');
    await expect.poll(async () => (await look(page)).opacity).toBeCloseTo(percent / 100);
    // A slow machine can still show the picture before: wait for one drawn with this blend.
    await page.evaluate(() => {
      const vp = (window as any).cornerstone.getEnabledElements().find((e: any) => e.viewport.getActors().length > 1).viewport;
      return new Promise(resolve => {
        vp.element.addEventListener('CORNERSTONE_IMAGE_RENDERED', resolve, { once: true });
        vp.render();
      });
    });
    await page.waitForTimeout(500);
    return middle();
  };
  const check = async () => {
    const ct = await blend(0);
    for (const percent of [30, 60, 90]) {
      const share = ((await blend(percent)) - ct) / (255 - ct);
      expect(Math.abs(share - percent / 100), `${percent}% paints ${Math.round(share * 100)}%`).toBeLessThan(0.05);
    }
  };
  await check();
  await page.locator('[data-cy=viewport-pane]').first().hover();
  for (let i = 0; i < 5; i++) await page.mouse.wheel(0, 100);
  await check();
  await pick(page, 'leniewer.mip');
  await page.waitForTimeout(1000);
  await pick(page, 'leniewer.mip');
  await page.waitForTimeout(1000);
  await check();
});

test('the top of the PET window can be moved, and each layer’s window is named', async ({ page }) => {
  const text = page.locator('[data-cy=viewport-pane]').first().locator('[data-part=wl]');
  await expect(text).toHaveText(/^CT W \d+ L -?\d+ · PT SUV 0 to 5$/);
  await page.locator('.lw-fusion-chip').first().click();
  await page.locator('[data-cy=lw-fusion-top]').fill('10');
  await page.keyboard.press('Escape');
  await expect(text).toHaveText(/PT SUV 0 to 10$/);
  expect((await look(page)).ramp?.map(p => p.value)).toEqual([0, 4, 10]);
  // A preset changes the CT only, and says so.
  await page.locator('.lw-panes').focus();
  await page.keyboard.press('2');
  await expect(text).toHaveText(/^CT W 1500 L -600 · PT SUV 0 to 10$/);
});
