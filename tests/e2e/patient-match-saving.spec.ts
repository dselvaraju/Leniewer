import { expect, Page, test } from '@playwright/test';

/**
 * Rule 14 of patient-match-and-order: what may leave the viewer from a study
 * whose series disagree on the patient, and that the screen follows every
 * change. The archive's answers are rewritten on the way, and what is sent to
 * it is caught, so it never changes.
 */
const petct = process.env.LENIEWER_PETCT_STUDY;
const pair = (process.env.LENIEWER_MATCH_STUDIES ?? '')
  .split('/')
  .find(p => p.startsWith('1:'))
  ?.slice(2)
  .split(',');

test.skip(!petct || !pair, 'Set the fixture study UIDs');
test.use({ viewport: { width: 1440, height: 1000 } });

const pn = (Alphabetic: string) => ({ vr: 'PN', Value: [{ Alphabetic }] });
const lo = (v: string) => ({ vr: 'LO', Value: [v] });
const da = (v: string) => ({ vr: 'DA', Value: [v] });
const ANN = { '00100010': pn('One^Ann'), '00100020': lo('LENIEWER-PM-01'), '00100030': da('19700101'), '00100040': { vr: 'CS', Value: ['F'] } };
const BOB = { ...ANN, '00100010': pn('Two^Bob'), '00100030': da('19800101') };
const NOBODY = { '00100010': { vr: 'PN' }, '00100020': { vr: 'LO' }, '00100030': { vr: 'DA' }, '00100040': { vr: 'CS' } };

const modality = (row: any) => row['00080060']?.Value?.[0];
const header = (page: Page) => page.locator('[data-cy=leniewer-patient-banner]');
const thumb = (page: Page, text: string) => page.locator('[data-cy=lw-series-thumb]', { hasText: text });
const twoPeople = (page: Page) => page.locator('[data-cy=lw-two-people]');
const differ = (page: Page) => page.locator('[data-cy=lw-details-differ]');
const question = (page: Page) => page.locator('[data-cy=lw-saving-question]');
const findings = (page: Page) => page.locator('[data-cy=leniewer-report-findings]');

/** The PET/CT study, with other patient tags for the CT and for the PET. */
async function open(page: Page, ct: object, pt: object, before: string[] = []) {
  await page.route(new RegExp(`/studies/${petct}/(series/[^/]+/)?metadata`), async r => {
    const response = await r.fetch();
    const rows: any[] = await response.json();
    await r.fulfill({ response, json: rows.map(row => ({ ...row, ...(modality(row) === 'PT' ? pt : ct) })) });
  });
  const stored: string[] = [];
  await page.route(u => /\/studies(\/[\d.]+)?$/.test(u.pathname), async r => {
    if (r.request().method() !== 'POST') return r.fallback();
    stored.push(r.request().postDataBuffer()!.toString('latin1'));
    await r.fulfill({ json: {} });
  });
  await page.goto(`/reading?StudyInstanceUIDs=${[...before, petct].join(',')}`);
  await expect(thumb(page, 'PT')).toHaveCount(1, { timeout: 30_000 });
  await expect(header(page)).toBeVisible();
  return stored;
}
async function writeReport(page: Page, text = 'A finding') {
  await page.locator('[data-cy=report-btn]').click();
  await findings(page).fill(text);
}
/** Flags the image in the first pane. */
async function flag(page: Page) {
  await page.locator('[data-cy=viewport-pane]').first().click({ position: { x: 200, y: 200 } });
  await expect(page.locator('[data-cy=viewport-pane]').first()).toContainText(/I:\d+/, { timeout: 15_000 });
  await page.keyboard.press('k');
  await expect(page.locator('[data-cy=leniewer-key-image-badge]').first()).toBeVisible();
}
const toast = (page: Page, text: string) => page.locator('[role=alert]', { hasText: text });

