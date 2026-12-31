import { expect, Page, test } from '@playwright/test';

/** The worklist's pictures, preview and layout. docs/features/worklist.md, criteria 16 to 19. */
test.skip(!process.env.LENIEWER_CURRENT_STUDY, 'Set LENIEWER_CURRENT_STUDY (synthetic fixtures loaded)');

const rows = (page: Page) => page.locator('[data-cy=leniewer-worklist-row]');
const big = (page: Page) => page.locator('[data-cy=lw-wl-picture]');
const DOT = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');

type Made = { uid?: string; name?: string; id?: string; mods?: string[]; images?: number; description?: string; born?: string };
const row = (n: number, m: Made = {}) => ({
  '0020000D': { vr: 'UI', Value: [m.uid ?? `1.${n}`] },
  '00080020': { vr: 'DA', Value: ['20261201'] },
  '00080030': { vr: 'TM', Value: [String(235959 - n).padStart(6, '0')] },
  '00080050': { vr: 'SH', Value: [`ACC-${n}`] },
  '00080061': { vr: 'CS', Value: m.mods ?? ['CT'] },
  '00080090': { vr: 'PN', Value: [{ Alphabetic: 'Referring^Doctor' }] },
  '00081030': { vr: 'LO', Value: [m.description ?? `Study ${n}`] },
  '00100010': { vr: 'PN', Value: [{ Alphabetic: m.name ?? `Patient${n}^A` }] },
  '00100020': { vr: 'LO', Value: [m.id ?? `ID-${n}`] },
  '00100030': { vr: 'DA', Value: [m.born ?? '19700101'] },
  '00100040': { vr: 'CS', Value: ['F'] },
  '00201208': { vr: 'IS', Value: [m.images ?? 10] },
});

/** An archive made here: its studies, and one CT series in each. `draw` answers for a picture. */
async function archive(page: Page, studies: Made[], draw?: (study: string, url: URL) => Promise<{ status?: number; body?: Buffer }>) {
  const running = { now: 0, most: 0, asked: [] as string[] };
  await page.route(/\/dicom-web\/studies/, async route => {
    const url = new URL(route.request().url());
    const [, study, rest] = url.pathname.match(/\/studies(?:\/([^/]+)(\/.*)?)?$/) ?? [];
    if (!study) {
      const id = url.searchParams.get('00100020')?.replace(/\*/g, '');
      const all = studies.map((s, i) => row(i + 1, s));
      return route.fulfill({ json: id ? all.filter(s => String(s['00100020'].Value[0]).includes(id)) : all });
    }
    if (rest?.endsWith('/rendered')) {
      running.asked.push(study);
      running.most = Math.max(running.most, ++running.now);
      const { status = 200, body = DOT } = (await draw?.(study, url)) ?? {};
      running.now--;
      return route.fulfill({ status, body: status === 200 ? body : '', contentType: 'image/png' }).catch(() => {});
    }
    return route.fulfill({ json: [{ '0020000E': { vr: 'UI', Value: [`${study}.1`] }, '00080060': { vr: 'CS', Value: ['CT'] }, '0008103E': { vr: 'LO', Value: [`Series of ${study}`] }, '00201209': { vr: 'IS', Value: [10] } }] });
  });
  await page.goto('/');
  if (studies.length) await expect(rows(page).first()).toBeVisible({ timeout: 30_000 });
  return running;
}
const wait = (ms: number) => new Promise(r => setTimeout(r, ms));

test('17: pictures come four at a time, only for the rows near the screen, and choosing opens nothing', async ({ page }) => {
  const running = await archive(page, Array.from({ length: 150 }, () => ({})), async () => (await wait(60), {}));
  await expect(page.locator('.lw-thumb[data-kind=shown]').nth(8)).toBeVisible({ timeout: 20_000 });
  await wait(1500);
  expect(running.most).toBeLessThanOrEqual(4);
  expect(new Set(running.asked).size).toBeLessThan(40);
  for (let n = 0; n < 5; n++) await page.keyboard.press('ArrowDown');
  await expect(page.locator('.lw-wl-preview-name')).toHaveText('Patient6, A');
  await expect(big(page).locator('img')).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem('leniewer.opened.v1'))).toBeNull();
});

