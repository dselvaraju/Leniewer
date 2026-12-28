import { expect, Page, Route, test } from '@playwright/test';

/**
 * The fixes after the first test of patient-match-and-order. The archive's
 * answers are rewritten on the way: one PET/CT study stands for a study whose
 * series say different things.
 */
const petct = process.env.LENIEWER_PETCT_STUDY;
const ct = process.env.LENIEWER_CURRENT_STUDY;
const pairs = new Map(
  (process.env.LENIEWER_MATCH_STUDIES ?? '')
    .split('/')
    .filter(Boolean)
    .map(p => p.split(':'))
    .map(([row, uids]) => [Number(row), uids.split(',')] as const)
);
const [reading, older] = pairs.get(1) ?? [];

test.skip(!petct || !ct || !reading, 'Set the fixture study UIDs');
test.use({ viewport: { width: 1440, height: 1000 } });

const pn = (Alphabetic: string) => ({ vr: 'PN', Value: [{ Alphabetic }] });
const da = (v: string) => ({ vr: 'DA', Value: [v] });
const ANN = { '00100010': pn('One^Ann'), '00100020': { vr: 'LO', Value: ['LENIEWER-PM-01'] }, '00100030': da('19700101'), '00100040': { vr: 'CS', Value: ['F'] } };
const BOB = { ...ANN, '00100010': pn('Two^Bob'), '00100030': da('19800101') };
const ON = (date: string) => ({ '00080020': da(date) });

const modality = (row: any) => row['00080060']?.Value?.[0];
const header = (page: Page) => page.locator('[data-cy=leniewer-patient-banner]');
const twoPeople = (page: Page) => page.locator('[data-cy=lw-two-people]');
const tags = (page: Page) => page.locator('[data-cy=viewport-pane] [data-cy=lw-viewport-study-tag]');
const slot = (page: Page) => page.locator('[data-cy=lw-empty-slot]');
const thumb = (page: Page, text: string) => page.locator('[data-cy=lw-series-thumb]', { hasText: text });
const read = (page: Page, ...uids: string[]) => page.goto(`/reading?StudyInstanceUIDs=${uids.join(',')}`);
const hung = (page: Page): Promise<(string | undefined)[]> =>
  page.evaluate(() => {
    const { viewportGridService, displaySetService } = (window as any).services ?? {};
    return [...(viewportGridService?.getState().viewports.values() ?? [])].map(
      (v: any) => displaySetService.getDisplaySetByUID(v.displaySetInstanceUIDs?.[0] ?? '')?.StudyInstanceUID
    );
  });
const setLayout = async (page: Page, size: string) => {
  await page.locator('[data-cy=Layout]').click();
  await page.locator(`[data-cy=lw-grid-${size}]`).click();
};

/** The PET/CT study, with other tags in the series of one modality. */
async function rewrite(page: Page, tagsOf: (row: any) => object) {
  await page.route(new RegExp(`/studies/${petct}/(series/[^/]+/)?metadata`), async r => {
    const response = await r.fetch();
    const rows: any[] = await response.json();
    await r.fulfill({ response, json: rows.map(row => ({ ...row, ...tagsOf(row) })) });
  });
}
const seriesBySeries = (page: Page) =>
  page.route('**/app-config.js*', async r => {
    const response = await r.fetch();
    await r.fulfill({ response, body: `${await response.text()}\nwindow.config.dataSources[0].configuration.enableStudyLazyLoad = true;` });
  });

// ---------- 1: one study, two people ----------

test('a study that holds two people says so, names the one in the active pane and marks the series', async ({ page }) => {
  await rewrite(page, row => (modality(row) === 'PT' ? BOB : ANN));
  await read(page, petct!);
  await expect(twoPeople(page)).toHaveText('More than one patient in this study', { timeout: 30_000 });
  await expect(header(page)).toContainText('One, Ann');
  await expect(page.locator('[data-cy=lw-series-stranger]')).toHaveCount(1);
  await expect(thumb(page, 'PT').locator('[data-cy=lw-series-stranger]')).toHaveText(
    'Check before comparing: different name, different birth date (Two, Bob, 01-Jan-1980)'
  );

  await thumb(page, 'PT').click();
  await expect(header(page)).toContainText('Two, Bob');
  await expect(header(page)).toContainText('01-Jan-1980');
  await expect(header(page)).not.toContainText('One, Ann');
  await expect(twoPeople(page)).toBeVisible();
  await thumb(page, 'CT').first().click();
  await expect(header(page)).toContainText('One, Ann');

  await page.locator('[data-cy=report-btn]').click();
  await page.evaluate(() => ((window as any).__LENIEWER_NO_PRINT_DIALOG__ = true));
  await page.locator('[data-cy=leniewer-report-print]').click();
  await expect(page.frameLocator('#leniewer-report-print').locator('[data-cy=report-two-people]')).toContainText('One, Ann, 01-Jan-1970; Two, Bob, 01-Jan-1980');
});

