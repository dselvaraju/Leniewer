import { expect, Page, test } from '@playwright/test';

/** Panes that scroll together (docs/features/compare-and-small-screens.md, A). Synthetic fixtures. */
const { LENIEWER_PETCT_STUDY: petct, LENIEWER_CURRENT_STUDY: current, LENIEWER_PRIOR_STUDY: prior, LENIEWER_OTHER_PATIENT_STUDY: other } = process.env;
test.skip(!petct || !current || !prior || !other, 'Set the fixture study UIDs');

const panes = (page: Page) => page.locator('[data-cy=viewport-pane]');
const words = (page: Page, n: number) => panes(page).nth(n).locator('[data-cy=lw-together]');
const BY_POSITION = 'Scrolling together by position';

async function open(page: Page, uids: string) {
  await page.goto(`/reading?StudyInstanceUIDs=${uids}`);
  await page.waitForFunction(() => (window as any).cornerstone?.getEnabledElements().some((e: any) => e.viewport.getCornerstoneImage?.()), undefined, { timeout: 30_000 });
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible();
  // All are open, and the viewer has hung them, before the test hangs its own.
  await page.waitForFunction(list => list.every(uid => (window as any).services.displaySetService.getActiveDisplaySets().some((d: any) => d.StudyInstanceUID === uid)), uids.split(','));
  await page.waitForTimeout(1000);
}
/** Puts series side by side by their modality or study, as the reader does by dragging. */
async function hang(page: Page, by: { modality?: string; study?: string }[]) {
  if ((await panes(page).count()) !== by.length) {
    await page.evaluate(numCols => (window as any).commandsManager.run('setViewportGridLayout', { numRows: 1, numCols }), by.length);
    await expect(panes(page)).toHaveCount(by.length);
    await page.waitForTimeout(500);
  }
  await page.evaluate(list => {
    const { viewportGridService: grid, displaySetService } = (window as any).services;
    const sets = displaySetService.getActiveDisplaySets();
    const ids = [...grid.getState().viewports.keys()];
    const found = list.map(w => sets.find((d: any) => (!w.modality || d.Modality === w.modality) && (!w.study || d.StudyInstanceUID === w.study) && d.numImageFrames > 1));
    const now = [...grid.getState().viewports.values()].map((v: any) => v.displaySetInstanceUIDs[0]);
    const change = found.map((d: any, i: number) => ({ viewportId: ids[i], displaySetInstanceUIDs: [d.displaySetInstanceUID] }));
    grid.setDisplaySetsForViewports(change.filter((c: any, i: number) => c.displaySetInstanceUIDs[0] !== now[i]));
    grid.setActiveViewportId(ids[0]);
  }, by);
  for (let i = 0; i < by.length; i++) await expect(panes(page).nth(i)).toContainText(/\d+ \/ \d+/, { timeout: 20_000 });
  await page.waitForTimeout(500);
}
/** Where the middle of the picture in a pane lies, from its file, and the step of its series. */
const place = (page: Page, n: number) =>
  page.evaluate(i => {
    const { viewportGridService: grid, cornerstoneViewportService } = (window as any).services;
    const v = cornerstoneViewportService.getCornerstoneViewport([...grid.getState().viewports.keys()][i]);
    const z = (id: string) => Number((window as any).cornerstone.metaData.get('instance', id).ImagePositionPatient[2]);
    const all = v.getImageIds().map(z).sort((a: number, b: number) => a - b);
    return { z: z(v.getCornerstoneImage().imageId), step: all[1] - all[0], first: all[0], last: all.at(-1) as number };
  }, n);