test('a report on a study of two people is refused, and the draft stays', async ({ page }) => {
  const stored = await open(page, ANN, BOB);
  await expect(twoPeople(page)).toBeVisible();
  await writeReport(page);
  await expect(page.locator('[data-cy=lw-report-refused]')).toContainText('cannot be saved to the archive');
  for (const button of ['save', 'final']) {
    await page.locator(`[data-cy=leniewer-report-${button}]`).click();
    await expect(toast(page, 'more than one patient in this study. Nothing was sent')).toBeVisible();
    await page.getByRole('button', { name: 'Dismiss' }).click();
    await expect(page.locator('[role=alert]')).toHaveCount(0);
  }
  await expect(page.locator('[data-cy=leniewer-report-status]')).toHaveText('Draft on this workstation. Not saved to the archive.');
  expect(stored).toHaveLength(0);
  await page.reload();
  await expect(twoPeople(page)).toBeVisible({ timeout: 30_000 });
  await page.locator('[data-cy=report-btn]').click();
  await expect(findings(page)).toHaveValue('A finding');
});

test('key images: nothing is sent, not even of another study, when one study is of two people', async ({ page }) => {
  const stored = await open(page, ANN, BOB, [pair![0]]);
  await flag(page);
  await thumb(page, 'PT').click();
  await expect(page.locator('[data-cy=viewport-pane]').first()).toContainText(/PT/, { timeout: 15_000 });
  await flag(page);
  await page.locator('[data-cy=keyImages-btn]').click();
  await expect(page.locator('[data-cy=leniewer-key-image-entry]')).toHaveCount(2);
  await expect(page.locator('[data-cy=lw-key-images-refused]')).toContainText('More than one patient in one study');
  await page.locator('[data-cy=leniewer-key-images-save]').click();
  await expect(toast(page, 'Nothing was sent')).toBeVisible();
  expect(stored).toHaveLength(0);
  await expect(page.locator('[data-cy=leniewer-key-image-entry]')).toHaveCount(2);
  // Without the images of that study the other one is saved.
  await page.getByRole('button', { name: 'Remove key image' }).last().click();
  await expect(page.locator('[data-cy=lw-key-images-refused]')).toHaveCount(0);
  await page.locator('[data-cy=leniewer-key-images-save]').click();
  await expect.poll(() => stored.length).toBe(1);
  expect(stored[0]).toContain(pair![0]);
  expect(stored[0]).not.toContain(petct);
});

test('one identifier that contradicts: said, asked about with both versions, then saved as the first', async ({ page }) => {
  const stored = await open(page, { ...ANN, '00100020': lo('12345') }, { ...ANN, '00100020': lo('0012345') });
  await expect(differ(page)).toHaveText('Patient details differ between series');
  await expect(twoPeople(page)).toHaveCount(0);
  await expect(thumb(page, 'PT').locator('[data-cy=lw-series-stranger]')).toContainText('different ID');
  await flag(page);
  await writeReport(page);
  await expect(page.locator('[data-cy=lw-report-refused]')).toHaveCount(0);

  const asked = async () => {
    await expect(question(page).locator('[data-cy=lw-saving-as]')).toHaveText(/One, Ann, 01-Jan-1970, F, ID 12345$/);
    await expect(question(page).locator('[data-cy=lw-saving-others]')).toHaveText(/One, Ann, 01-Jan-1970, F, ID 0012345$/);
  };
  await page.locator('[data-cy=leniewer-report-final]').click();
  await asked();
  await page.locator('[data-cy=lw-saving-cancel]').click();
  await expect(question(page)).toHaveCount(0);
  await expect(page.locator('[data-cy=leniewer-report-status]')).toHaveText('Draft on this workstation. Not saved to the archive.');
  await page.locator('[data-cy=leniewer-report-final]').click();
  await asked();
  await page.keyboard.press('Escape');
  await expect(question(page)).toHaveCount(0);
  expect(stored).toHaveLength(0);

  await page.locator('[data-cy=leniewer-report-final]').click();
  await page.locator('[data-cy=lw-saving-go]').click();
  await expect(page.locator('[data-cy=leniewer-report-status]')).toHaveText('Saved to the archive as final (not signed).');
  expect(stored).toHaveLength(1);
  expect(stored[0]).toContain('12345');
  expect(stored[0]).not.toContain('0012345');

  await page.locator('[data-cy=keyImages-btn], [role=tab]:has-text("Key")').first().click();
  await page.locator('[data-cy=leniewer-key-images-save]').click();
  await asked();
  await page.locator('[data-cy=lw-saving-go]').click();
  await expect.poll(() => stored.length).toBe(2);
  expect(stored[1]).not.toContain('0012345');
});