test('a study that holds two people has no prior hung', async ({ page }) => {
  await rewrite(page, row => (modality(row) === 'PT' ? BOB : ANN));
  await read(page, petct!, reading);
  await expect(twoPeople(page)).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('[data-cy=lw-tray-different] [data-cy=lw-match-note]')).toContainText('the current study also holds Two, Bob');
  await expect(page.locator('[data-cy=lw-tray-prior]')).toHaveCount(0);
  await expect(tags(page).first()).toBeVisible({ timeout: 20_000 });
  expect((await hung(page)).filter(Boolean)).toEqual([petct]);
});

test('a study that holds two people is never a prior', async ({ page }) => {
  await rewrite(page, row => ({ ...(modality(row) === 'PT' ? BOB : ANN), ...ON('20260301') }));
  await read(page, reading, petct!);
  const note = page.locator('[data-cy=lw-tray-different] [data-cy=lw-match-note]').first();
  await expect(note).toContainText('more than one patient in that study', { timeout: 30_000 });
  // The value that differs, not the first series' name.
  await expect(note).toContainText('(Two, Bob, 01-Jan-1980)');
  await expect(twoPeople(page)).toHaveCount(0);
  await expect(tags(page).first()).toBeVisible({ timeout: 20_000 });
  expect((await hung(page)).filter(Boolean)).toEqual([reading]);
});

for (const blank of ['CT', 'PT']) {
  test(`the header has name and birth date when only the ${blank} series leaves them out`, async ({ page }) => {
    await rewrite(page, row => (modality(row) === blank ? { ...ANN, '00100010': { vr: 'PN' }, '00100030': { vr: 'DA' } } : ANN));
    await read(page, petct!);
    await expect(page.locator('[data-cy=lw-series-thumb]')).toHaveCount(2, { timeout: 30_000 });
    await expect(header(page)).toContainText('One, Ann');
    await expect(header(page)).toContainText('01-Jan-1970');
    await expect(twoPeople(page)).toHaveCount(0);
  });
}

// ---------- 2: answers that are not a list ----------

const isIdSearch = (url: URL) => /\/studies$/.test(url.pathname) && !!url.searchParams.get('00100020');
const answers: [string, (r: Route) => Promise<void>][] = [
  ['null', r => r.fulfill({ json: null })],
  ['a web page with status 200', r => r.fulfill({ contentType: 'text/html', body: '<html><body>Sign in</body></html>' })],
  ['JSON that is cut off', r => r.fulfill({ contentType: 'application/dicom+json', body: '[{"0020000D":{"vr":"UI","Val' })],
];
for (const [what, answer] of answers) {
  test(`${what} instead of a list: reading view and worklist say that the search failed`, async ({ page }) => {
    await page.route(isIdSearch, answer);
    await read(page, reading);
    await expect(page.locator('[data-cy=lw-tray-not-checked]')).toHaveText('Could not check for priors', { timeout: 30_000 });

    await page.goto('/');
    const rows = page.locator('[data-cy=leniewer-worklist-row]');
    await expect(rows.first()).toBeVisible({ timeout: 30_000 });
    await expect(page.locator('[data-cy=lw-wl-no-others]')).toHaveText('Could not check for priors');
    await page.route(url => /\/studies$/.test(url.pathname), answer);
    await page.locator('[data-cy=leniewer-worklist-search]').fill('One');
    await expect(page.locator('[data-cy=leniewer-worklist]')).toContainText('Archive search failed');
    await expect(page.locator('[data-cy=leniewer-worklist]')).toContainText('Search failed');
    await expect(rows).toHaveCount(0);
  });

  test(`${what} instead of the series list is not "Series (0)"`, async ({ page }) => {
    await page.route(/\/studies\/[\d.]+\/series(\?|$)/, answer);
    await page.goto('/');
    await expect(page.locator('[data-cy=lw-wl-series-failed]')).toHaveText('The series list could not be loaded', { timeout: 30_000 });
    await expect(page.locator('[data-cy=leniewer-worklist-preview]')).not.toContainText('Series (0)');
  });
}

