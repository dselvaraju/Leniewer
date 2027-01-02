import { expect, Page, test } from '@playwright/test';
import { finishReport, openCard, openReview, pick, review, setLayout } from './dock';

/**
 * Defects found in the tests of patient-match-and-order, all fixed.
 * The archive's answers are rewritten on the way, so no fixture is needed
 * beyond those of patient-match.spec.ts.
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
  await expect(tags(page)).toHaveText(['Current', /^Prior · .+ earlier$/], { timeout: 30_000 });
  expect(await hung(page)).toEqual([pair![0], petct]);
  return async () => {
    down = false;
    await page.locator('[data-cy=lw-study-missing-retry]').click();
    await expect(page.locator('[data-cy=lw-tray-different]')).toBeVisible({ timeout: 20_000 });
  };
}

test('major: a study found to be another patient’s does not come back with the layout', async ({ page }) => {
  test.skip(!petct || !pair, 'Set the fixture study UIDs');
  const retry = await openWithLateStranger(page);
  await setLayout(page, '1x1');
  await expect.poll(() => hung(page)).toEqual([pair![0]]);
  await retry();
  await setLayout(page, '1x2');
  await expect.poll(async () => (await hung(page)).length).toBe(2);
  expect(await hung(page)).not.toContain(petct);
});

test('major: nor on leaving MPR of the current study', async ({ page }) => {
  test.skip(!petct || !pair, 'Set the fixture study UIDs');
  const retry = await openWithLateStranger(page);
  await pick(page, 'leniewer.mpr');
  await expect.poll(() => hung(page), { timeout: 20_000 }).toEqual([pair![0], pair![0], pair![0]]);
  await retry();
  await pick(page, 'leniewer.mpr');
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
  await openCard(page, 'report');
  await page.evaluate(() => ((window as any).__LENIEWER_NO_PRINT_DIALOG__ = true));
  await finishReport(page, 'print');
  const printed = page.frameLocator('#leniewer-report-print').locator('body');
  await expect(printed).toContainText('One, Ann');
  await expect(printed).not.toContainText('No name');
});

// ---------- Found at 2eac7e8: what is saved from a study that holds two people ----------

/** What is sent to the archive, which does not get it. */
async function keepStored(page: Page) {
  const stored: string[] = [];
  await page.route(u => /\/studies(\/[\d.]+)?$/.test(u.pathname), async r => {
    if (r.request().method() !== 'POST') return r.fallback();
    stored.push(r.request().postDataBuffer()!.toString('latin1'));
    await r.fulfill({ json: {} });
  });
  return stored;
}
const flag = async (page: Page, series: string, count: number) => {
  await page.locator('[data-cy=lw-series-thumb]', { hasText: series }).click();
  await expect(header(page)).toContainText(series === 'PT' ? 'Two, Bob' : 'One, Ann');
  await page.locator('[data-cy=viewport-pane]').first().click({ position: { x: 200, y: 200 } });
  await page.keyboard.press('k');
  await expect(page.locator('[data-cy=leniewer-key-image-badge]')).toHaveCount(1);
  if (count === 1) await openCard(page, 'keyImages');
  await expect(page.locator('[data-cy=leniewer-key-image-entry]')).toHaveCount(count);
};

test('safety: a final report written on Bob’s images is not stored as Ann’s without a word', async ({ page }) => {
  test.skip(!petct, 'Set LENIEWER_PETCT_STUDY');
  await rewrite(page, row => (modality(row) === 'PT' ? BOB : ANN));
  const stored = await keepStored(page);
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await expect(page.locator('[data-cy=lw-two-people]')).toBeVisible({ timeout: 30_000 });
  await flag(page, 'PT', 1);
  await openCard(page, 'report');
  await page.locator('textarea').first().fill('Finding on the PET of Bob');
  // It says so and takes no press, and only then is what was sent looked at.
  await openReview(page);
  await expect(review(page).locator('[data-note=people]')).toContainText('More than one patient in this study: this report cannot be saved to the archive.');
  await review(page).getByRole('button', { name: 'Mark final' }).click({ force: true });
  await page.waitForTimeout(2_000);
  // Refused, asked about, stored as Bob's or stored with a warning: all are fine.
  const silent = stored.filter(s => s.includes('One^Ann') && !s.includes('Two^Bob') && !/more than one patient/i.test(s));
  expect(silent.length).toBe(0);
});

test('safety: key images of two people are not stored together as Ann’s', async ({ page }) => {
  test.skip(!petct, 'Set LENIEWER_PETCT_STUDY');
  await rewrite(page, row => (modality(row) === 'PT' ? BOB : ANN));
  const stored = await keepStored(page);
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await expect(page.locator('[data-cy=lw-two-people]')).toBeVisible({ timeout: 30_000 });
  await flag(page, 'CT', 1);
  await flag(page, 'PT', 2);
  await page.locator('[data-cy=leniewer-key-images-save]').click();
  await expect(page.locator('[role=alert]', { hasText: 'more than one patient in this study' })).toBeVisible();
  await page.waitForTimeout(2_000);
  const pet: string = await page.evaluate(
    () => (window as any).services.displaySetService.getActiveDisplaySets().find((d: any) => d.Modality === 'PT').SeriesInstanceUID
  );
  const mixed = stored.filter(s => s.includes('One^Ann') && !s.includes('Two^Bob') && s.includes(pet));
  expect(mixed.length).toBe(0);
});

test('minor: the ID issuer named in the question is in what is saved', async ({ page }) => {
  test.skip(!petct, 'Set LENIEWER_PETCT_STUDY');
  const issuer = (v: string) => ({ ...ANN, '00100021': { vr: 'LO', Value: [v] } });
  await rewrite(page, row => issuer(modality(row) === 'PT' ? 'South' : 'North'));
  const stored = await keepStored(page);
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await expect(page.locator('[data-cy=lw-series-thumb]')).toHaveCount(2, { timeout: 30_000 });
  await openCard(page, 'report');
  await page.locator('[data-cy=leniewer-report-findings]').fill('A finding');
  await finishReport(page, 'final');
  await expect(page.locator('[data-cy=lw-saving-as]')).toContainText('ID issuer North');
  await page.locator('[data-cy=lw-saving-go]').click();
  await expect.poll(() => stored.length).toBe(1);
  expect(stored[0]).toContain('North');
});

test('minor: a report that is in the archive is not called a draft when a second person comes', async ({ page }) => {
  test.skip(!petct, 'Set LENIEWER_PETCT_STUDY');
  let second: object = ANN;
  await rewrite(page, row => (modality(row) === 'PT' ? second : ANN));
  await keepStored(page);
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await expect(page.locator('[data-cy=lw-series-thumb]')).toHaveCount(2, { timeout: 30_000 });
  await openCard(page, 'report');
  await page.locator('[data-cy=leniewer-report-findings]').fill('A finding');
  await finishReport(page, 'final');
  await expect(page.locator('[data-cy=leniewer-report-status]')).toContainText('Saved to the archive as final');
  second = BOB;
  await page.reload();
  await expect(page.locator('[data-cy=lw-two-people]')).toBeVisible({ timeout: 30_000 });
  await openCard(page, 'report');
  await expect(page.locator('[data-cy=leniewer-report-status]')).toContainText('Saved to the archive as final');
  await expect(page.locator('[data-cy=leniewer-report-panel]')).not.toContainText('The draft stays', { timeout: 3_000 });
  await expect(page.locator('[data-cy=lw-report-refused]')).toContainText('in the archive under one of their names and needs checking');
});
