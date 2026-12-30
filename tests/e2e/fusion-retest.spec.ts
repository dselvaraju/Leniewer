import { expect, Page, test } from '@playwright/test';

/** Defects found in the retest of the PET/CT fixes. */
const petct = process.env.LENIEWER_PETCT_STUDY;
const ct = process.env.LENIEWER_CURRENT_STUDY;
test.skip(!petct || !ct, 'Set LENIEWER_PETCT_STUDY and LENIEWER_CURRENT_STUDY');

const ready = (page: Page) => page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, { timeout: 60_000 });
const film = (page: Page, text: string) => page.locator('.lw-film', { hasText: text }).first();

test('safety: a film with missing slices is not built into a volume from an empty plane', async ({ page }) => {
  await page.route(/\/metadata/, async r => {
    const response = await r.fetch();
    const rows: any[] = (await response.json()).sort((a: any, b: any) => a['00200032'].Value[2] - b['00200032'].Value[2]);
    await r.fulfill({ response, json: [...rows.slice(0, 40), ...rows.slice(50)] });
  });
  await page.goto(`/reading?StudyInstanceUIDs=${ct}&hangingProtocolId=mpr`);
  await page.locator('.lw-film').first().dblclick();
  await page.waitForTimeout(6000);
  const volumes = await page.evaluate(() => (window as any).cornerstone.getEnabledElements().filter((e: any) => e.viewport.type === 'orthographic' && e.viewport.getActors().length).length);
  expect(volumes, 'panes that show the uneven series as a volume').toBe(0);
});

test('safety: the PET presets give a window from 0, not a step', async ({ page }) => {
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await ready(page);
  await film(page, 'PET AC').dblclick();
  await page.waitForTimeout(3000);
  await page.locator('.lw-panes').focus();
  await page.keyboard.press('3');
  await page.waitForTimeout(1000);
  const { lower, upper } = await page.evaluate(() => (window as any).cornerstone.getEnabledElements()[0].viewport.getProperties().voiRange);
  expect(lower).toBeCloseTo(0);
  expect(upper).toBeCloseTo(5);
});

test('Reset gives a fused PET its opening window back', async ({ page }) => {
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await ready(page);
  await page.waitForTimeout(3000);
  await page.evaluate(() => (window as any).commandsManager.runCommand('leniewerToggleFusion'));
  await page.waitForTimeout(2000);
  await page.locator('.lw-fusion-chip').first().click();
  await page.locator('[data-cy=lw-fusion-top]').fill('20');
  await page.keyboard.press('Escape');
  await page.locator('.lw-panes').focus();
  await page.keyboard.press('Space');
  await page.waitForTimeout(1500);
  await expect(page.locator('[data-cy=viewport-pane]').first()).toContainText('PT SUV 0 to 5');
});

test('after a film was dragged, a click on the image gives it the keyboard', async ({ page }) => {
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await ready(page);
  const pane = page.locator('[data-cy=viewport-pane]').first();
  await film(page, 'Axial').dragTo(pane);
  await page.waitForTimeout(3000);
  await pane.click({ position: { x: 300, y: 300 } });
  await page.keyboard.press('2');
  await expect(pane).toContainText('W 1500 L -600');
});