test('an archive that answers 204 has no other studies; that is not a failure', async ({ page }) => {
  await page.route(isIdSearch, r => r.fulfill({ status: 204, body: '' }));
  await page.goto('/');
  await expect(page.locator('[data-cy=lw-wl-no-others]')).toHaveText('No other studies with this ID', { timeout: 30_000 });
});

test('a series search that fails is said', async ({ page }) => {
  await page.route(/\/studies\/[\d.]+\/series(\?|$)/, r => r.fulfill({ status: 500, body: '' }));
  await page.goto('/');
  await expect(page.locator('[data-cy=lw-wl-series-failed]')).toBeVisible({ timeout: 30_000 });
});

// ---------- 3, 4, 5: a study found not to be the patient's ----------

/** Current and prior hung; the prior's PET series comes on Retry and is of another patient. */
async function openWithLateStranger(page: Page, ...more: string[]) {
  let down = true;
  await seriesBySeries(page);
  await page.route(new RegExp(`/studies/${petct}/series/[^/]+/metadata`), async r => {
    const response = await r.fetch();
    const rows: any[] = await response.json();
    const late = modality(rows[0]) === 'PT';
    if (late && down) return r.fulfill({ status: 500, body: '' });
    await r.fulfill({ response, json: rows.map(row => ({ ...row, ...(late ? BOB : ANN), ...ON('20260301') })) });
  });
  await read(page, reading, petct!, ...more);
  await expect(tags(page)).toHaveText(['Current', 'Prior'], { timeout: 30_000 });
  expect(await hung(page)).toEqual([reading, petct]);
  return async () => {
    down = false;
    await page.locator('[data-cy=lw-study-missing-retry]').click();
    await expect(page.locator('[data-cy=lw-tray-different]')).toBeVisible({ timeout: 20_000 });
  };
}
const activate = (page: Page, i: number) =>
  page.evaluate(n => {
    const { viewportGridService: grid } = (window as any).services;
    grid.setActiveViewportId([...grid.getState().viewports.keys()][n]);
  }, i);
const oneUp = (page: Page) => page.evaluate(() => (window as any).commandsManager.runCommand('toggleOneUp'));

test('it does not come back from one-up; the next prior takes the slot', async ({ page }) => {
  const retry = await openWithLateStranger(page, older);
  await activate(page, 0);
  await oneUp(page);
  await expect.poll(() => hung(page)).toEqual([reading]);
  await retry();
  await oneUp(page);
  await expect.poll(() => hung(page)).toEqual([reading, older]);
  await expect(tags(page)).toHaveText(['Current', 'Prior'], { timeout: 15_000 });
});

test('nor in a grid the reader chose; without another prior the pane says why', async ({ page }) => {
  const retry = await openWithLateStranger(page);
  await setLayout(page, '1x1');
  await expect.poll(() => hung(page)).toEqual([reading]);
  await retry();
  await setLayout(page, '1x2');
  await expect.poll(() => hung(page)).toEqual([reading, undefined]);
  await expect(slot(page)).toHaveText('Prior not opened');
});

for (const view of ['mpr', '3d']) {
  test(`nor on leaving ${view.toUpperCase()} of the current study`, async ({ page }) => {
    const retry = await openWithLateStranger(page, older);
    await page.locator(`[data-cy="leniewer.${view}"]`).click();
    await expect.poll(async () => (await hung(page)).length, { timeout: 20_000 }).toBeGreaterThan(2);
    await retry();
    await page.locator(`[data-cy="leniewer.${view}"]`).click();
    await expect.poll(() => hung(page), { timeout: 20_000 }).toEqual([reading, older]);
  });
}

test('opening MPR of the prior does not make it the reader’s choice', async ({ page }) => {
  const retry = await openWithLateStranger(page, older);
  await activate(page, 1);
  await page.locator('[data-cy="leniewer.mpr"]').click();
  await expect.poll(() => hung(page), { timeout: 20_000 }).toEqual([petct, petct, petct]);
  await retry();
  // Nothing of the view is left, so the reading arrangement is back.
  await expect.poll(() => hung(page), { timeout: 20_000 }).toEqual([reading, older]);
});

test('nor does putting it in a pane where the protocol hung it already', async ({ page }) => {
  const retry = await openWithLateStranger(page);
  await activate(page, 1);
  await page.locator('[data-cy=lw-tray-prior] [data-cy=lw-series-thumb]').first().click();
  await retry();
  await expect.poll(() => hung(page)).toEqual([reading, undefined]);
  await expect(slot(page)).toHaveText('Prior not opened');
});

