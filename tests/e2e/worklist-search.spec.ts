import { expect, Page, test } from '@playwright/test';

/** What is typed finds the study, and only what was found can be opened. */
test.skip(!process.env.LENIEWER_CURRENT_STUDY, 'Set LENIEWER_CURRENT_STUDY (synthetic fixtures loaded)');

const rows = (page: Page) => page.locator('[data-cy=leniewer-worklist-row]');
const total = (page: Page) => page.locator('.lw-wl-total');
async function open(page: Page) {
  await page.goto('/');
  await expect(rows(page).first()).toBeVisible({ timeout: 30_000 });
}
async function search(page: Page, text: string) {
  await page.locator('[data-cy=leniewer-worklist-search]').fill(text);
  await expect(total(page)).toHaveText('Searching…');
  await expect(total(page)).not.toHaveText('Searching…');
}

test('safety: Enter before a search is answered does not open the study chosen before it', async ({ page }) => {
  await open(page);
  let slow = false;
  await page.route(/\/studies\?/, async route => {
    if (slow) await new Promise(r => setTimeout(r, 1500));
    await route.continue().catch(() => {});
  });
  const before = rows(page).filter({ hasNotText: 'Other' }).first();
  await before.click();
  slow = true;
  await page.keyboard.press('/');
  await page.keyboard.type('Other^Person');
  for (let n = 0; n < 4; n++) {
    await page.keyboard.press('Enter');
    await page.waitForTimeout(200);
  }
  await before.dblclick({ timeout: 2000 }).catch(() => {});
  await expect(page.locator('[data-cy=leniewer-worklist-open]')).toBeDisabled();
  expect(page.url()).not.toContain('/reading');
  await expect(rows(page)).toHaveCount(1, { timeout: 10_000 });
  await expect(page.locator('.lw-wl-preview-name')).toContainText('Other');
  await page.waitForTimeout(500);
  await page.locator('[data-cy=leniewer-worklist-search]').press('Enter');
  await expect(page).toHaveURL(/\/reading\?StudyInstanceUIDs=/);
  await expect(page.locator('body')).toContainText('Other');
});

test('safety: the priors of one study are never opened with another', async ({ page }) => {
  await open(page);
  await search(page, 'LENIEWER-SYN-001');
  await expect(page.locator('[data-cy=leniewer-worklist-priors] input:checked')).toHaveCount(1);
  // The other studies of the next one come late; opening it must leave out those of this one.
  await page.route(/\/studies\?.*(00100020|PatientID)/, async route => {
    await new Promise(r => setTimeout(r, 3000));
    await route.continue().catch(() => {});
  });
  await page.waitForTimeout(500);
  await rows(page).nth(1).click();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/reading\?StudyInstanceUIDs=[\d.]+$/);
});

test('an ID with letters, part of an ID, and a name in either order find the study', async ({ page }) => {
  await open(page);
  await search(page, 'leniewer-syn-001');
  await expect(rows(page)).toHaveCount(3);
  await search(page, 'SYN-001');
  expect(await rows(page).count()).toBeGreaterThanOrEqual(3);
  for (const typed of ['Other, Person', 'person other', 'Other^Person']) {
    await search(page, typed);
    await expect(rows(page)).toHaveCount(1);
    await expect(rows(page).first()).toContainText('Other');
  }
});

test('two modalities together list the studies of both', async ({ page }) => {
  await open(page);
  const chip = (name: string) => page.locator('.lw-filter').getByText(name, { exact: true });
  const count = async (...names: string[]) => {
    for (const n of names) await chip(n).click();
    await expect(total(page)).toHaveText(/^\d+ stud/);
    const n = await rows(page).count();
    for (const n of names) await chip(n).click();
    await expect(total(page)).toHaveText(/^\d+ stud/);
    return n;
  };
  const [ct, mr] = [await count('CT'), await count('MR')];
  expect(ct).toBeGreaterThan(0);
  const both = await count('CT', 'MR');
  expect(both).toBeGreaterThanOrEqual(Math.max(ct, mr));
  expect(both).toBeLessThanOrEqual(ct + mr);
});

test('a question the archive refuses is named, and what was found stays', async ({ page }) => {
  await open(page);
  await page.route(/\/studies\?.*AccessionNumber/, route => route.fulfill({ status: 500, body: '' }));
  await search(page, 'LENIEWER-SYN-001');
  await expect(rows(page)).toHaveCount(3);
  await expect(page.locator('[data-cy=lw-wl-note]')).toContainText('The search by accession failed. A study may be missing.');
});

test('an answer of 200 studies says that there may be more', async ({ page }) => {
  await page.route(/\/studies\?/, async route => {
    const all = await (await route.fetch()).json();
    const many = Array.from({ length: 200 }, (_, n) => ({ ...all[0], '0020000D': { vr: 'UI', Value: [`1.2.3.${n}`] } }));
    await route.fulfill({ json: many });
  });
  await open(page);
  await expect(page.locator('[data-cy=lw-wl-note]')).toContainText('There may be more studies, and newer ones may be missing.');
});

