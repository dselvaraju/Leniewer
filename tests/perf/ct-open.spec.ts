import { expect, test } from '@playwright/test';
import { budgets } from './budgets';

type Perf = {
  firstImageMs: number | null;
  imagesLoaded: number;
  lastImageLoadedMs: number | null;
};

const current = process.env.LENIEWER_CURRENT_STUDY;
const prior = process.env.LENIEWER_PRIOR_STUDY;
const expectedImages = Number(process.env.LENIEWER_EXPECTED_IMAGES ?? 0);

test.skip(!current || !prior, 'Set LENIEWER_CURRENT_STUDY and LENIEWER_PRIOR_STUDY');

test('CT current vs prior opens within budget', async ({ page }) => {
  await page.goto(`/reading?StudyInstanceUIDs=${current},${prior}`);

  // Current vs prior hanging protocol: two viewports side by side
  await expect(page.locator('[data-viewportid]')).toHaveCount(2, { timeout: 30_000 });

  const firstImage = await page.waitForFunction(
    () => (window as any).__LENIEWER_PERF__?.firstImageMs ?? null,
    null,
    { timeout: 30_000 }
  );
  const firstImageMs = (await firstImage.jsonValue()) as number;

  let perf: Perf | null = null;
  if (expectedImages > 0) {
    await page.waitForFunction(
      n => ((window as any).__LENIEWER_PERF__?.imagesLoaded ?? 0) >= n,
      expectedImages,
      { timeout: 60_000 }
    );
  }
  perf = await page.evaluate(() => (window as any).__LENIEWER_PERF__ as Perf);

  console.log(
    `firstImageMs=${firstImageMs} imagesLoaded=${perf.imagesLoaded} lastImageLoadedMs=${perf.lastImageLoadedMs}`
  );
  expect(firstImageMs).toBeLessThan(budgets.ctFirstImageMs);
  if (expectedImages > 0) {
    expect(perf.lastImageLoadedMs ?? Infinity).toBeLessThan(budgets.ctFullLoadMs);
  }
});
