import { expect, Page, test } from '@playwright/test';

/** Faults that gates 4 and 5 found in the new worklist (aa11eaf). */
const rows = (page: Page) => page.locator('[data-cy=leniewer-worklist-row]');
const study = (n: number) => ({
  '0020000D': { vr: 'UI', Value: [`1.${n}`] },
  '00080020': { vr: 'DA', Value: [String(20261230 - n)] },
  '00080061': { vr: 'CS', Value: ['CT'] },
  '00081030': { vr: 'LO', Value: [`Study ${n}`] },
  '00100010': { vr: 'PN', Value: [{ Alphabetic: `Patient${n}^A` }] },
  '00100020': { vr: 'LO', Value: [`ID-${n}`] },
});
const LIST = { items: [{ id: 'l1', name: 'My CT', text: '', modalities: ['CT'], range: 'all', unreadOnly: false }] };

async function archive(page: Page, listed: () => number[]) {
  await page.route(/\/dicom-web\/studies/, route => {
    const url = new URL(route.request().url());
    if (!url.pathname.endsWith('/studies')) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({ json: url.searchParams.has('00100020') ? [] : listed().map(study) });
  });
  await page.goto('/');
  await expect(rows(page).first()).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(600);
}

test('safety: a double-click just after the "deleted" line went away opens no other study', async ({ page }) => {
  await page.addInitScript(l => localStorage.setItem('leniewer.lists.v1', l), JSON.stringify(LIST));
  await archive(page, () => [1, 2, 3, 4, 5, 6]);
  await page.locator('[data-cy=lw-saved-list]').click({ button: 'right' });
  await page.locator('[data-cy=lw-list-delete]').click();
  const undo = page.locator('[data-cy=lw-list-undo]');
  await expect(undo).toBeVisible();
  await page.waitForTimeout(500);
  const aimed = (await rows(page).nth(3).boundingBox())!;
  const at = [aimed.x + 200, aimed.y + aimed.height - 10] as const;
  await page.mouse.move(...at);
  await page.waitForFunction(() => !document.querySelector('[data-cy=lw-list-undo]'), null, { polling: 5, timeout: 9000 });
  await page.mouse.dblclick(...at);
  await page.waitForTimeout(300);
  // The study aimed at, or none.
  expect(page.url()).not.toMatch(/StudyInstanceUIDs=(?!1\.4\b)/);
});

test('safety: the right-click menu opens nothing just after a refresh put another study there', async ({ page }) => {
  let listed = [1, 3, 4];
  await archive(page, () => listed);
  const box = (await rows(page).nth(1).boundingBox())!;
  listed = [1, 2, 3, 4];
  await page.getByRole('button', { name: 'Refresh' }).click();
  await page.waitForFunction(() => document.querySelectorAll('[data-cy=leniewer-worklist-row]').length === 4, null, { polling: 5 });
  await page.mouse.click(box.x + 140, box.y + 14, { button: 'right' });
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  await expect(page).not.toHaveURL(/reading/);
});

for (const width of [1240, 1280]) {
  test(`16b: at ${width} px the compact table has room for the description`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.addInitScript(() => localStorage.setItem('leniewer.worklistView.v1', '{"kind":"compact"}'));
    await archive(page, () => [1, 2]);
    const cell = await page.locator('th', { hasText: 'Description' }).boundingBox();
    expect(cell!.width).toBeGreaterThan(80);
  });
}

const moves = {
  'a longer description higher up': async (page: Page) => {
    await page.route(/\/dicom-web\/studies\?/, route => route.fulfill({ json: [1, 2, 3, 4, 5, 6].map(n => (n === 1 ? { ...study(1), '00081030': { vr: 'LO', Value: ['A long description of this study. '.repeat(12)] } } : study(n))) }));
  },
  'a part of the search that fails': async (page: Page) => {
    await page.route(/\/dicom-web\/studies\?/, route => (route.request().url().includes('MR') ? route.fulfill({ status: 500, body: '' }) : route.fulfill({ json: [1, 2, 3, 4, 5, 6].map(study) })));
  },
};
for (const [what, change] of Object.entries(moves))
  for (const view of ['cards', 'compact'])
    test(`safety: ${what} moves the rows of the ${view}; a click just then opens no other study`, async ({ page, context }) => {
      await page.addInitScript(v => localStorage.setItem('leniewer.worklistView.v1', JSON.stringify({ kind: v })), view);
      await archive(page, () => [1, 2, 3, 4, 5, 6]);
      for (const m of ['CT', 'MR']) await page.locator('.lw-filter', { hasText: new RegExp(`^${m}$`) }).click();
      await page.waitForTimeout(900);
      const top = async () => (await rows(page).nth(3).boundingBox())!;
      const aimed = await top();
      const at = [aimed.x + 200, aimed.y + 6] as const;
      await change(page);
      await page.getByRole('button', { name: 'Refresh' }).click();
      await page.mouse.move(...at);
      await page.waitForFunction(y => Math.abs(document.querySelectorAll('[data-cy=leniewer-worklist-row]')[3].getBoundingClientRect().top - y) > 5, aimed.y, { polling: 5 });
      await page.keyboard.down('Control');
      await page.mouse.click(...at);
      await page.keyboard.up('Control');
      await page.mouse.click(...at);
      await page.keyboard.press('Enter');
      await page.waitForTimeout(300);
      expect(context.pages()).toHaveLength(1);
      await expect(page).not.toHaveURL(/reading/);
      // A moment later the row that is there opens.
      await page.waitForTimeout(400);
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/reading/);
    });

test('on a phone, the preview page can be opened only once it was on screen for a moment', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await archive(page, () => [1, 2, 3]);
  await rows(page).nth(1).click();
  await page.waitForFunction(() => document.querySelector('.lw-wl-preview'), null, { polling: 5 });
  await page.keyboard.press('Enter');
  await page.waitForTimeout(200);
  await expect(page).not.toHaveURL(/reading/);
  await page.locator('[data-cy=leniewer-worklist-open]').click();
  await expect(page).toHaveURL(/StudyInstanceUIDs=1\.2/);
});

test('an empty list of series is a failure, not a study without images', async ({ page }) => {
  await page.route(/\/studies\/[\d.]+\/series/, r => r.fulfill({ json: [] }));
  await page.goto('/');
  await expect(page.locator('[data-cy=lw-wl-picture]')).toContainText('The picture did not load', { timeout: 30_000 });
});

test('days from a future one on are asked for the right way round', async ({ page }) => {
  await archive(page, () => [1]);
  await page.locator('[data-cy=lw-dates]').click();
  await page.locator('[data-cy=lw-date-from]').fill('2099-03-01');
  const asked = page.waitForRequest(r => r.url().includes('20990301-20990301'));
  await page.locator('[data-cy=lw-dates-set]').click();
  await asked;
});
