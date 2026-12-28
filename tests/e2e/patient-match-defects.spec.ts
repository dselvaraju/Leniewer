import { expect, Page, test } from '@playwright/test';

/**
 * Defects found in the test of patient-match-and-order at ae0f33f. Each test
 * fails until its defect is fixed. The archive's answers are rewritten on the
 * way, so no fixture is needed beyond those of patient-match.spec.ts.
 */
const petct = process.env.LENIEWER_PETCT_STUDY;
const pair = (process.env.LENIEWER_MATCH_STUDIES ?? '')
  .split('/')
  .find(p => p.startsWith('1:'))
  ?.slice(2)
  .split(',');

test.use({ viewport: { width: 1440, height: 1000 } });

const ANN = { '00100010': { vr: 'PN', Value: [{ Alphabetic: 'One^Ann' }] }, '00100020': { vr: 'LO', Value: ['LENIEWER-PM-01'] }, '00100030': { vr: 'DA', Value: ['19700101'] }, '00100040': { vr: 'CS', Value: ['F'] } };
const BOB = { ...ANN, '00100010': { vr: 'PN', Value: [{ Alphabetic: 'Two^Bob' }] }, '00100030': { vr: 'DA', Value: ['19800101'] } };
const NOBODY = { ...ANN, '00100010': { vr: 'PN' }, '00100030': { vr: 'DA' } };

const modality = (row: any) => row['00080060']?.Value?.[0];
const header = (page: Page) => page.locator('[data-cy=leniewer-patient-banner]');
const tags = (page: Page) => page.locator('[data-cy=viewport-pane] [data-cy=lw-viewport-study-tag]');
const hung = (page: Page): Promise<(string | undefined)[]> =>
  page.evaluate(() => {
    const { viewportGridService, displaySetService } = (window as any).services ?? {};
    return [...(viewportGridService?.getState().viewports.values() ?? [])].map(
      (v: any) => displaySetService.getDisplaySetByUID(v.displaySetInstanceUIDs?.[0] ?? '')?.StudyInstanceUID
    );
  });

/** The PET/CT study, with other patient tags in the series of one modality. */
async function rewrite(page: Page, tagsOf: (row: any) => object) {
  await page.route(new RegExp(`/studies/${petct}/(series/[^/]+/)?metadata`), async r => {
    const response = await r.fetch();
    const rows: any[] = await response.json();
    await r.fulfill({ response, json: rows.map(row => ({ ...row, ...tagsOf(row) })) });
  });
}

test('safety: a study that holds two people is not shown under one name without a warning', async ({ page }) => {
  test.skip(!petct, 'Set LENIEWER_PETCT_STUDY');
  await rewrite(page, row => (modality(row) === 'PT' ? BOB : ANN));
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await expect(header(page)).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('[data-cy=lw-series-thumb]')).toHaveCount(2);
  await expect(header(page)).toContainText('More than one patient in this study');
});

for (const blank of ['CT', 'PT']) {
  test(`minor: the header has the name when only the ${blank} series leaves it out`, async ({ page }) => {
    test.skip(!petct, 'Set LENIEWER_PETCT_STUDY');
    await rewrite(page, row => (modality(row) === blank ? NOBODY : ANN));
    await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
    await expect(page.locator('[data-cy=lw-series-thumb]')).toHaveCount(2, { timeout: 30_000 });
    await expect(header(page)).toContainText('One, Ann');
  });
}

/**
 * A source that asks for each series by itself, as the demo's does. The PET
 * series of the other study fails at first; when it comes, on Retry, it is of
 * another patient.
 */
async function openWithLateStranger(page: Page, ...more: string[]) {
  let down = true;
  await page.route('**/app-config.js*', async r => {
    const response = await r.fetch();
    const body = (await response.text()).replace(/(imageRendering:\s*["']wadors["'])/, 'enableStudyLazyLoad:true,$1');
    await r.fulfill({ response, body });
  });
  await page.route(new RegExp(`/studies/${petct}/series/[^/]+/metadata`), async r => {
    const response = await r.fetch();
    const rows: any[] = await response.json();
    const late = modality(rows[0]) === 'PT';
    if (late && down) return r.fulfill({ status: 500, body: '' });
    const date = { '00080020': { vr: 'DA', Value: ['20260301'] } };
    await r.fulfill({ response, json: rows.map(row => ({ ...row, ...(late ? BOB : ANN), ...date })) });
  });
  await page.goto(`/reading?StudyInstanceUIDs=${[pair![0], petct, ...more].join(',')}`);
  await expect(tags(page)).toHaveText(['Current', 'Prior'], { timeout: 30_000 });
  expect(await hung(page)).toEqual([pair![0], petct]);
  return async () => {
    down = false;
    await page.locator('[data-cy=lw-study-missing-retry]').click();
    await expect(page.locator('[data-cy=lw-tray-different]')).toBeVisible({ timeout: 20_000 });
  };
}

const layout = async (page: Page, size: string) => {
  await page.locator('[data-cy=Layout]').click();
  await page.locator(`[data-cy=lw-grid-${size}]`).click();
};

test('major: a study found to be another patient’s does not come back with the layout', async ({ page }) => {
  test.skip(!petct || !pair, 'Set the fixture study UIDs');
  const retry = await openWithLateStranger(page);
  await layout(page, '1x1');
  await expect.poll(() => hung(page)).toEqual([pair![0]]);
  await retry();
  await layout(page, '1x2');
  await expect.poll(async () => (await hung(page)).length).toBe(2);
  expect(await hung(page)).not.toContain(petct);
});

test('major: nor on leaving MPR of the current study', async ({ page }) => {
  test.skip(!petct || !pair, 'Set the fixture study UIDs');
  const retry = await openWithLateStranger(page);
  await page.locator('[data-cy="leniewer.mpr"]').click();
  await expect.poll(() => hung(page), { timeout: 20_000 }).toEqual([pair![0], pair![0], pair![0]]);
  await retry();
  await page.locator('[data-cy="leniewer.mpr"]').click();
  await expect.poll(async () => (await hung(page)).length, { timeout: 20_000 }).toBeLessThan(3);
  expect(await hung(page)).not.toContain(petct);
});

test('major: the slot it leaves does not say that the other, real prior has no matching series', async ({ page }) => {
  test.skip(!petct || !pair, 'Set the fixture study UIDs');
  const retry = await openWithLateStranger(page, pair![1]);
  await retry();
  await expect(page.locator('[data-cy=lw-tray-prior]')).toBeVisible();
  await expect.poll(() => hung(page)).not.toContain(petct);
  // Filled by the prior that is left, or at least not denying it.
  await expect(page.locator('[data-cy=lw-empty-slot]', { hasText: 'No matching series in prior' })).toHaveCount(0);
});

test('minor: a printed report without a referring physician does not say "No name"', async ({ page }) => {
  test.skip(!pair, 'Set LENIEWER_MATCH_STUDIES');
  await page.goto(`/reading?StudyInstanceUIDs=${pair![0]}`);
  await expect(header(page)).toBeVisible({ timeout: 30_000 });
  await page.locator('[data-cy=report-btn]').click();
  await page.evaluate(() => ((window as any).__LENIEWER_NO_PRINT_DIALOG__ = true));
  await page.locator('[data-cy=leniewer-report-print]').click();
  const printed = page.frameLocator('#leniewer-report-print').locator('body');
  await expect(printed).toContainText('One, Ann');
  await expect(printed).not.toContainText('No name');
});