for (const [what, blank] of [['CT', 'ct'], ['PET', 'pt']]) {
  test(`a report is saved with the name in the header when the ${what} series has none`, async ({ page }) => {
    const stored = await open(page, blank === 'ct' ? NOBODY : ANN, blank === 'pt' ? NOBODY : ANN);
    await expect(header(page)).toContainText('One, Ann');
    await expect(differ(page)).toHaveCount(0);
    await writeReport(page);
    await page.locator('[data-cy=leniewer-report-save]').click();
    await expect.poll(() => stored.length).toBe(1);
    for (const value of ['One^Ann', 'LENIEWER-PM-01', '19700101']) expect(stored[0]).toContain(value);
  });
}

test('names that only could not be compared say nothing and do not ask', async ({ page }) => {
  const stored = await open(page, { ...ANN, '00100010': pn('Smith^Ann^M') }, { ...ANN, '00100010': pn('Smith^Ann^Marie'), '00100030': da('19000101') });
  await expect(twoPeople(page)).toHaveCount(0);
  await expect(differ(page)).toHaveCount(0);
  await expect(page.locator('[data-cy=lw-series-stranger]')).toHaveCount(0);
  await writeReport(page);
  await page.locator('[data-cy=leniewer-report-save]').click();
  await expect.poll(() => stored.length).toBe(1);
  await expect(question(page)).toHaveCount(0);
});

const panesHold = (page: Page) =>
  page.evaluate(() => [...(window as any).services.viewportGridService.getState().viewports.values()].map((v: any) => v.displaySetInstanceUIDs.length));

test('fusion of two people is refused with the reason', async ({ page }) => {
  await open(page, ANN, BOB);
  await thumb(page, 'CT').click();
  await page.locator('[data-cy=viewport-pane]').first().click({ position: { x: 200, y: 200 } });
  const button = page.locator('[data-cy="leniewer.fusion"]');
  await expect(button).toBeDisabled();
  await button.hover({ force: true });
  await expect(page.locator('[data-cy=lw-tooltip]')).toContainText('name different patients');
  // Nor by its command, which other menus use.
  await page.keyboard.press('Control+k');
  await page.keyboard.type('Fusion');
  await page.keyboard.press('Enter');
  await page.waitForTimeout(1_000);
  expect(Math.max(...(await panesHold(page)))).toBe(1);
  await expect(page.locator('[data-cy=leniewer-fusion-badge]')).toHaveCount(0);
});

test('a whole study of two people is not de-identified; one series, or the originals, can be exported', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 });
  await open(page, ANN, BOB);
  await expect(twoPeople(page)).toBeVisible();
  await page.locator('[data-cy=viewport-pane]').first().click({ position: { x: 200, y: 200 } });
  await page.locator('[data-cy="leniewer.export"]').click();
  const go = page.locator('[data-cy=lw-export-dicom]');
  await expect(go).toBeEnabled();
  await page.locator('[data-cy=lw-export-scope]').selectOption('study');
  await expect(go).toBeDisabled();
  await expect(page.locator('[data-cy=lw-export-progress]')).toContainText('More than one patient in this study');
  await page.locator('[data-cy=lw-export-deidentify]').click();
  await expect(go).toBeEnabled();
});

