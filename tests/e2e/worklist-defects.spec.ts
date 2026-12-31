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

/** Opens nothing in any of the quick ways, and the row that is there a moment later. */
async function pressAtOnce(page: Page, at: readonly [number, number]) {
  await page.keyboard.down('Control');
  await page.mouse.click(...at);
  await page.keyboard.up('Control');
  await page.mouse.click(...at);
  await page.keyboard.press('Enter');
  await page.waitForTimeout(300);
  expect(page.context().pages()).toHaveLength(1);
  await expect(page).not.toHaveURL(/reading/);
  await page.waitForTimeout(400);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/reading/);
}
const MANY = Array.from({ length: 40 }, (_, i) => i + 1);
const LONG = { '00081030': { vr: 'LO', Value: ['A long description of this study. '.repeat(12)] } };
const topOf = (page: Page, uid: string) => page.evaluate(id => document.getElementById(id)!.getBoundingClientRect().top, `lw-row-${uid}`);
const moved = (page: Page, uid: string, from: number) =>
  page.waitForFunction(([id, y]) => Math.abs(document.getElementById(id as string)!.getBoundingClientRect().top - (y as number)) > 5, [`lw-row-${uid}`, from], { polling: 5 });

for (const view of ['cards', 'compact'])
  for (const what of ['a shorter last row', 'a taller window'])
    test(`safety: at the end of the list of ${view}, ${what} moves the rows; a click just then opens nothing`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 760 });
      await page.addInitScript(v => localStorage.setItem('leniewer.worklistView.v1', JSON.stringify({ kind: v })), view);
      let long = true;
      await archive(page, () => MANY);
      await page.route(/\/dicom-web\/studies\?/, r => r.fulfill({ json: MANY.map(n => (n === 40 && long ? { ...study(n), ...LONG } : study(n))) }));
      await page.getByRole('button', { name: 'Refresh' }).click();
      await page.waitForTimeout(700);
      await page.locator('.lw-wl-rows').evaluate(el => (el.scrollTop = el.scrollHeight));
      await page.waitForTimeout(700);
      const y = await topOf(page, '1.38');
      const at = [500, y + 8] as const;
      if (what === 'a taller window') await page.setViewportSize({ width: 1440, height: 800 });
      else {
        long = false;
        await page.getByRole('button', { name: 'Refresh' }).click();
        await page.mouse.move(...at);
      }
      await moved(page, '1.38', y);
      await pressAtOnce(page, at);
    });

test('safety: at the end of the list, the folded bar gets lower and moves the rows; what follows opens nothing', async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 760 });
  await page.addInitScript(() => localStorage.setItem('leniewer.worklistView.v1', '{"kind":"compact"}'));
  await archive(page, () => MANY);
  const name = { '00100010': { vr: 'PN', Value: [{ Alphabetic: 'WWWWWWWWW WWWWWWWWWW WWWWWWWWWWW^WWWWWWWWWW WWWWWWWWW WWWWWWWWWW' }] } };
  await page.route(/\/dicom-web\/studies\?/, r => r.fulfill({ json: MANY.map(n => (n === 38 ? { ...study(n), ...name } : study(n))) }));
  await page.getByRole('button', { name: 'Refresh' }).click();
  await page.waitForTimeout(700);
  await page.locator('.lw-wl-rows').evaluate(el => (el.scrollTop = el.scrollHeight));
  await page.locator('#lw-row-1\\.38').click();
  await page.waitForTimeout(700);
  await page.locator('.lw-wl-rows').evaluate(el => (el.scrollTop = el.scrollHeight));
  await page.waitForTimeout(700);
  const y = await topOf(page, '1.36');
  const at = [500, y + 4] as const;
  await page.mouse.click(...at);
  await moved(page, '1.36', y);
  await pressAtOnce(page, at);
});

for (const view of ['cards', 'compact'])
  test(`safety: a font that arrives late moves the rows of the ${view}; a click just then opens nothing`, async ({ page }) => {
    await page.addInitScript(v => localStorage.setItem('leniewer.worklistView.v1', JSON.stringify({ kind: v })), view);
    await archive(page, () => [1, 2, 3, 4, 5, 6]);
    const y = await topOf(page, '1.4');
    const at = [500, y + 6] as const;
    await page.mouse.move(...at);
    // What a font does: the rows get higher, and nothing is drawn anew by the program.
    await page.evaluate(() => {
      const css = document.createElement('style');
      css.textContent = '.lw-wl-rows [data-uid] { line-height: 2.4 !important; } .lw-wl-rows [data-uid] * { line-height: inherit !important; }';
      document.head.append(css);
    });
    await moved(page, '1.4', y);
    await pressAtOnce(page, at);
  });