test('17: opening a study stops the pictures', async ({ page }) => {
  const running = await archive(page, Array.from({ length: 60 }, () => ({})), async () => (await wait(400), {}));
  await wait(600);
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/reading/);
  await wait(300);
  const asked = running.asked.length;
  await wait(1500);
  expect(running.asked.length).toBe(asked);
});

test('safety, 19: after quick changes with late answers, all of the preview is of the last study', async ({ page }) => {
  let n = 0;
  await archive(page, Array.from({ length: 24 }, () => ({})), async (_, url) => (url.search.includes('1024') ? (await wait(Math.max(50, 1500 - 70 * n++)), {}) : {}));
  await page.waitForTimeout(500);
  for (let i = 1; i <= 20; i++) {
    await page.keyboard.press('ArrowDown');
    await page.waitForTimeout(i % 5 ? 30 : 220);
    // Never the picture of another study beside this name.
    const [name, picture] = await page.evaluate(() => [document.querySelector('.lw-wl-preview-name')!.textContent!.match(/\d+/)![0], document.querySelector<HTMLElement>('[data-cy=lw-wl-picture] img')?.dataset.study]);
    if (picture) expect(picture).toBe(`1.${name}`);
  }
  await page.waitForTimeout(2500);
  await expect(page.locator('.lw-wl-preview-name')).toHaveText('Patient21, A');
  await expect(big(page).locator('img')).toHaveAttribute('data-study', '1.21');
  await expect(page.locator('[data-cy=lw-wl-series]')).toContainText('Series of 1.21');
  await expect(big(page)).toContainText('Not for reading');
});

test('17: none possible, failed and none sent look different, and a failed picture can be asked for again', async ({ page }) => {
  let broken = true;
  await archive(
    page,
    [{ name: 'Good^A' }, { name: 'Bad^B' }, { name: 'Heart^C', mods: ['ECG'], images: 1 }, { name: 'Empty^D', images: 0 }],
    async study => ({ status: study === '1.2' && broken ? 500 : 200 })
  );
  const thumb = (name: string) => rows(page).filter({ hasText: name }).locator('.lw-thumb');
  await expect(thumb('Good')).toHaveAttribute('data-kind', 'shown');
  await expect(thumb('Bad')).toHaveText('No picture');
  await expect(thumb('Heart')).toHaveText('ECG');
  await expect(thumb('Empty')).toHaveText('No images');
  await rows(page).filter({ hasText: 'Heart' }).click();
  await expect(big(page)).toContainText('This study has no images');
  await rows(page).filter({ hasText: 'Bad' }).click();
  await expect(big(page)).toContainText('The picture did not load');
  broken = false;
  await big(page).getByRole('button', { name: 'Try again' }).click();
  await expect(big(page).locator('img')).toBeVisible();
});

test('an archive that draws no pictures is asked no more, and it is said once', async ({ page }) => {
  const running = await archive(page, Array.from({ length: 40 }, () => ({})), async () => ({ status: 404 }));
  await expect(big(page)).toContainText('This archive sends no preview pictures', { timeout: 15_000 });
  await page.waitForTimeout(500);
  expect(new Set(running.asked).size).toBeLessThanOrEqual(8);
  await expect(page.locator('.lw-thumb[data-kind=failed]')).toHaveCount(0);
});