test('a second person who comes in an object that is no series is noticed', async ({ page }) => {
  await open(page, ANN, ANN);
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null);
  // Until nothing else gives the screen a reason to look again.
  await page.waitForTimeout(3_000);
  await expect(twoPeople(page)).toHaveCount(0);
  // The study is asked for again and now has a key object, which is kept out of the series list.
  await page.route(new RegExp(`/studies/${petct}/(series/[^/]+/)?metadata`), async r => {
    const response = await r.fetch();
    const [row] = await response.json();
    const ui = (v: string) => ({ vr: 'UI', Value: [v] });
    const ko = { ...row, ...BOB, '00080016': ui('1.2.840.10008.5.1.4.1.1.88.59'), '00080018': ui('2.25.1002'), '0020000E': ui('2.25.1001'), '00080060': { vr: 'CS', Value: ['KO'] } };
    await r.fulfill({ response, json: [ko] });
  });
  await page.evaluate(async uid => {
    const [source] = (window as any).services.displaySetService.extensionManager.getActiveDataSource();
    // The engine files its answers under the name of the source too.
    source.deleteStudyMetadataPromise(`${source.getConfig().name}:${uid}`);
    await source.retrieve.series.metadata({ StudyInstanceUID: uid });
  }, petct!);
  await expect(twoPeople(page)).toBeVisible({ timeout: 5_000 });
  await expect(page.locator('[data-cy=lw-series-thumb]')).toHaveCount(2);
});

test('header, slot labels and series list follow panes that are changed by code', async ({ page }) => {
  await open(page, ANN, BOB);
  await expect(twoPeople(page)).toBeVisible();
  const put = (what: string | null) =>
    page.evaluate(m => {
      const { viewportGridService: grid, displaySetService } = (window as any).services;
      const ds = displaySetService.getActiveDisplaySets().find((d: any) => d.Modality === m);
      grid.setDisplaySetsForViewports([
        { viewportId: grid.getActiveViewportId(), displaySetInstanceUIDs: ds ? [ds.displaySetInstanceUID] : [], displaySetOptions: [{ id: 'priorDisplaySetId' }] },
      ]);
    }, what);
  const shown = (m: string) => expect(thumb(page, m)).toHaveAttribute('data-active', 'true', { timeout: 3_000 });
  for (let i = 0; i < 6; i++) {
    await put('PT');
    await expect(page.locator('[data-cy=lw-banner-name]')).toHaveText('Two, Bob', { timeout: 3_000 });
    await shown('PT');
    await put(null);
    await expect(page.locator('[data-cy=lw-empty-slot]')).toHaveCount(1, { timeout: 3_000 });
    await put('CT');
    await expect(page.locator('[data-cy=lw-empty-slot]')).toHaveCount(0, { timeout: 3_000 });
    await expect(page.locator('[data-cy=lw-banner-name]')).toHaveText('One, Ann', { timeout: 3_000 });
    await shown('CT');
  }
});

test('at 1024 px a name of 67 letters wraps and is whole, and so is the study date', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  const [family, given] = ['Wolfeschlegelsteinhausenbergerdorff', 'Maximiliana Alexandra Bernadette'];
  const long = { ...ANN, '00100010': pn(`${family}^${given}`) };
  await open(page, long, long);
  const name = page.locator('[data-cy=lw-banner-name]');
  await expect(name).toHaveText(`${family}, ${given}`);
  const cut = await header(page).evaluate(el => {
    const bar = el.closest('header')!.getBoundingClientRect();
    const isCut = (e: Element) => {
      const range = document.createRange();
      range.selectNodeContents(e);
      const text = range.getBoundingClientRect();
      const box = e.parentElement!.getBoundingClientRect();
      return e.scrollWidth > e.clientWidth + 1 || getComputedStyle(e).textOverflow === 'ellipsis' && e.matches('[data-cy=lw-banner-name]') ||
        text.right > Math.min(bar.right, box.right) + 1 || text.bottom > bar.bottom + 1 || text.top < bar.top - 1;
    };
    const date = [...el.querySelectorAll('div')].find(d => /^Date/.test(d.textContent!) && d.children.length === 2)!;
    return { name: isCut(el.querySelector('[data-cy=lw-banner-name]')!), date: isCut(date) };
  });
  expect(cut).toEqual({ name: false, date: false });
});

// ---------- The question itself ----------

const NORTH_SOUTH = [{ ...ANN, '00100020': lo('12345') }, { ...ANN, '00100020': lo('0012345') }] as const;
const final = (page: Page) => page.locator('[data-cy=leniewer-report-final]');
const status = (page: Page) => page.locator('[data-cy=leniewer-report-status]');
const DRAFT = 'Draft on this workstation. Not saved to the archive.';