async function wheel(page: Page, n: number, notches: number) {
  const b = (await panes(page).nth(n).boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  for (let i = 0; i < Math.abs(notches); i++) await page.mouse.wheel(0, Math.sign(notches) * 100);
}

test('J: two series of one frame of reference follow each other by position, either way, and the words are true', async ({ page }) => {
  await open(page, petct!);
  await hang(page, [{ modality: 'CT' }, { modality: 'PT' }]);
  await expect(words(page, 0)).toHaveCount(0);
  await panes(page).first().click({ position: { x: 200, y: 300 } });
  await page.keyboard.press('j');
  for (const i of [0, 1]) await expect(words(page, i)).toContainText(BY_POSITION);
  for (const [pane, notches] of [[0, 3], [1, 2], [0, 4], [1, -3]] as const) {
    await wheel(page, pane, notches);
    await expect.poll(async () => {
      const [a, b] = [await place(page, 0), await place(page, 1)];
      return Math.abs(a.z - b.z) <= (pane ? a : b).step / 2 + 0.01;
    }).toBe(true);
    for (const i of [0, 1]) await expect(words(page, i)).toContainText(BY_POSITION);
  }
  await page.keyboard.press('j');
  await expect(words(page, 0)).toHaveCount(0);
  const before = (await place(page, 1)).z;
  await wheel(page, 0, 3);
  await page.waitForTimeout(500);
  expect((await place(page, 1)).z).toBe(before);
});

test('one pane can scroll alone, and comes back to the others', async ({ page }) => {
  await open(page, petct!);
  await hang(page, [{ modality: 'CT' }, { modality: 'PT' }]);
  await panes(page).first().click({ position: { x: 200, y: 300 } });
  await page.keyboard.press('j');
  const link = page.locator('[data-cy=lw-rail-link]').nth(1);
  await expect(link).toHaveAttribute('aria-pressed', 'true');
  await link.click();
  await expect(link).toHaveAttribute('aria-pressed', 'false');
  await expect(words(page, 1)).toContainText('Scrolls alone');
  const before = (await place(page, 1)).z;
  await wheel(page, 0, 4);
  await page.waitForTimeout(500);
  expect((await place(page, 1)).z).toBe(before);
  await link.click();
  await expect(words(page, 1)).toContainText(BY_POSITION);
  expect((await place(page, 1)).z).not.toBe(before);
  // Shift J does the same for the active pane.
  await page.keyboard.press('Shift+J');
  await expect(words(page, 0)).toContainText('Scrolls alone');
});

test('safety: nothing follows across patients, or without a match, and the panes say why', async ({ page }) => {
  await open(page, `${current},${prior},${other}`);
  await hang(page, [{ study: current }, { study: other }]);
  await expect(panes(page).nth(1).locator('[data-cy=lw-viewport-study-tag]')).toHaveAttribute('data-relation', 'different');
  await panes(page).first().click({ position: { x: 200, y: 300 } });
  await page.keyboard.press('j');
  await expect(words(page, 1)).toContainText('Scrolls alone: different patient');
  const before = (await place(page, 1)).z;
  await wheel(page, 0, 5);
  await page.waitForTimeout(500);
  expect((await place(page, 1)).z).toBe(before);
  await hang(page, [{ study: current }, { study: prior }]);
  await expect(words(page, 1)).toContainText('Scrolls alone: slices not matched');
  await page.locator('[data-cy=lw-dock-compare]').click();
  await expect(page.getByText('On, no pane can follow: slices not matched')).toBeVisible();
});

test('M: slices matched by hand hold for the two scans, and Cancel keeps the earlier match', async ({ page }) => {
  await open(page, `${current},${prior}`);
  await hang(page, [{ study: current }, { study: prior }]);
  await panes(page).first().click({ position: { x: 200, y: 300 } });
  await page.keyboard.press('j');
  const bar = page.locator('[data-cy=lw-match-bar]');
  await expect(bar).toBeVisible();
  await wheel(page, 0, 9);
  await wheel(page, 1, 4);
  await expect(page.locator('[data-cy=lw-match-slices]')).toHaveText('Current 10 · Prior 5');
  const image = (n: number) => panes(page).nth(n).locator('[data-part=n]');
  await page.keyboard.press('m');
  await expect(bar).toHaveCount(0);
  for (const i of [0, 1]) await expect(words(page, i)).toContainText('Scrolling together from the slices you matched');
  await wheel(page, 0, 6);
  await expect(image(1)).toHaveText(/^11 \//);
  await wheel(page, 1, -3);
  await expect(image(0)).toHaveText(/^13 \//);

  // Past the end of the prior it says so, and joins again by itself.
  await wheel(page, 0, -12);
  await expect(image(0)).toHaveText(/^1 \//);
  await expect(words(page, 1)).toContainText('Not together: no slice at this place');
  await wheel(page, 0, 12);
  await expect(words(page, 1)).toContainText('from the slices you matched');
  await expect(image(1)).toHaveText(/^8 \//);

  // Match again: free while the bar is open, as before after Cancel.
  await page.keyboard.press('m');
  await expect(bar).toBeVisible();
  await wheel(page, 1, 5);
  await expect(image(0)).toHaveText(/^13 \//);
  await page.keyboard.press('Escape');
  await expect(bar).toHaveCount(0);
  await expect(image(0)).toHaveText(/^18 \//);
  await page.locator('[data-cy=lw-dock-compare]').click();
  await expect(page.getByText('Matched: current 10 with prior 5')).toBeVisible();
  await page.getByText('Forget the match').click();
  await expect(words(page, 1)).toContainText('slices not matched');
  // Another visit knows nothing of it.
  await open(page, `${current},${prior}`);
  await expect(words(page, 0)).toHaveCount(0);
});

test('safety: the words go when a series changes, and the pane that gets one comes to the others', async ({ page }) => {
  await open(page, petct!);
  await hang(page, [{ modality: 'CT' }, { modality: 'PT' }]);
  await panes(page).first().click({ position: { x: 200, y: 300 } });
  await wheel(page, 0, 6);
  await page.keyboard.press('j');
  await expect(words(page, 1)).toContainText(BY_POSITION);
  const { z } = await place(page, 0);
  await hang(page, [{ modality: 'CT' }, { modality: 'CT' }]);
  await expect(words(page, 1)).toContainText(BY_POSITION);
  expect((await place(page, 0)).z).toBe(z);
  expect((await place(page, 1)).z).toBe(z);
  await page.evaluate(() => (window as any).commandsManager.run('toggleHangingProtocol', { protocolId: 'mpr' }));
  await expect(page.locator('[data-cy=lw-together]')).toHaveCount(0);
});

/** As the archive would describe other scans: the answers are rewritten on the way. `z` counts the slices from the lowest. */
async function rewrite(page: Page, study: string, change: (row: any, i: number) => object) {
  await page.route(new RegExp(`/studies/${study}/(series/[^/]+/)?metadata`), async r => {
    const response = await r.fetch();
    const rows: any[] = await response.json();
    const z = (row: any) => Number(row['00200032']?.Value?.[2] ?? 0);
    const order = [...rows].sort((a, b) => z(a) - z(b));
    await r.fulfill({ response, json: rows.map(row => ({ ...row, ...change(row, order.indexOf(row)) })) });
  });
}
const ui = (v: string) => ({ vr: 'UI', Value: [v] });
const ds = (...v: number[]) => ({ vr: 'DS', Value: v });
const FRAME = '00200052';
const PLACE = '00200032';
const TURNED = '00200037';
const at = (row: any, z: number) => ds(row[PLACE].Value[0], row[PLACE].Value[1], z);

test('safety: two patients with one frame of reference never follow each other, whatever is pressed', async ({ page }) => {
  for (const uid of [current!, other!]) await rewrite(page, uid, () => ({ [FRAME]: ui('1.2.3.4') }));
  await open(page, `${current},${other}`);
  await hang(page, [{ study: current }, { study: other }]);
  await panes(page).first().click({ position: { x: 200, y: 300 } });
  await page.keyboard.press('j');
  await expect(words(page, 1)).toContainText('Scrolls alone: different patient');
  await page.keyboard.press('m');
  await expect(page.locator('[data-cy=lw-match-left]')).toContainText('pane 2, different patient');
  await expect(page.locator('[data-cy=lw-match-do]')).toHaveCount(0);
  await page.keyboard.press('m');
  await page.keyboard.press('Escape');
  const before = (await place(page, 1)).z;
  await wheel(page, 0, 4);
  await page.waitForTimeout(500);
  expect((await place(page, 1)).z).toBe(before);
  await expect(page.locator('[data-cy=lw-together]', { hasText: /together/i })).toHaveCount(0);
});

test('safety: other steps, filed the other way round, and a gap: always the nearest slice, or none', async ({ page }) => {
  await rewrite(page, current!, (row, i) => ({ [FRAME]: ui('1.2.3.4'), [PLACE]: at(row, i) }));
  // 5 mm apart, from top to bottom, and nothing between 50 and 70 mm.
  await rewrite(page, prior!, (row, i) => ({ [FRAME]: ui('1.2.3.4'), [PLACE]: at(row, 200 - 5 * i >= 50 ? 220 - 5 * i : 200 - 5 * i) }));
  await open(page, `${current},${prior}`);
  await hang(page, [{ study: current }, { study: prior }]);
  await panes(page).first().click({ position: { x: 200, y: 300 } });
  await page.keyboard.press('j');
  let none = 0;
  for (const notches of [3, 9, 110, 8, 6, 5, 8, 12, -7, -13, 25]) {
    await wheel(page, 0, notches);
    await page.waitForTimeout(700);
    const [a, b] = [await place(page, 0), await place(page, 1)];
    const inGap = a.z > 47.5 && a.z < 67.5;
    if (inGap) none += 1;
    await expect(words(page, 1)).toContainText(inGap ? 'Not together: no slice at this place' : BY_POSITION);
    if (!inGap) expect(Math.abs(a.z - b.z)).toBeLessThanOrEqual(2.5);
  }
  expect(none).toBeGreaterThan(1);
});

test('safety: slices tilted by 12 degrees, and several images at one place, scroll alone and say why', async ({ page }) => {
  const tilt = (12 * Math.PI) / 180;
  await rewrite(page, current!, () => ({ [FRAME]: ui('1.2.3.4') }));
  await rewrite(page, prior!, () => ({ [FRAME]: ui('1.2.3.4'), [TURNED]: ds(1, 0, 0, 0, Math.cos(tilt), Math.sin(tilt)) }));
  await open(page, `${current},${prior}`);
  await hang(page, [{ study: current }, { study: prior }]);
  await panes(page).first().click({ position: { x: 200, y: 300 } });
  await page.keyboard.press('j');
  await expect(words(page, 1)).toContainText('Scrolls alone: other plane');
  await page.unrouteAll({ behavior: 'wait' });
  await rewrite(page, current!, () => ({ [FRAME]: ui('1.2.3.4') }));
  await rewrite(page, prior!, (row, i) => ({ [FRAME]: ui('1.2.3.4'), [PLACE]: at(row, Math.floor(i / 2)) }));
  await open(page, `${current},${prior}`);
  await hang(page, [{ study: current }, { study: prior }]);
  await panes(page).first().click({ position: { x: 200, y: 300 } });
  await page.keyboard.press('j');
  await expect(words(page, 1)).toContainText('Scrolls alone: several images at one place');
});

test('a slow image is waited for, and fast scrolling ends on the right one', async ({ page }) => {
  await open(page, petct!);
  await hang(page, [{ modality: 'CT' }, { modality: 'PT' }]);
  const slow = await page.evaluate(() => (window as any).services.displaySetService.getActiveDisplaySets().find((d: any) => d.Modality === 'PT').SeriesInstanceUID);
  await page.route(url => url.href.includes(slow) && url.href.includes('/frames/'), async r => { await new Promise(f => setTimeout(f, 1500)); await r.continue(); });
  await page.evaluate(() => (window as any).cornerstone.cache.purgeCache());
  await panes(page).first().click({ position: { x: 200, y: 300 } });
  await page.keyboard.press('j');
  await wheel(page, 0, 20);
  await expect(words(page, 1)).toContainText('Waiting for its image', { timeout: 3000 });
  for (const i of [0, 1]) await expect(words(page, i)).toContainText(BY_POSITION, { timeout: 15_000 });
  const [a, b] = [await place(page, 0), await place(page, 1)];
  expect(Math.abs(a.z - b.z)).toBeLessThanOrEqual(b.step / 2 + 0.01);
});

test('"Current beside prior" puts them side by side, whatever was shown, and a second press goes back', async ({ page }) => {
  await open(page, `${current},${prior}`);
  await hang(page, [{ study: prior }]);
  const press = async () => {
    await page.locator('[data-cy=lw-dock-compare]').click();
    await page.locator('[data-cy=lw-dock-menu-compare] [data-menu-item]', { hasText: 'Current beside prior' }).click();
  };
  const tags = page.locator('[data-cy=lw-viewport-study-tag]');
  await press();
  await expect(tags).toHaveText([/^Current$/, /^Prior · .+ earlier$/]);
  await press();
  await expect(tags).toHaveCount(1);
});

test('a prior that is only in the archive: its pane says that it opens, that it failed, and what the reader does meanwhile stays', async ({ page }) => {
  let answer: 'slow' | 'fail' = 'fail';
  await page.route(new RegExp(`/studies/${prior}/(series/[^/]+/)?metadata`), async r => {
    await new Promise(f => setTimeout(f, 1500));
    await (answer === 'fail' ? r.fulfill({ status: 500, body: '' }) : r.continue());
  });
  await open(page, current!);
  const press = async () => {
    await page.locator('[data-cy=lw-dock-compare]').click();
    await page.locator('[data-cy=lw-dock-menu-compare] [data-menu-item]', { hasText: 'Current beside prior' }).click();
  };
  const slot = page.locator('[data-cy=lw-empty-slot]');
  const tags = page.locator('[data-cy=lw-viewport-study-tag]');
  await press();
  await expect(slot).toHaveText('Opening the prior…');
  await expect(slot).toHaveText('The prior could not be loaded. Try again.', { timeout: 15_000 });
  answer = 'slow';
  await press();
  await expect(slot).toHaveText('Opening the prior…');
  await expect(tags).toHaveText([/^Current$/, /^Prior · .+ earlier$/], { timeout: 15_000 });
  await expect(slot).toHaveCount(0);

  await open(page, current!);
  await press();
  await expect(slot).toHaveText('Opening the prior…');
  await page.evaluate(() => (window as any).commandsManager.run('setViewportGridLayout', { numRows: 1, numCols: 1 }));
  await page.waitForFunction(uid => (window as any).services.displaySetService.getActiveDisplaySets().some((d: any) => d.StudyInstanceUID === uid), prior);
  await page.waitForTimeout(1500);
  await expect(panes(page)).toHaveCount(1);
});

const inMenu = (page: Page, text: string) => page.locator('[data-cy=lw-dock-menu-compare] [data-menu-item]', { hasText: text });
const number = (page: Page, n: number) => panes(page).nth(n).locator('[data-part=n]');

test('safety: after a match both panes stay on the slices matched, also when the scans are turned by 8 degrees and lie apart', async ({ page }) => {
  const a = (8 * Math.PI) / 180;
  await rewrite(page, prior!, (row, i) => {
    const s = (i - 199) * 2.5;
    return { [TURNED]: ds(1, 0, 0, 0, Math.cos(a), Math.sin(a)), [PLACE]: ds(row[PLACE].Value[0], row[PLACE].Value[1] + 60 - Math.sin(a) * s, Math.cos(a) * s) };
  });
  await open(page, `${current},${prior}`);
  await hang(page, [{ study: current }, { study: prior }]);
  await wheel(page, 0, 40);
  await wheel(page, 1, 60);
  await expect(number(page, 0)).toHaveText(/^41 \//);
  await expect(number(page, 1)).toHaveText(/^61 \//);
  await page.keyboard.press('j');
  await expect(page.locator('[data-cy=lw-match-do]')).toBeEnabled();
  await page.keyboard.press('m');
  await expect(words(page, 0)).toContainText('from the slices you matched');
  await page.waitForTimeout(700);
  await expect(number(page, 0)).toHaveText(/^41 \//);
  await expect(number(page, 1)).toHaveText(/^61 \//);
  // Forgotten: the menu names only a match that is in force, and none comes back.
  await page.locator('[data-cy=lw-dock-compare]').click();
  await expect(page.locator('[data-cy=lw-dock-menu-compare]')).toContainText(/Matched: .*41.* with .*61/);
  await inMenu(page, 'Forget the match').click();
  await expect(words(page, 1)).toContainText('slices not matched');
  await page.keyboard.press('Escape');
  await page.locator('[data-cy=lw-dock-compare]').click();
  await expect(inMenu(page, 'Forget the match')).toHaveCount(0);
  await expect(page.locator('[data-cy=lw-dock-menu-compare]')).not.toContainText('Matched:');
});

test('safety: when the prior proves not to be the same person, "together" goes and nothing follows; cine plays alone', async ({ page }) => {
  for (const uid of [current!, prior!]) await rewrite(page, uid, () => ({ [FRAME]: ui('1.2.3.4') }));
  await open(page, `${current},${prior}`);
  await hang(page, [{ study: current }, { study: prior }]);
  await panes(page).first().click({ position: { x: 200, y: 300 } });
  await page.keyboard.press('j');
  for (const i of [0, 1]) await expect(words(page, i)).toContainText(BY_POSITION);
  await expect(page.locator('[data-cy=lw-together-aloud]')).toHaveText(BY_POSITION);

  const cine = (isPlaying: boolean) =>
    page.evaluate(play => {
      const { cineService, viewportGridService } = (window as any).services;
      cineService.setIsCineEnabled(true);
      cineService.setCine({ id: viewportGridService.getActiveViewportId(), isPlaying: play, frameRate: 10 });
    }, isPlaying);
  await cine(true);
  await expect(words(page, 1)).toContainText('Scrolls alone: cine is playing');
  await page.waitForTimeout(700);
  await cine(false);
  for (const i of [0, 1]) await expect(words(page, i)).toContainText(BY_POSITION);
  expect((await place(page, 0)).z).toBe((await place(page, 1)).z);

  await page.evaluate(uid => {
    const { displaySetService } = (window as any).services;
    const sets = displaySetService.getActiveDisplaySets().filter((d: any) => d.StudyInstanceUID === uid);
    for (const d of sets) for (const i of d.instances) Object.assign(i, { PatientName: [{ Alphabetic: 'Somebody^Else' }], PatientBirthDate: '19310203' });
    displaySetService._broadcastEvent(displaySetService.EVENTS.DISPLAY_SETS_CHANGED, displaySetService.getActiveDisplaySets());
  }, prior);
  await expect(page.locator('[data-cy=lw-together]', { hasText: /together/i })).toHaveCount(0);
});

test('an image that fails in the leading pane: the other pane does not say that it waits for its own', async ({ page }) => {
  for (const uid of [current!, prior!]) await rewrite(page, uid, () => ({ [FRAME]: ui('1.2.3.4') }));
  await open(page, `${current},${prior}`);
  await hang(page, [{ study: current }, { study: prior }]);
  await page.route(url => url.href.includes(current!) && url.href.includes('/frames/'), r => r.fulfill({ status: 500, body: '' }));
  await page.evaluate(() => (window as any).cornerstone.cache.purgeCache());
  await panes(page).first().click({ position: { x: 200, y: 300 } });
  await page.keyboard.press('j');
  await wheel(page, 0, 120);
  await expect(words(page, 1)).toContainText('Waiting for the image of the other pane', { timeout: 15_000 });
});

test('"Current beside prior" goes to the newest prior, also when an older one is open', async ({ page }) => {
  const text = (vr: string, v: unknown) => ({ vr, Value: [v] });
  await rewrite(page, other!, () => ({
    '00100010': text('PN', { Alphabetic: 'Synthetic^Leniewer' }),
    '00100020': text('LO', 'LENIEWER-SYN-001'),
    '00100030': text('DA', '19700101'),
    '00100040': text('CS', 'O'),
  }));
  await open(page, `${current},${other}`);
  await expect(page.locator('body')).toContainText('Prior · 5 mo earlier');
  await page.locator('[data-cy=lw-dock-compare]').click();
  await expect(inMenu(page, 'Current beside prior')).toContainText('5 mo earlier');
  await inMenu(page, 'Current beside prior').click();
  await expect(page.locator('[data-cy=lw-viewport-study-tag]')).toHaveText([/^Current$/, /^Prior · 5 mo earlier$/], { timeout: 15_000 });
});

test('a series the reader hangs on the left while the prior is opened stays, and the prior is paired with it', async ({ page }) => {
  await page.route(/\/studies\/[^/]+\/(series\/[^/]+\/)?metadata/, async r => {
    if (!r.request().url().includes(petct!)) await new Promise(f => setTimeout(f, 3000));
    await r.continue();
  });
  await open(page, petct!);
  await hang(page, [{ modality: 'CT' }]);
  await page.locator('[data-cy=lw-dock-compare]').click();
  await inMenu(page, 'Current beside prior').click();
  await expect(page.locator('[data-cy=lw-empty-slot]')).toHaveText('Opening the prior…');
  await page.evaluate(() => {
    const { viewportGridService: grid, displaySetService } = (window as any).services;
    const pt = displaySetService.getActiveDisplaySets().find((d: any) => d.Modality === 'PT');
    grid.setDisplaySetsForViewports([{ viewportId: [...grid.getState().viewports.keys()][0], displaySetInstanceUIDs: [pt.displaySetInstanceUID] }]);
  });
  await expect(panes(page).first()).toContainText('PT Se');
  await expect(number(page, 0)).toHaveText(/^1 \//);
  await wheel(page, 0, 5);
  await expect(number(page, 0)).not.toHaveText(/^1 \//);
  await page.waitForTimeout(500);
  const before = await number(page, 0).innerText();
  // The prior has CT only: nothing of it goes beside a PET.
  await expect(page.locator('[data-cy=lw-empty-slot]')).toHaveText('No matching series in prior', { timeout: 15_000 });
  await expect(panes(page).first()).toContainText('PT Se');
  await expect(number(page, 0)).toHaveText(before);
});

const pressBeside = async (page: Page) => {
  await page.locator('[data-cy=lw-dock-compare]').click();
  await inMenu(page, 'Current beside prior').click();
};
const studyTags = (page: Page) => page.locator('[data-cy=lw-viewport-study-tag]');
const tag = (vr: string, v: unknown) => ({ vr, Value: [v] });

test('safety: correcting the match of one pair leaves that of another pair, and its numbers, as they were made', async ({ page }) => {
  await rewrite(page, other!, () => ({
    '00100010': tag('PN', { Alphabetic: 'Synthetic^Leniewer' }),
    '00100020': tag('LO', 'LENIEWER-SYN-001'),
    '00100030': tag('DA', '19700101'),
    '00100040': tag('CS', 'O'),
  }));
  await open(page, `${current},${prior},${other}`);
  await hang(page, [{ study: current }, { study: other }]);
  // A late image can swallow a notch, so the rest is scrolled until it is there.
  const to = async (n: number, image: number) =>
    expect(async () => {
      await wheel(page, n, image - Number.parseInt(await number(page, n).innerText()));
      await expect(number(page, n)).toHaveText(new RegExp(`^${image} /`), { timeout: 2000 });
    }).toPass();
  const matched = async () => {
    await expect(page.locator('[data-cy=lw-match-do]')).toBeEnabled();
    await page.keyboard.press('m');
    await expect(words(page, 1)).toContainText('from the slices you matched');
  };
  await panes(page).first().click({ position: { x: 200, y: 300 } });
  await to(0, 21);
  await to(1, 6);
  await page.keyboard.press('j');
  await matched();
  await hang(page, [{ study: current }, { study: prior }]);
  await page.keyboard.press('m');
  await to(0, 21);
  await to(1, 16);
  await matched();
  // Corrected from the other pane.
  await page.keyboard.press('m');
  await panes(page).nth(1).click({ position: { x: 200, y: 300 } });
  await to(1, 31);
  await matched();
  await hang(page, [{ study: current }, { study: other }]);
  await wheel(page, 0, 1);
  await to(0, 21);
  await expect(number(page, 1)).toHaveText(/^6 \//);
  await page.locator('[data-cy=lw-dock-compare]').click();
  await expect(page.locator('[data-cy=lw-dock-menu-compare]')).toContainText('Matched: current 21 with prior 6');
});

test('safety: a prior whose images name another patient is not hung', async ({ page }) => {
  await rewrite(page, prior!, () => ({ '00100010': tag('PN', { Alphabetic: 'Somebody^Else' }), '00100030': tag('DA', '19310203'), '00100040': tag('CS', 'F') }));
  await open(page, current!);
  const came = page.waitForResponse(r => r.url().includes(prior!) && r.url().includes('/metadata'));
  await pressBeside(page);
  await came;
  await expect(page.locator('[data-cy=lw-empty-slot]')).toHaveText('No prior found');
  await page.waitForTimeout(1500);
  await expect(studyTags(page)).toHaveText([/^Current$/]);
});

test('a mammogram prior of one breast that comes from the archive is hung beside the same view', async ({ page }) => {
  await page.route(new RegExp(`/studies/${process.env.LENIEWER_MG_PRIOR_STUDY}/(series/[^/]+/)?metadata`), async r => {
    const response = await r.fetch();
    const rows: any[] = await response.json();
    await r.fulfill({ response, json: rows.filter(x => (x['00200062'] ?? x['00200060'])?.Value?.[0] === 'R') });
  });
  await open(page, process.env.LENIEWER_MG_STUDY!);
  await pressBeside(page);
  await expect(studyTags(page)).toHaveText([/^Current$/, /^Prior/], { timeout: 10_000 });
});

test('in a narrow window, without the series list, the prior is found as well', async ({ page }) => {
  await page.setViewportSize({ width: 700, height: 768 });
  await open(page, current!);
  await page.evaluate(() => (window as any).commandsManager.run('leniewerCurrentPrior'));
  await expect(studyTags(page)).toHaveText([/Current/, /Prior/], { timeout: 15_000 });
});

test('safety: with an older prior open, the pane says that the newest one opens or failed; if it is somebody else, the older one is hung', async ({ page }) => {
  const same = { '00100010': tag('PN', { Alphabetic: 'Synthetic^Leniewer' }), '00100020': tag('LO', 'LENIEWER-SYN-001'), '00100030': tag('DA', '19700101'), '00100040': tag('CS', 'O') };
  let answer: 'fail' | 'else' = 'fail';
  await rewrite(page, other!, () => same); // open, of Nov 2025; the one of Jul 2026 is in the archive
  await page.route(new RegExp(`/studies/${prior}/(series/[^/]+/)?metadata`), async r => {
    await new Promise(f => setTimeout(f, 1500));
    if (answer === 'fail') return r.fulfill({ status: 503, body: '' });
    const response = await r.fetch();
    const rows: any[] = await response.json();
    return r.fulfill({ response, json: rows.map(x => ({ ...x, '00100010': tag('PN', { Alphabetic: 'Somebody^Else' }), '00100030': tag('DA', '19310203') })) });
  });
  await open(page, `${current},${other}`);
  const slot = page.locator('[data-cy=lw-empty-slot]');
  await pressBeside(page);
  await expect(slot).toHaveText('Opening the prior…');
  await expect(slot).toHaveText('The prior could not be loaded. Try again.', { timeout: 15_000 });
  answer = 'else';
  await pressBeside(page);
  await expect(slot).toHaveText('Opening the prior…');
  await expect(studyTags(page)).toHaveText([/^Current$/, /^Prior · 13 mo earlier$/], { timeout: 15_000 });
});

test('safety: a pane kept for a prior is filled when the prior comes, by the series list after a failure or into another layout', async ({ page }) => {
  let fail = true;
  await page.route(new RegExp(`/studies/${prior}/(series/[^/]+/)?metadata`), async r => {
    await new Promise(f => setTimeout(f, 1500));
    await (fail ? r.fulfill({ status: 503, body: '' }) : r.continue());
  });
  await open(page, current!);
  const slot = page.locator('[data-cy=lw-empty-slot]');
  await pressBeside(page);
  await expect(slot).toHaveText('The prior could not be loaded. Try again.', { timeout: 15_000 });
  fail = false;
  await page.locator('[data-region=strip], body').last().getByRole('button', { name: /CT Chest \(prior\)/ }).first().click();
  await expect(studyTags(page)).toHaveText([/^Current$/, /^Prior/], { timeout: 15_000 });
  await expect(slot).toHaveCount(0);

  await open(page, current!);
  await pressBeside(page);
  await expect(slot).toHaveText('Opening the prior…');
  await page.evaluate(() => (window as any).commandsManager.run('setViewportGridLayout', { numRows: 2, numCols: 2 }));
  await expect(studyTags(page)).toHaveText([/^Current$/, /^Prior/], { timeout: 15_000 });
  await expect(panes(page)).toHaveCount(4);
});

test('from the planes, a prior that has only another plane is not hung, and the pane says so', async ({ page }) => {
  await rewrite(page, prior!, (_, i) => ({ [TURNED]: ds(0, 1, 0, 0, 0, -1), [PLACE]: ds(i * 2, 0, 0) }));
  await open(page, current!);
  await page.evaluate(() => (window as any).commandsManager.run('setHangingProtocol', { protocolId: 'mpr' }));
  await expect.poll(() => page.evaluate(() => (window as any).cornerstone.getEnabledElements().some((e: any) => e.viewport.type === 'orthographic'))).toBe(true);
  await page.waitForTimeout(1500);
  const came = page.waitForResponse(r => r.url().includes(prior!) && r.url().includes('/metadata'));
  await page.evaluate(() => (window as any).commandsManager.run('leniewerCurrentPrior'));
  await came;
  await expect(page.locator('[data-cy=lw-empty-slot]')).toHaveText('No matching series in prior', { timeout: 15_000 });
  await page.waitForTimeout(1500);
  await expect(studyTags(page)).toHaveText([/^Current$/]);
});

/** An archive that is asked series by series, and a prior of two: one of another plane, and the axial one, which comes late or fails. */
async function partPrior(page: Page, fails: () => boolean, late = 0) {
  await page.route('**/app-config.js', async r => {
    const response = await r.fetch();
    await r.fulfill({ response, body: `${await response.text()}\nwindow.config.dataSources[0].configuration.enableStudyLazyLoad = true;` });
  });
  const same = { '00100010': tag('PN', { Alphabetic: 'Synthetic^Leniewer' }), '00100020': tag('LO', 'LENIEWER-SYN-001'), '00100030': tag('DA', '19700101'), '00100040': tag('CS', 'O') };
  await page.route(new RegExp(`/studies/${prior}/series(\\?|$)`), async r => {
    const response = await r.fetch();
    const rows: any[] = await response.json();
    const second = { ...rows[0], '0020000E': ui(`${rows[0]['0020000E'].Value[0]}.9`) };
    await r.fulfill({ response, json: [...rows, second] });
  });
  await page.route(new RegExp(`/studies/${prior}/series/[^/]+/metadata`), async r => {
    const url = r.request().url();
    if (!url.includes('.9/metadata') && late) await new Promise(f => setTimeout(f, late));
    if (!url.includes('.9/metadata')) return fails() ? r.fulfill({ status: 503, body: '' }) : r.continue();
    // Another plane, so that it is no partner.
    const response = await r.fetch({ url: url.replace('.9/metadata', '/metadata') });
    const rows: any[] = await response.json();
    return r.fulfill({ response, json: rows.slice(0, 20).map((x, i) => ({ ...x, ...same, '0020000E': ui(`${x['0020000E'].Value[0]}.9`), '00080018': ui(`${x['00080018'].Value[0]}.9`), [TURNED]: ds(0, 1, 0, 0, 0, -1), [PLACE]: ds(i * 3, 0, 0) })) });
  });
}
const PART = 'Part of the prior could not be loaded. Try again.';

test('safety: a prior that came in part does not read as one without a matching series, and a press asks for the rest', async ({ page }) => {
  let fail = true;
  await partPrior(page, () => fail);
  await open(page, current!);
  const slot = page.locator('[data-cy=lw-empty-slot]');
  await pressBeside(page);
  await expect(slot).toHaveText(PART, { timeout: 15_000 });
  fail = false;
  await pressBeside(page);
  await expect(studyTags(page)).toHaveText([/^Current$/, /^Prior/], { timeout: 15_000 });
  await expect(panes(page).nth(1)).toContainText('Axial');
});

for (const again of ['the notice', 'a press'] as const) {
  test(`safety: a prior of the address that came in part says so in its pane, and ${again} brings the rest into it`, async ({ page }) => {
    let fail = true;
    await partPrior(page, () => fail);
    await open(page, `${current},${prior}`);
    const slot = page.locator('[data-cy=lw-empty-slot]');
    await pressBeside(page);
    if (!(await slot.count())) await pressBeside(page);
    await expect(slot).toHaveText(PART, { timeout: 15_000 });
    // Asked for in vain: what came is still here, and the words say so.
    await page.locator('[data-cy=lw-study-missing-retry]').click();
    await page.waitForTimeout(1000);
    await expect(slot).toHaveText(PART);
    await expect(page.locator('[data-cy=lw-study-missing]')).toContainText('1 series of the prior study could not be loaded and is not shown.');
    fail = false;
    if (again === 'a press') await pressBeside(page);
    else await page.locator('[data-cy=lw-study-missing-retry]').click();
    await expect(studyTags(page)).toHaveText([/^Current$/, /^Prior/], { timeout: 15_000 });
    await expect(panes(page).nth(1)).toContainText('Axial');
    await expect(slot).toHaveCount(0);
  });
}

test('safety: a prior of the address that failed fills the pane kept for it when "Retry" in the notice brings it', async ({ page }) => {
  let fail = true;
  await page.route(new RegExp(`/studies/${prior}/(series/[^/]+/)?metadata`), r => (fail ? r.fulfill({ status: 503, body: '' }) : r.continue()));
  await page.goto(`/reading?StudyInstanceUIDs=${current},${prior}`);
  await expect(page.locator('[data-cy=lw-study-missing-retry]')).toBeVisible({ timeout: 30_000 });
  await expect(panes(page).first()).toContainText('1 / 200', { timeout: 15_000 });
  const slot = page.locator('[data-cy=lw-empty-slot]');
  await pressBeside(page);
  await expect(slot).toHaveText('The prior could not be loaded. Try again.', { timeout: 15_000 });
  fail = false;
  await page.locator('[data-cy=lw-study-missing-retry]').click();
  await expect(studyTags(page)).toHaveText([/^Current$/, /^Prior/], { timeout: 15_000 });
  await expect(slot).toHaveCount(0);
  await pressBeside(page);
  await expect(studyTags(page)).toHaveText([/^Current$/]);
});

test('a press while the studies of the address are still coming does no harm, and the prior is asked for once', async ({ page }) => {
  await partPrior(page, () => false, 5000);
  let asked = 0;
  page.on('request', r => r.url().includes(`/studies/${prior}/series/`) && r.url().includes('/metadata') && asked++);
  await page.goto(`/reading?StudyInstanceUIDs=${current},${prior}`);
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(2000);
  await page.evaluate(() => void (window as any).commandsManager.run('leniewerCurrentPrior'));
  await page.waitForTimeout(500);
  await expect(page.locator('[data-cy=lw-notice]')).toHaveCount(0);
  await expect(studyTags(page)).toHaveText([/^Current$/, /^Prior/], { timeout: 20_000 });
  expect(asked).toBe(2);
});