const LONG = 'Montgomery-Vandenberghe-Featherstonehaugh^Alexandrina Philippa Wilhelmina Bartholomea Christophorovna of the Third House';
const HARD: Made[] = [
  { name: LONG, id: 'AN-IDENTIFIER-OF-SIXTY-FOUR-CHARACTERS-WITHOUT-ANY-SPACE-0123456789', description: 'CT chest, abdomen and pelvis with contrast, late phase and reconstructions in three planes' },
  { name: '山田^太郎', mods: ['CT', 'PT', 'SR', 'SEG', 'RTSTRUCT', 'RTDOSE', 'RTPLAN', 'KO', 'PR', 'OT', 'US', 'MR'] },
  { name: '', id: '', born: '', description: '' },
  { name: 'محمد^علي' },
];
for (const look of ['tide', 'studio'])
  for (const [width, height] of [[390, 844], [768, 1024], [1024, 768], [1366, 768], [1440, 900], [1920, 1080], [2560, 1440]])
    test(`16: at ${width} px in ${look} no name, ID, birth date or label is cut`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.addInitScript(l => localStorage.setItem('leniewer.theme', l), look);
      await archive(page, HARD);
      const check = async () => {
        const cut = await page.evaluate(() => {
          const bad: string[] = [];
          const shown = '.lw-wl-patient, .lw-scard-line, .lw-scard-desc, .lw-scard-end, .lw-wl-table td, .lw-wl-preview-name, .lw-pv-line, .lw-wl-fold span, .lw-wl-reg, .lw-pv-open';
          document.querySelectorAll<HTMLElement>(shown).forEach(e => {
            if (!e.checkVisibility()) return;
            const s = getComputedStyle(e);
            const box = e.getBoundingClientRect();
            if (e.scrollWidth > e.clientWidth + 1 && s.display !== 'inline') bad.push(`cut: ${e.className} ${e.textContent!.slice(0, 40)}`);
            if (s.textOverflow === 'ellipsis' && e.scrollWidth > e.clientWidth) bad.push(`shortened: ${e.className}`);
            if (box.right > innerWidth + 1 || box.left < -1) bad.push(`outside: ${e.className} ${Math.round(box.left)} to ${Math.round(box.right)}`);
          });
          if (document.documentElement.scrollWidth > innerWidth) bad.push('the page scrolls sideways');
          const label = document.querySelector('.lw-wl-reg')!.getBoundingClientRect();
          if (label.bottom > innerHeight + 1 || !label.height) bad.push('label');
          return bad;
        });
        expect(cut).toEqual([]);
        await expect(page.locator('.lw-wl-reg')).toContainText('Not cleared for diagnostic use');
      };
      await expect(rows(page).nth(2)).toContainText('No name');
      await check();
      if (width >= 1000) {
        await page.keyboard.press('v');
        await expect(page.locator('.lw-wl-table')).toBeVisible();
        await check();
      } else {
        await rows(page).first().click();
        await expect(page.locator('.lw-wl-preview-name')).toBeVisible();
        await check();
        await page.goBack();
        await expect(page.locator('.lw-wl-preview')).toHaveCount(0);
        await expect(rows(page).first()).toBeVisible();
      }
    });

