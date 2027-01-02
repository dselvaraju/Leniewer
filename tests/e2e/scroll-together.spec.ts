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
