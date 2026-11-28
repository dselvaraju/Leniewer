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

/** Cold loads per run: each in a fresh browser context (empty cache). */
const SAMPLES = Number(process.env.PERF_SAMPLES ?? 3);
const median = (xs: number[]) => {
  const v = [...xs].sort((a, b) => a - b);
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};

async function coldLoad(browser, baseURL: string | undefined): Promise<Perf & { firstImageMs: number }> {
  const context = await browser.newContext({ baseURL, viewport: { width: 1920, height: 1080 } });
  const page = await context.newPage();
  try {
    await page.goto(`/reading?StudyInstanceUIDs=${current},${prior}`);
    // Current vs prior hanging protocol: two viewports side by side
    await expect(page.locator('[data-viewportid]')).toHaveCount(2, { timeout: 30_000 });
    await page.waitForFunction(() => (window as any).__LENIEWER_PERF__?.firstImageMs ?? null, null, {
      timeout: 30_000,
    });
    if (expectedImages > 0) {
      await page.waitForFunction(
        n => ((window as any).__LENIEWER_PERF__?.imagesLoaded ?? 0) >= n,
        expectedImages,
        { timeout: 60_000 }
      );
    }
    return await page.evaluate(() => (window as any).__LENIEWER_PERF__);
  } finally {
    await context.close();
  }
}

// One cold sample on a shared CI runner swings by more than a second, so the
// gate asserts the median of several cold loads against the same budget.
test('CT current vs prior opens within budget (median of cold loads)', async ({ browser, baseURL }) => {
  test.setTimeout(60_000 + SAMPLES * 90_000);
  const runs: Array<Perf & { firstImageMs: number }> = [];
  for (let i = 0; i < SAMPLES; i++) {
    const perf = await coldLoad(browser, baseURL);
    console.log(
      `sample ${i + 1}/${SAMPLES}: firstImageMs=${perf.firstImageMs} imagesLoaded=${perf.imagesLoaded} lastImageLoadedMs=${perf.lastImageLoadedMs}`
    );
    runs.push(perf);
  }
  const firstImageMs = median(runs.map(r => r.firstImageMs));
  const lastImageLoadedMs = median(runs.map(r => r.lastImageLoadedMs ?? Infinity));
  // Same summary line as before, so CI logs stay greppable
  console.log(
    `firstImageMs=${firstImageMs} imagesLoaded=${runs[runs.length - 1].imagesLoaded} lastImageLoadedMs=${lastImageLoadedMs} (median of ${SAMPLES})`
  );
  expect(firstImageMs).toBeLessThan(budgets.ctFirstImageMs);
  if (expectedImages > 0) {
    expect(lastImageLoadedMs).toBeLessThan(budgets.ctFullLoadMs);
  }
});