test('put in a pane by hand while called a prior, it stays there and comes back nowhere else', async ({ page }) => {
  const retry = await openWithLateStranger(page);
  await setLayout(page, '1x1');
  await expect.poll(() => hung(page)).toEqual([reading]);
  await page.locator('[data-cy=lw-tray-prior] [data-cy=lw-series-thumb]').first().click();
  await expect.poll(() => hung(page)).toEqual([petct]);
  await retry();
  expect(await hung(page)).toEqual([petct]);
  await expect(tags(page)).toHaveText(['Different patient']);
  await setLayout(page, '1x2');
  await expect.poll(async () => (await hung(page)).length).toBe(2);
  expect((await hung(page)).filter(uid => uid === petct)).toHaveLength(1);
});

test('after eviction the slot hangs the next prior', async ({ page }) => {
  const retry = await openWithLateStranger(page, older);
  await retry();
  await expect.poll(() => hung(page)).toEqual([reading, older]);
  await expect(tags(page)).toHaveText(['Current', 'Prior'], { timeout: 15_000 });
  await expect(slot(page)).toHaveCount(0);
});

// ---------- 9: header ----------

for (const long of [false, true]) {
  test(`at 1024 px name, ID, birth date and sex are whole with both warnings up${long ? ', also when long' : ''}`, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    const [current, unconfirmed] = pairs.get(9)!;
    const name = long ? 'Wolfeschlegelsteinhausen^Maximiliana Alexandra' : 'One^Ann';
    if (long) {
      await page.route(new RegExp(`/studies/${current}/(series/[^/]+/)?metadata`), async r => {
        const response = await r.fetch();
        await r.fulfill({ response, json: (await response.json()).map((row: any) => ({ ...row, '00100010': pn(name) })) });
      });
    }
    await read(page, current, unconfirmed, pairs.get(18)![1]);
    await expect(header(page)).toContainText('Multiple patients', { timeout: 30_000 });
    if (!long) await expect(header(page)).toContainText('Patient not confirmed');
    const cut = await header(page).evaluate(el => {
      const box = el.getBoundingClientRect();
      const bar = el.closest('header')!.getBoundingClientRect();
      const whole = (e: Element) => {
        const b = e.getBoundingClientRect();
        return b.width > 0 && b.left >= box.left - 1 && b.right <= box.right + 1 && b.top >= Math.max(box.top, bar.top) - 1 && b.bottom <= Math.min(box.bottom, bar.bottom) + 1 &&
          [e, ...e.querySelectorAll('*')].every(x => x.scrollWidth <= x.clientWidth + 1 || getComputedStyle(x).display === 'inline');
      };
      const items = [...el.children];
      const wanted = [...items.filter(i => i.matches('.lw-chip--warning, [data-cy=lw-banner-name]')), ...items.filter(i => /^(MRN|DOB|Sex)/.test(i.textContent!))];
      return { count: wanted.length, cut: wanted.filter(i => !whole(i)).map(i => i.textContent) };
    });
    expect(cut.cut).toEqual([]);
    expect(cut.count).toBeGreaterThanOrEqual(long ? 5 : 6);
  });
}

// ---------- 10: the current study comes late ----------

test('a current study that comes on Retry is announced when another is in the only pane', async ({ page }) => {
  let down = true;
  await page.route(u => u.href.includes(`${reading}/metadata`), r => (down ? r.fulfill({ status: 500, body: '' }) : r.continue()));
  await read(page, reading, older);
  await expect(page.locator('[data-cy=lw-study-missing]')).toContainText('The current study could not be loaded', { timeout: 30_000 });
  await page.locator('[data-cy=lw-series-thumb]').first().click();
  await expect.poll(() => hung(page)).toEqual([older]);
  down = false;
  await page.locator('[data-cy=lw-study-missing-retry]').click();
  const arrived = page.locator('[data-cy=lw-current-arrived]');
  await expect(arrived).toContainText('The current study has arrived', { timeout: 20_000 });
  expect(await hung(page)).toEqual([older]);
  await expect(header(page)).toContainText('One, Ann');
  await page.locator('[data-cy=lw-current-show]').click();
  await expect.poll(() => hung(page), { timeout: 20_000 }).toContain(reading);
  await expect(tags(page).first()).toHaveText('Current', { timeout: 15_000 });
  await expect(arrived).toHaveCount(0);
});

// ---------- 11: key images ----------