test('safety: a double-click opens nothing when the list changes between its clicks', async ({ page }) => {
  await open(page);
  let slow = true;
  await page.route(/\/studies\?/, async route => {
    if (slow) await new Promise(r => setTimeout(r, 1000));
    await route.continue().catch(() => {});
  });
  const name = (n: number) => rows(page).nth(n).locator('.lw-wl-patient').innerText();
  const before = await name(0);
  await page.locator('[data-cy=leniewer-worklist-search]').fill('Other^Person');
  const box = (await rows(page).first().boundingBox())!;
  const at = [box.x + 200, box.y + 10] as const;
  await page.mouse.click(...at, { clickCount: 1 });
  await expect(rows(page)).toHaveCount(1, { timeout: 10_000 });
  expect(await name(0)).not.toBe(before);
  await page.mouse.move(...at);
  await page.mouse.down({ clickCount: 2 });
  await page.mouse.up({ clickCount: 2 });
  await page.waitForTimeout(500);
  expect(page.url()).not.toContain('/reading');
  // A real double-click on it does open it.
  slow = false;
  await page.waitForTimeout(500);
  await page.mouse.dblclick(...at);
  await expect(page).toHaveURL(/\/reading/);
});

for (const gap of [0, 15, 40, 120])
  test(`safety: Enter pressed twice, ${gap} ms apart, opens and marks one study`, async ({ page }) => {
    await open(page);
    await page.locator('[data-cy=lw-list-unread]').click();
    await page.waitForTimeout(500);
    await rows(page).nth(1).click();
    const name = await page.locator('.lw-wl-preview-name').innerText();
    await page.evaluate(async gap => {
      for (let n = 0; n < 3; n++) {
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
        if (gap) await new Promise(r => setTimeout(r, gap));
      }
    }, gap);
    await expect(page).toHaveURL(/\/reading/);
    await page.waitForTimeout(800);
    expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('leniewer.opened.v1')!)).length)).toBe(1);
    await expect(page.locator('body')).toContainText(name);
  });

test('Refresh asks again for priors that could not be checked', async ({ page }) => {
  await open(page);
  let broken = true;
  await page.route(/\/studies\?.*limit=500/, route => (broken ? route.fulfill({ status: 500, body: '' }) : route.continue()));
  await search(page, 'LENIEWER-SYN-001');
  await expect(page.locator('[data-cy=lw-wl-no-others]')).toHaveText('Could not check for priors');
  broken = false;
  await page.getByRole('button', { name: 'Refresh' }).click();
  await expect(page.locator('[data-cy=leniewer-worklist-priors] li')).toHaveCount(2);
});

test('studies without a stated modality stay, and a refused part search is said', async ({ page }) => {
  await open(page);
  await page.route(/\/studies\?/, async route => {
    if (decodeURIComponent(route.request().url()).includes('00100020=*')) return route.fulfill({ status: 500, body: '' });
    const all = await (await route.fetch()).json();
    all.forEach((s: any) => ['00080060', '00080061'].forEach(t => delete s[t]));
    await route.fulfill({ json: all });
  });
  await page.locator('.lw-filter').getByText('CT', { exact: true }).click();
  await expect(total(page)).toHaveText(/^[1-9]\d* stud/);
  await search(page, 'LENIEWER-SYN-001');
  await expect(rows(page)).toHaveCount(3);
  await expect(page.locator('[data-cy=lw-wl-note]')).toContainText('The search by part of the ID failed.');
});

for (const wait of [0, 100, 250])
  test(`safety: the Open button opens nothing ${wait} ms after the list put another study there`, async ({ page }) => {
    await open(page);
    await rows(page).filter({ hasText: 'Synthetic, Leniewer' }).first().click();
    const name = await page.locator('.lw-wl-preview-name').innerText();
    const button = (await page.locator('[data-cy=leniewer-worklist-open]').boundingBox())!;
    const pressOnceChanged = async () => {
      await page.waitForFunction(n => document.querySelector('.lw-wl-preview-name')?.textContent !== n, name, { polling: 5 });
      await page.waitForTimeout(wait);
      await page.mouse.click(button.x + 40, button.y + 10);
      await page.waitForTimeout(500);
      expect(page.url()).not.toContain('/reading');
    };
    // A refresh that no longer holds the study.
    await page.route(/\/studies\?/, async route => {
      const all = await (await route.fetch()).json();
      await route.fulfill({ json: all.filter((s: any) => (s['00100010']?.Value?.[0]?.Alphabetic ?? '').includes('Mammo')) });
    });
    await page.getByRole('button', { name: 'Refresh' }).click();
    await pressOnceChanged();
    await page.locator('[data-cy=leniewer-worklist-open]').click();
    await expect(page).toHaveURL(/\/reading/);
  });