const WIDE = { '00100010': { vr: 'PN', Value: [{ Alphabetic: 'WWWWWWWWW WWWWWWWWWW WWWWWWWWWWW^WWWWWWWWWW WWWWWWWWW WWWWWWWWWW' }] } };
/** Without the browser's own steadying of the list, which Leniewer turns off, or with it: the wait must not depend on that. */
for (const anchored of [false, true])
  test(`safety: at the end of the list, the folded bar gets lower and high again${anchored ? ' (browser steadies the list)' : ''}; what follows opens no other study`, async ({ page, context }) => {
    await page.setViewportSize({ width: 1000, height: 760 });
    await page.addInitScript(() => localStorage.setItem('leniewer.worklistView.v1', '{"kind":"compact"}'));
    await archive(page, () => MANY);
    if (anchored) await page.addStyleTag({ content: '.lw-wl-list, .lw-wl-rows { overflow-anchor: auto !important; }' });
    await page.route(/\/dicom-web\/studies\?/, r => r.fulfill({ json: MANY.map(n => (n === 38 ? { ...study(n), ...WIDE } : study(n))) }));
    await page.getByRole('button', { name: 'Refresh' }).click();
    await page.waitForTimeout(700);
    const list = (await page.locator('.lw-wl-rows').boundingBox())!;
    await page.mouse.move(list.x + 300, list.y + 200);
    await page.locator('#lw-row-1\\.38').click();
    await page.waitForTimeout(600);
    await page.mouse.wheel(0, 9000);
    await page.waitForTimeout(700);
    await page.locator('#lw-row-1\\.40').click({ position: { x: 300, y: 8 } });
    await page.waitForTimeout(800);
    const box = (await page.locator('#lw-row-1\\.38').boundingBox())!;
    const at = [box.x + 300, box.y + box.height - 6] as const;
    const opened: string[] = [];
    context.on('page', p => opened.push(p.url()));
    await context.route(/\/reading/, r => { opened.push(r.request().url()); return r.fulfill({ body: '' }); });
    await page.mouse.click(...at);
    await page.waitForTimeout(150);
    await page.keyboard.down('Control');
    await page.mouse.click(...at);
    await page.keyboard.up('Control');
    await page.waitForTimeout(300);
    expect(opened.filter(u => u.includes('StudyInstanceUIDs') && !u.includes('1.38'))).toEqual([]);
  });

for (const view of ['cards', 'compact'])
  for (const what of ['last row', 'window'])
    test(`safety: at the end of the list of ${view}, a ${what} that shrinks and grows again moves the rows; a click just then opens nothing`, async ({ page }) => {
      await page.setViewportSize({ width: 1440, height: 760 });
      await page.addInitScript(v => localStorage.setItem('leniewer.worklistView.v1', JSON.stringify({ kind: v })), view);
      await archive(page, () => MANY);
      await page.addStyleTag({ content: '.lw-wl-list, .lw-wl-rows { overflow-anchor: auto !important; }' });
      let long = true;
      await page.route(/\/dicom-web\/studies\?/, r => r.fulfill({ json: MANY.map(n => (n === 40 && long ? { ...study(n), ...LONG } : study(n))) }));
      const refresh = () => page.getByRole('button', { name: 'Refresh' }).click();
      await refresh();
      await page.waitForTimeout(700);
      const list = (await page.locator('.lw-wl-rows').boundingBox())!;
      await page.mouse.move(list.x + 300, list.y + 200);
      await page.mouse.wheel(0, 9000);
      await page.waitForTimeout(700);
      const change = async (big: boolean) => {
        if (what === 'window') return page.setViewportSize({ width: 1440, height: big ? 760 : 830 });
        long = big;
        await refresh();
      };
      await change(false);
      await page.waitForTimeout(900);
      const before = await page.evaluate(() => document.getElementById('lw-row-1.38')!.getBoundingClientRect().top);
      await change(true);
      const went = await page
        .waitForFunction(y => Math.abs(document.getElementById('lw-row-1.38')!.getBoundingClientRect().top - y) > 5, before, { polling: 5, timeout: 1000 })
        .catch(() => null);
      // Where the browser leaves the rows alone there is nothing to guard.
      if (!went) return;
      await pressAtOnce(page, [500, before + 8]);
    });
