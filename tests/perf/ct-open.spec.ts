import { expect, test } from '@playwright/test';
import { budgets } from './budgets';

type Perf = {
  firstImageMs: number | null;
  imagesLoaded: number;
  lastImageLoadedMs: number | null;
};
type Sample = { firstImageMs: number; lastImageLoadedMs: number; imagesLoaded: number };

const current = process.env.LENIEWER_CURRENT_STUDY;
const prior = process.env.LENIEWER_PRIOR_STUDY;
const expectedImages = Number(process.env.LENIEWER_EXPECTED_IMAGES ?? 0);

/** Cold loads per build: each in a fresh browser context (empty cache). */
const SAMPLES = Number(process.env.PERF_SAMPLES ?? 3);
/**
 * Modes:
 *  - default (local): median against the absolute budgets in budgets.ts.
 *  - PERF_BASELINE_URL set (CI on a PR): the same study is opened alternately on
 *    the baseline build (main) and on this build, so runner drift hits both
 *    equally. Fails if this build's median first image is more than
 *    PERF_MAX_REGRESSION (20 %) and PERF_MIN_REGRESSION_MS (150 ms) above the
 *    baseline's, or its median full load more than PERF_MAX_FULL_REGRESSION
 *    (25 %) and PERF_MIN_FULL_REGRESSION_MS (1500 ms) above.
 *  - PERF_RECORD_ONLY=1 (CI on main): log the numbers, assert nothing.
 */
const baselineURL = process.env.PERF_BASELINE_URL;
const recordOnly = process.env.PERF_RECORD_ONLY === '1';
const maxRegression = Number(process.env.PERF_MAX_REGRESSION ?? 0.2);
/** Differences smaller than this never fail: 20 % of a 450 ms load is timer noise. */
const minRegressionMs = Number(process.env.PERF_MIN_REGRESSION_MS ?? 150);
/** Full load is network- and decode-bound and noisier on shared runners (±15 % with 3 samples). */
const maxFullRegression = Number(process.env.PERF_MAX_FULL_REGRESSION ?? 0.25);
const minFullRegressionMs = Number(process.env.PERF_MIN_FULL_REGRESSION_MS ?? 1500);

test.skip(!current || !prior, 'Set LENIEWER_CURRENT_STUDY and LENIEWER_PRIOR_STUDY');

const median = (xs: number[]) => {
  const v = [...xs].sort((a, b) => a - b);
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};

/** What happened up to the first image, in ms from opening the study: long tasks, and requests by kind. */
function steps(): string {
  const { modeEnteredAt, firstImageMs } = (window as any).__LENIEWER_PERF__;
  const at = (t: number) => Math.round(t - modeEnteredAt);
  const until = modeEnteredAt + firstImageMs + 50;
  const kinds = new Map<string, string[]>();
  for (const e of performance.getEntriesByType('resource') as PerformanceResourceTiming[]) {
    if (e.responseEnd < modeEnteredAt - 100 || e.startTime > until) continue;
    const kind = ['/metadata', '/frames', '/studies', '.woff2', '.js', '.css'].find(k => e.name.includes(k)) ?? 'other';
    kinds.set(kind, [...(kinds.get(kind) ?? []), `${at(e.startTime)}-${at(e.responseEnd)}`]);
  }
  const long = ((window as any).__LONG__ ?? []).filter(([start]: number[]) => start > modeEnteredAt - 100 && start < until);
  return `first ${firstImageMs}; ${[...kinds].map(([k, v]) => `${k} ${v.slice(0, 8).join(' ')}`).join('; ')}; long tasks ${long.map(([s, d]: number[]) => `${at(s)}+${d}`).join(' ')}`;
}

async function coldLoad(browser, baseURL: string | undefined): Promise<Sample> {
  const context = await browser.newContext({ baseURL, viewport: { width: 1920, height: 1080 } });
  const page = await context.newPage();
  await page.addInitScript(() => {
    const long: number[][] = ((window as any).__LONG__ = []);
    new PerformanceObserver(l => l.getEntries().forEach(e => long.push([e.startTime, Math.round(e.duration)]))).observe({ type: 'longtask', buffered: true });
  });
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
    const p: Perf = await page.evaluate(() => (window as any).__LENIEWER_PERF__);
    console.log(`${baseURL ?? 'this build'}: ${await page.evaluate(steps)}`);
    return {
      firstImageMs: p.firstImageMs ?? Infinity,
      lastImageLoadedMs: p.lastImageLoadedMs ?? Infinity,
      imagesLoaded: p.imagesLoaded,
    };
  } finally {
    await context.close();
  }
}

function summarise(label: string, runs: Sample[]) {
  const first = median(runs.map(r => r.firstImageMs));
  const full = median(runs.map(r => r.lastImageLoadedMs));
  console.log(
    `${label}: samples firstImageMs=[${runs.map(r => r.firstImageMs).join(', ')}] ` +
      `lastImageLoadedMs=[${runs.map(r => r.lastImageLoadedMs).join(', ')}]`
  );
  return { first, full, imagesLoaded: runs[runs.length - 1].imagesLoaded };
}

test('CT current vs prior opens within budget (median of cold loads)', async ({ browser, baseURL }) => {
  const builds = baselineURL ? 2 : 1;
  test.setTimeout(60_000 + SAMPLES * builds * 90_000);

  const pr: Sample[] = [];
  const base: Sample[] = [];
  for (let i = 0; i < SAMPLES; i++) {
    // Alternate which build goes first so neither always gets the warmer slot.
    if (baselineURL && i % 2 === 0) base.push(await coldLoad(browser, baselineURL));
    pr.push(await coldLoad(browser, baseURL));
    if (baselineURL && i % 2 === 1) base.push(await coldLoad(browser, baselineURL));
  }

  const mine = summarise('this build', pr);
  // Same summary line as before, so CI logs stay greppable
  console.log(
    `firstImageMs=${mine.first} imagesLoaded=${mine.imagesLoaded} lastImageLoadedMs=${mine.full} (median of ${SAMPLES})`
  );

  if (recordOnly) return;

  if (baselineURL) {
    const ref = summarise('baseline (main)', base);
    const firstLimit = Math.round(Math.max(ref.first * (1 + maxRegression), ref.first + minRegressionMs));
    const fullLimit = Math.round(Math.max(ref.full * (1 + maxFullRegression), ref.full + minFullRegressionMs));
    console.log(
      `baseline firstImageMs=${ref.first} lastImageLoadedMs=${ref.full}; limits: first image ${firstLimit} ms ` +
        `(+${maxRegression * 100}%, at least +${minRegressionMs} ms), full load ${fullLimit} ms ` +
        `(+${maxFullRegression * 100}%, at least +${minFullRegressionMs} ms)`
    );
    expect(mine.first, 'median first image vs main on the same runner').toBeLessThanOrEqual(firstLimit);
    if (expectedImages > 0) {
      expect(mine.full, 'median full load vs main on the same runner').toBeLessThanOrEqual(fullLimit);
    }
    return;
  }

  expect(mine.first).toBeLessThan(budgets.ctFirstImageMs);
  if (expectedImages > 0) {
    expect(mine.full).toBeLessThan(budgets.ctFullLoadMs);
  }
});