test('safety: a double-click whose first click was on no row opens nothing', async ({ page }) => {
  await open(page);
  await search(page, 'nobody-has-this');
  await expect(rows(page)).toHaveCount(0);
  const table = (await page.locator('.lw-wl-table-wrap').boundingBox())!;
  const at = [table.x + 200, table.y + 50] as const;
  await page.mouse.click(...at);
  await page.locator('[data-cy=leniewer-worklist-search]').fill('LENIEWER-SYN-001');
  await expect(rows(page)).toHaveCount(3);
  await page.waitForTimeout(500);
  await page.mouse.move(...at);
  await page.mouse.down({ clickCount: 2 });
  await page.mouse.up({ clickCount: 2 });
  await page.waitForTimeout(500);
  expect(page.url()).not.toContain('/reading');
});

test('priors ticked by the reader stay ticked after Refresh', async ({ page }) => {
  await open(page);
  await search(page, 'LENIEWER-SYN-001');
  const ticks = page.locator('[data-cy=leniewer-worklist-priors] li [role=checkbox], [data-cy=leniewer-worklist-priors] li input[type=checkbox]');
  await expect(ticks).toHaveCount(2);
  for (let n = 0; n < 2; n++) if (!(await ticks.nth(n).isChecked())) await ticks.nth(n).click();
  const again = page.waitForResponse(/\/studies\?.*limit=500/);
  await page.getByRole('button', { name: 'Refresh' }).click();
  await again;
  await expect(ticks).toHaveCount(2);
  for (let n = 0; n < 2; n++) await expect(ticks.nth(n)).toBeChecked();
});

const pick = {
  'a click on a row': async (page: Page, at: { x: number; y: number }) => page.mouse.click(at.x, at.y),
  'an arrow key': async (page: Page) => page.keyboard.press('ArrowDown'),
};
for (const [how, choose] of Object.entries(pick))
  for (const by of ['Enter', 'the button'])
    test(`safety: ${how}, then ${by}, opens nothing just after a refresh put another study in that place`, async ({ page }) => {
      await open(page);
      const study = (name: string, uid: string) => ({
        '0020000D': { vr: 'UI', Value: [uid] },
        '00080020': { vr: 'DA', Value: ['20250101'] },
        '00080061': { vr: 'CS', Value: ['CT'] },
        '00100010': { vr: 'PN', Value: [{ Alphabetic: name }] },
        '00100020': { vr: 'LO', Value: [name] },
      });
      let list = [study('Alpha^A', '1.1'), study('Bravo^B', '1.2')];
      await page.route(/\/studies\?/, async route => {
        await new Promise(r => setTimeout(r, 300));
        await route.fulfill({ json: list });
      });
      const refresh = page.getByRole('button', { name: 'Refresh' });
      await refresh.click();
      await expect(rows(page)).toHaveCount(2);
      await page.waitForTimeout(500);
      const box = (await rows(page).nth(1).boundingBox())!;
      const button = (await page.locator('[data-cy=leniewer-worklist-open]').boundingBox())!;
      const openIt = () => (by === 'Enter' ? page.keyboard.press('Enter') : page.mouse.click(button.x + 40, button.y + 10));
      list = [list[0], study('New^N', '1.9'), list[1]];
      await refresh.click();
      await rows(page).first().click();
      await expect(rows(page)).toHaveCount(3);
      await page.waitForTimeout(150);
      await choose(page, { x: box.x + 200, y: box.y + 10 });
      await openIt();
      await page.waitForTimeout(200);
      // More than 0.4 s after the list, but not after the choice.
      await openIt();
      await page.waitForTimeout(300);
      expect(page.url()).not.toContain('/reading');
      // On a list that stays, a choice opens at once.
      await page.waitForTimeout(400);
      await rows(page).nth(2).click();
      await openIt();
      await expect(page).toHaveURL(/StudyInstanceUIDs=1\.1/);
    });

test('safety: Enter opens nothing just after a refresh dropped the study chosen', async ({ page }) => {
  await open(page);
  await rows(page).filter({ hasText: 'Synthetic, Leniewer' }).first().click();
  await page.route(/\/studies\?/, async route => {
    const all = await (await route.fetch()).json();
    await route.fulfill({ json: all.filter((s: any) => (s['00100010']?.Value?.[0]?.Alphabetic ?? '').includes('Mammo')) });
  });
  await page.getByRole('button', { name: 'Refresh' }).click();
  await page.evaluate(() => (document.activeElement as HTMLElement)?.blur());
  await page.waitForFunction(() => document.querySelector('.lw-wl-preview-name')?.textContent?.includes('Mammo'), null, { polling: 5 });
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  expect(page.url()).not.toContain('/reading');
});