test('leaving the study cancels the question, and nothing is sent', async ({ page }) => {
  // From the worklist within the app, so that Back does not load the page anew.
  const inApp = async () => {
    await page.evaluate(url => {
      history.pushState({}, '', url);
      dispatchEvent(new PopStateEvent('popstate', { state: {} }));
    }, `/reading?StudyInstanceUIDs=${petct}`);
    await expect(thumb(page, 'PT')).toHaveCount(1, { timeout: 30_000 });
  };
  const stored = await open(page, ...NORTH_SOUTH);
  await page.goto('/');
  await inApp();
  await page.evaluate(() => ((window as any).__SAME_PAGE__ = true));
  await writeReport(page);
  await final(page).click();
  await expect(question(page)).toBeVisible();
  await page.goBack();
  await expect(header(page)).toHaveCount(0);
  await expect(question(page)).toHaveCount(0);
  expect(await page.evaluate(() => (window as any).__SAME_PAGE__)).toBe(true);
  await page.waitForTimeout(500);
  expect(stored).toHaveLength(0);
  // The draft is there on return, and can be saved.
  await inApp();
  await page.locator('[data-cy=report-btn]').click();
  await expect(findings(page)).toHaveValue('A finding');
  await expect(status(page)).toHaveText(DRAFT);
  await final(page).click();
  await page.locator('[data-cy=lw-saving-go]').click();
  await expect.poll(() => stored.length).toBe(1);
});

test('Escape works from the first moment the question is in the page', async ({ page }) => {
  const stored = await open(page, ...NORTH_SOUTH);
  await writeReport(page);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 10 });
  // Pressed in the very change that puts the question there, before anything can follow it.
  await page.evaluate(() => {
    new MutationObserver((_, o) => {
      if (!document.querySelector('[data-cy=lw-saving-question]')) return;
      o.disconnect();
      (window as any).__PRESSED__ = true;
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
    }).observe(document.body, { childList: true, subtree: true });
  });
  await final(page).click();
  await page.waitForFunction(() => (window as any).__PRESSED__);
  await expect(question(page)).toHaveCount(0);
  // And with the real key, on a slow machine, again and again.
  for (let i = 0; i < 3; i++) {
    await final(page).click();
    await question(page).waitFor();
    await page.keyboard.press('Escape');
    await expect(question(page)).toHaveCount(0);
  }
  await expect(status(page)).toHaveText(DRAFT);
  expect(stored).toHaveLength(0);
});

test('two names that read the same are told apart, on screen and in print', async ({ page }) => {
  await open(page, ANN, { ...ANN, '00100010': pn('One, Ann') });
  await writeReport(page);
  await final(page).click();
  await expect(question(page).locator('[data-cy=lw-saving-as]')).toContainText('One, Ann (sent as "One^Ann"), 01-Jan-1970');
  await expect(question(page).locator('[data-cy=lw-saving-others]')).toContainText('different name: One, Ann (sent as "One, Ann"), 01-Jan-1970');
  await page.keyboard.press('Escape');
  await page.evaluate(() => ((window as any).__LENIEWER_NO_PRINT_DIALOG__ = true));
  await page.locator('[data-cy=leniewer-report-print]').click();
  const printed = page.frameLocator('#leniewer-report-print').locator('[data-cy=report-details-differ]');
  await expect(printed).toContainText('Printed as: One, Ann (sent as "One^Ann")');
  await expect(printed).toContainText('Other series say: different name: One, Ann (sent as "One, Ann")');
});

test('key images carry the ID issuer that the question names', async ({ page }) => {
  const stored = await open(page, { ...ANN, '00100021': lo('North') }, { ...ANN, '00100021': lo('South') });
  await flag(page);
  await page.locator('[data-cy=keyImages-btn]').click();
  await page.locator('[data-cy=leniewer-key-images-save]').click();
  await expect(question(page).locator('[data-cy=lw-saving-as]')).toContainText('ID issuer North');
  await page.locator('[data-cy=lw-saving-go]').click();
  await expect.poll(() => stored.length).toBe(1);
  expect(stored[0]).toContain('North');
  expect(stored[0]).not.toContain('South');
});