test('the key image list says which study an image is of', async ({ page }) => {
  await read(page, reading, older);
  await expect(tags(page)).toHaveText(['Current', 'Prior'], { timeout: 30_000 });
  for (const i of [0, 1]) {
    await page.locator('[data-cy=viewport-pane]').nth(i).click({ position: { x: 200, y: 200 } });
    await expect(page.locator('[data-cy=viewport-pane]').nth(i)).toHaveAttribute('data-is-active', 'true');
    await page.keyboard.press('k');
    await expect(page.locator('[data-cy=leniewer-key-image-badge]')).toHaveCount(i + 1);
  }
  await page.locator('[data-cy=keyImages-btn]').click();
  await expect(page.locator('[data-cy=lw-key-image-relation]')).toHaveText(['Current', 'Prior']);
});

// ---------- 15: export ----------

test('the whole study cannot be exported as DICOM while series are still loading', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 }); // the ribbon has the Export button
  await seriesBySeries(page);
  const held: Route[] = [];
  let answer: 'fail' | 'wait' = 'fail';
  await page.route(new RegExp(`/studies/${petct}/series/[^/]+/metadata`), async r => {
    const response = await r.fetch();
    const rows: any[] = await response.json();
    if (modality(rows[0]) !== 'PT') return r.fulfill({ response, json: rows });
    if (answer === 'fail') return r.fulfill({ status: 500, body: '' });
    held.push(r);
  });
  await read(page, petct!);
  // One series failed; after Retry it is on its way.
  await expect(page.locator('[data-cy=lw-study-missing]')).toBeVisible({ timeout: 30_000 });
  answer = 'wait';
  await page.locator('[data-cy=lw-study-missing-retry]').click();
  await expect.poll(() => held.length).toBeGreaterThan(0);
  await page.locator('[data-cy="leniewer.export"]').click();
  const dialog = page.locator('[data-cy=lw-export]');
  await dialog.locator('[data-cy=lw-export-scope]').selectOption('study');
  await expect(dialog.locator('[data-cy=lw-export-dicom]')).toBeDisabled();
  await expect(dialog.locator('[data-cy=lw-export-progress]')).toHaveText('This study is still loading. The whole study can be exported when every series is here.');
  await Promise.all(held.map(r => r.continue()));
  await expect(dialog.locator('[data-cy=lw-export-dicom]')).toBeEnabled({ timeout: 20_000 });
  await expect(dialog.locator('[data-cy=lw-export-progress]')).toHaveText('');
});

// ---------- 16: a report in text ----------

test('a structured report in text says whose it is', async ({ page }) => {
  await page.route(new RegExp(`/studies/${petct}/metadata`), async r => {
    const response = await r.fetch();
    const rows: any[] = await response.json();
    const code = (meaning: string) => ({ vr: 'SQ', Value: [{ '00080100': { vr: 'SH', Value: ['1'] }, '00080102': { vr: 'SH', Value: ['99T'] }, '00080104': { vr: 'LO', Value: [meaning] } }] });
    const report = {
      ...rows.find(row => modality(row) === 'PT'),
      '00080016': { vr: 'UI', Value: ['1.2.840.10008.5.1.4.1.1.88.11'] },
      '00080060': { vr: 'CS', Value: ['SR'] },
      '0008103E': { vr: 'LO', Value: ['Text report'] },
      '0040A040': { vr: 'CS', Value: ['CONTAINER'] },
      '0040A043': code('Imaging report'),
      '0040A050': { vr: 'CS', Value: ['SEPARATE'] },
      '0040A730': { vr: 'SQ', Value: [{ '0040A010': { vr: 'CS', Value: ['CONTAINS'] }, '0040A040': { vr: 'CS', Value: ['TEXT'] }, '0040A043': code('Finding'), '0040A160': { vr: 'UT', Value: ['Nothing abnormal'] } }] },
    };
    await r.fulfill({ response, json: [...rows.filter(row => modality(row) === 'CT'), report].map(row => ({ ...row, ...ANN })) });
  });
  await read(page, petct!);
  await expect(page.locator('[data-cy=lw-series-thumb]')).toHaveCount(2, { timeout: 30_000 });
  await thumb(page, 'SR').click();
  const pane = page.locator('[data-cy=lw-text-report]');
  await expect(pane).toContainText('Nothing abnormal', { timeout: 15_000 });
  await expect(pane.locator('[data-cy=lw-item-identity]')).toContainText('One, Ann');
  await expect(pane.locator('[data-cy=lw-item-identity]')).toContainText('ID LENIEWER-PM-01');
  await expect(pane.locator('[data-cy=lw-item-identity]')).toContainText('Text report');
});