test('16b: the compact table has every column, and the choice survives a reload', async ({ page }) => {
  await archive(page, [{}, {}]);
  await page.keyboard.press('v');
  await expect(page.locator('.lw-wl-table th')).toHaveCount(10);
  await expect(rows(page).first()).toContainText('Referring, Doctor');
  await page.reload();
  await expect(page.locator('.lw-wl-table')).toBeVisible({ timeout: 30_000 });
  await page.setViewportSize({ width: 1100, height: 800 });
  await expect(page.locator('[data-cy=leniewer-worklist-preview]')).toHaveCount(0);
  await expect(page.locator('.lw-wl-fold')).toContainText('Patient1, A');
  await page.locator('[data-cy=lw-wl-unfold]').click();
  await expect(big(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(big(page)).toHaveCount(0);
});

test('a saved list can be renamed and deleted, and a deletion undone', async ({ page }) => {
  await archive(page, [{}, {}]);
  await expect(page.locator('[data-cy=lw-save-list]')).toBeDisabled();
  await page.locator('.lw-filter', { hasText: /^MR$/ }).click();
  await page.locator('[data-cy=lw-save-list]').click();
  await page.locator('[data-cy=lw-list-name]').fill('My MR');
  await page.keyboard.press('Enter');
  const list = page.locator('[data-cy=lw-saved-list]');
  await expect(list).toHaveText('My MR');
  await page.locator('[data-cy=lw-list-menu]').click();
  await page.getByRole('menuitem', { name: 'Rename' }).click();
  await page.locator('[data-cy=lw-list-name]').fill('MR brains');
  await page.keyboard.press('Enter');
  await expect(list).toHaveText('MR brains');
  await list.click({ button: 'right' });
  await page.locator('[data-cy=lw-list-delete]').click();
  await expect(list).toHaveCount(0);
  await page.locator('[data-cy=lw-list-undo]').click();
  await expect(list).toHaveText('MR brains');
});

test('an empty archive says so, and offers to open files', async ({ page }) => {
  await archive(page, []);
  await expect(page.locator('h1')).toContainText('No studies yet');
  await expect(page.getByRole('button', { name: 'Choose files' })).toBeVisible();
});

test('a range of days is asked for as typed', async ({ page }) => {
  await archive(page, [{}]);
  await page.locator('[data-cy=lw-dates]').click();
  await page.locator('[data-cy=lw-date-from]').fill('2026-12-01');
  await page.locator('[data-cy=lw-date-to]').fill('2026-12-05');
  const asked = page.waitForRequest(r => r.url().includes('20261201-20261205'));
  await page.locator('[data-cy=lw-dates-set]').click();
  await asked;
  await expect(page.locator('[data-cy=lw-dates]')).toHaveAttribute('aria-pressed', 'true');
});

test('coming back from reading: the same search, order and study', async ({ page }) => {
  await page.goto('/');
  await expect(rows(page).first()).toBeVisible({ timeout: 30_000 });
  await page.locator('[data-cy=leniewer-worklist-search]').fill('LENIEWER-SYN-001');
  await expect(rows(page)).toHaveCount(3);
  await page.locator('[data-cy=lw-sort]').click();
  await page.getByRole('menuitemcheckbox', { name: 'Oldest first' }).click();
  await page.waitForTimeout(500);
  await rows(page).nth(2).click();
  const uid = await rows(page).nth(2).getAttribute('data-uid');
  await page.locator('[data-cy=leniewer-worklist-open]').click();
  await expect(page).toHaveURL(/\/reading/);
  await page.goBack();
  await expect(rows(page)).toHaveCount(3, { timeout: 30_000 });
  await expect(page.locator('[data-cy=leniewer-worklist-search]')).toHaveValue('LENIEWER-SYN-001');
  await expect(rows(page).nth(2)).toHaveAttribute('aria-selected', 'true');
  await expect(rows(page).nth(2)).toHaveAttribute('data-uid', uid!);
});

test('the right-click menu names the patient, and opens without priors', async ({ page }) => {
  await archive(page, [{}, {}]);
  await page.waitForTimeout(500);
  await rows(page).nth(1).click({ button: 'right' });
  const menu = page.locator('[data-cy=lw-row-menu]');
  await expect(menu).toContainText('Patient2, A');
  await menu.getByRole('menuitem', { name: 'Open', exact: true }).click();
  await expect(page).toHaveURL(/StudyInstanceUIDs=1\.2$/);
});

for (const how of ['Enter after the study chosen is gone', 'a click on a row, then Enter'])
  test(`safety: on a slow computer with a long list, ${how} opens nothing before the new list was on screen for a moment`, async ({ page }) => {
    const studies: Made[] = Array.from({ length: 200 }, (_, i) => ({ uid: `1.${i + 1}`, name: `Patient${i + 1}^A` }));
    await archive(page, studies);
    await page.waitForTimeout(500);
    const slow = await page.context().newCDPSession(page);
    await slow.send('Emulation.setCPUThrottlingRate', { rate: 8 });
    // Presses in the page itself, at each frame from the change on, and notes how long the new list had been painted.
    const result = page.evaluate(
      how =>
        new Promise<number>(done => {
          const name = document.querySelector('.lw-wl-preview-name')!.textContent;
          const second = () => document.querySelectorAll<HTMLElement>('[data-cy=leniewer-worklist-row]')[1];
          const before = second().dataset.uid;
          let shown = Infinity;
          let seen = false;
          const begun = performance.now();
          const step = () => {
            const changed = document.querySelector('.lw-wl-preview-name')?.textContent !== name || second()?.dataset.uid !== before;
            if (changed) {
              // Timers run after the frame is on screen.
              if (!seen) setTimeout(() => (shown = performance.now()));
              if (!seen && how.startsWith('a click')) second()?.dispatchEvent(new MouseEvent('click', { bubbles: true }));
              seen = true;
              document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
              if (location.pathname.includes('/reading')) return done(performance.now() - shown);
            }
            if (performance.now() - begun > 20_000) return done(-1);
            requestAnimationFrame(step);
          };
          step();
        }),
      how
    );
    studies.splice(0, 1);
    studies.splice(1, 0, { uid: '2.1', name: 'New^N' });
    await page.getByRole('button', { name: 'Refresh' }).evaluate(b => (b as HTMLElement).click());
    const after = await result;
    expect(after).toBeGreaterThanOrEqual(380);
  });

test('a refresh that brings the same studies holds nothing back', async ({ page }) => {
  await archive(page, [{}, {}, {}]);
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Refresh' }).click();
  await page.waitForTimeout(150);
  await rows(page).nth(1).click();
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/StudyInstanceUIDs=1\.2/);
});