/** Each series asked for by itself. The PET fails; after `retry` it is on its way until `answer` gives it these tags. */
async function openWithoutPet(page: Page) {
  let answer!: (pt: object) => void;
  const pet = new Promise<object>(resolve => (answer = resolve));
  let down = true;
  await page.route('**/app-config.js*', async r => {
    const response = await r.fetch();
    await r.fulfill({ response, body: `${await response.text()}\nwindow.config.dataSources[0].configuration.enableStudyLazyLoad = true;` });
  });
  await page.route(new RegExp(`/studies/${petct}/series/[^/]+/metadata`), async r => {
    const response = await r.fetch();
    const rows: any[] = await response.json();
    const late = modality(rows[0]) === 'PT';
    if (late && down) return r.fulfill({ status: 500, body: '' });
    const tags = late ? await pet : ANN;
    await r.fulfill({ response, json: rows.map(row => ({ ...row, ...tags })) });
  });
  const stored: string[] = [];
  await page.route(u => /\/studies(\/[\d.]+)?$/.test(u.pathname), async r => {
    if (r.request().method() !== 'POST') return r.fallback();
    stored.push(r.request().postDataBuffer()!.toString('latin1'));
    await r.fulfill({ json: {} });
  });
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await expect(thumb(page, 'CT')).toHaveCount(1, { timeout: 30_000 });
  const again = page.locator('[data-cy=lw-study-missing-retry]');
  await expect(again).toBeVisible({ timeout: 20_000 });
  await writeReport(page);
  const retry = async () => {
    down = false;
    await again.click();
  };
  return { stored, retry, answer };
}
const unchecked = (page: Page) => question(page).locator('[data-cy=lw-saving-unchecked]');

test('a series that failed to load is named before the report is saved', async ({ page }) => {
  const { stored } = await openWithoutPet(page);
  for (const button of ['save', 'final']) {
    await page.locator(`[data-cy=leniewer-report-${button}]`).click();
    await expect(question(page)).toContainText('Not every series was checked');
    await expect(unchecked(page)).toHaveText('1 series could not be loaded, so it was not checked.');
    await expect(question(page).locator('[data-cy=lw-saving-as]')).toContainText('One, Ann, 01-Jan-1970');
    await expect(question(page).locator('[data-cy=lw-saving-others]')).toHaveCount(0);
    await page.locator('[data-cy=lw-saving-cancel]').click();
    await expect(question(page)).toHaveCount(0);
  }
  await expect(status(page)).toHaveText(DRAFT);
  expect(stored).toHaveLength(0);
  await final(page).click();
  await page.locator('[data-cy=lw-saving-go]').click();
  await expect.poll(() => stored.length).toBe(1);
});

test('a series that comes while the question is open is checked before anything is sent', async ({ page }) => {
  const { stored, retry, answer } = await openWithoutPet(page);
  await retry();
  await final(page).click();
  await expect(unchecked(page)).toHaveText('1 series is still loading, so it was not checked.');
  answer({ ...ANN, '00100030': da('19800101') });
  await expect(thumb(page, 'PT')).toHaveCount(1, { timeout: 20_000 });
  await page.locator('[data-cy=lw-saving-go]').click();
  await expect(question(page).locator('[data-cy=lw-saving-others]')).toContainText('different birth date: One, Ann, 01-Jan-1980');
  await expect(unchecked(page)).toHaveCount(0);
  expect(stored).toHaveLength(0);
  await page.locator('[data-cy=lw-saving-go]').click();
  await expect(status(page)).toHaveText('Saved to the archive as final (not signed).');
  expect(stored).toHaveLength(1);
});

test('a stored report is said to need checking, under its name, when a second person comes', async ({ page }) => {
  const { stored, retry, answer } = await openWithoutPet(page);
  await final(page).click();
  await page.locator('[data-cy=lw-saving-go]').click();
  await expect.poll(() => stored.length).toBe(1);
  await retry();
  answer(BOB);
  const refused = page.locator('[data-cy=lw-report-refused]');
  await expect(refused).toHaveText(
    'More than one patient in this study. The saved report is in the archive under the name One, Ann and needs checking.',
    { timeout: 20_000 }
  );
  await findings(page).fill('Changed');
  await expect(refused).toContainText('Your changes cannot be saved to the archive and stay on this workstation.');
});
