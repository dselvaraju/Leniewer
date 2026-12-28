import { expect, Page, test } from '@playwright/test';
import { isSamePatient } from '../../extensions/leniewer-core/src/worklist/patientMatch';
import { pick } from './dock';

/**
 * Which study is on screen, and what it is called (gate 4, third round, of
 * docs/features/ecg-pdf-video-open.md). Each test names the defect it shows.
 */
const ct = process.env.LENIEWER_CURRENT_STUDY;
const prior = process.env.LENIEWER_PRIOR_STUDY;
const cr = process.env.LENIEWER_CR_STUDY;
const mr = process.env.LENIEWER_MR_STUDY;

test.use({ viewport: { width: 1440, height: 900 } });

const tags = (page: Page) => page.locator('[data-cy=viewport-pane] [data-cy=lw-viewport-study-tag]');

/** Study of the series in each viewport. */
const hung = (page: Page) =>
  page.evaluate(() => {
    const { viewportGridService, displaySetService } = (window as any).services;
    return [...viewportGridService.getState().viewports.values()].map((v: any) => {
      const ds = displaySetService.getDisplaySetByUID(v.displaySetInstanceUIDs?.[0] ?? '');
      return { study: ds?.StudyInstanceUID, series: ds?.SeriesDescription };
    });
  });

test('defect 1: with another patient’s study open too, the study being read is the one on screen', async ({ page }) => {
  test.skip(!ct || !cr, 'Set the fixture study UIDs');
  // The other patient's study is the first to arrive.
  await page.route(new RegExp(`/studies/${ct}/.*metadata`), async r => {
    await new Promise(resolve => setTimeout(resolve, 1_000));
    await r.continue();
  });
  await page.goto(`/reading?StudyInstanceUIDs=${ct},${cr}`);
  await expect(page.locator('[data-cy=lw-tray-different]')).toBeVisible({ timeout: 30_000 });
  await expect(tags(page).first()).toBeVisible({ timeout: 15_000 });
  await page.waitForTimeout(2_000);
  expect((await hung(page))[0].study).toBe(ct);
});

test('defect 2: two people without a birth date and with a placeholder identity are not one patient', () => {
  const unknown = { mrn: 'UNKNOWN', name: 'Unknown^Unknown', birthDate: '' };
  expect(isSamePatient(unknown, { ...unknown })).toBe(false);
});

test('defect 3: a study made after the one being read is not called its prior', async ({ page }) => {
  test.skip(!ct || !prior, 'Set the fixture study UIDs');
  await page.goto(`/reading?StudyInstanceUIDs=${prior},${ct}`);
  await expect(page.locator('.lw-tray-study-tag').nth(1)).toBeVisible({ timeout: 30_000 });
  await expect(tags(page).first()).toBeVisible({ timeout: 15_000 });
  expect(await page.locator('.lw-tray-study-tag').allInnerTexts()).not.toContain('Prior · same month');
  expect(await tags(page).allInnerTexts()).not.toContain('Prior');
});

test('defect 4: MPR shows the series in the active pane', async ({ page }) => {
  test.skip(!mr, 'Set LENIEWER_MR_STUDY');
  await page.goto(`/reading?StudyInstanceUIDs=${mr}`);
  await expect(page.locator('[data-cy=viewport-pane]').nth(1)).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(2_000);
  const wanted = (await hung(page))[0].series;
  await page.locator('[data-cy=viewport-pane]').first().click({ position: { x: 150, y: 250 } });
  await pick(page, 'leniewer.mpr');
  await expect(page.locator('[data-viewportid="mpr-axial"]')).toBeVisible({ timeout: 15_000 });
  expect((await hung(page)).map(h => h.series)).toEqual([wanted, wanted, wanted]);
});
