import { expect, Page, test } from '@playwright/test';
import { DOCK_GROUPS } from '../../extensions/leniewer-core/src/toolbar/toolbarButtons';
import { dockTool, openAllTools, pick, toolState } from './dock';

const petct = process.env.LENIEWER_PETCT_STUDY;

test.skip(!petct, 'Set LENIEWER_PETCT_STUDY (a study with CT and PET on one frame of reference)');

const openPetct = async (page: Page) => {
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, { timeout: 30_000 });
};

test('dock: named groups, every tool at most two presses away; fusion, MPR, MIP and 3D', async ({ page }) => {
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  const dock = page.locator('[data-cy=leniewer-tool-palette]');
  await expect(dock).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('body')).not.toContainText('OHIF');
  // W/L is the tool in use, so its group carries its name.
  for (const label of ['W/L', 'Measure', 'Region', 'Mark', 'Key image', 'Planes', '3D', 'Compare', 'More']) {
    await expect(dock.getByText(label, { exact: true })).toBeVisible();
  }
  for (const g of DOCK_GROUPS.filter(x => !x.direct)) {
    for (const id of g.tools) await expect(await dockTool(page, id), id).toBeVisible();
    await page.keyboard.press('Escape');
  }

  await expect(page.locator('[data-viewportid]').first()).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, {
    timeout: 30_000,
  });

  // Four-corner overlay: identity top-left, series and slice thickness top-right
  const vp = page.locator('[data-cy=viewport-pane]').first();
  await expect(vp).toContainText(/ID\s*LENIEWER-SYN-PET/);
  await expect(vp).toContainText('Synthetic, Leniewer');
  await expect(vp).toContainText(/CT Se \d+/);
  await expect(vp).toContainText(/ST \d/);
  await expect(vp).toContainText(/Zoom/);
  await expect(vp).toContainText('Leniewer Synthetic Hospital');
  await expect(vp).toContainText('120 kV 200 mAs');

  // MIP needs a volume view, so it starts disabled on the stack view
  expect((await toolState(page, 'leniewer.mip')).off).toContain('MPR');

  // Fusion overlays PET on the CT and toggles off again
  await pick(page, 'leniewer.fusion');
  await expect.poll(async () => (await toolState(page, 'leniewer.fusion')).on, { timeout: 15_000 }).toBe(true);
  // The fused view names its layers, so the PET W/L is never read as CT
  await expect(page.locator('[data-cy=leniewer-fusion-badge]')).toContainText('PT on CT', { timeout: 15_000 });
  await pick(page, 'leniewer.fusion');
  await expect.poll(async () => (await toolState(page, 'leniewer.fusion')).on, { timeout: 15_000 }).toBe(false);
  await expect(page.locator('[data-cy=leniewer-fusion-badge]')).toHaveCount(0);

  // MPR opens three reformats; MIP then works on the active volume view
  await pick(page, 'leniewer.mpr');
  await expect.poll(async () => (await toolState(page, 'leniewer.mpr')).on, { timeout: 30_000 }).toBe(true);
  await expect(page.locator('[data-viewportid]')).toHaveCount(3, { timeout: 30_000 });
  await expect.poll(async () => (await toolState(page, 'leniewer.mip')).off, { timeout: 15_000 }).toBeNull();
  await pick(page, 'leniewer.mip');
  await expect.poll(async () => (await toolState(page, 'leniewer.mip')).on, { timeout: 15_000 }).toBe(true);

  // 3D: volume rendering plus reformats
  await pick(page, 'leniewer.3d');
  await expect.poll(async () => (await toolState(page, 'leniewer.3d')).on, { timeout: 30_000 }).toBe(true);
  await expect(page.locator('[data-viewportid]')).toHaveCount(4, { timeout: 30_000 });
});

for (const [width, height] of [[1024, 768], [1280, 800], [1366, 768], [1920, 1080], [2560, 1440], [3840, 2160]]) {
  test(`dock at ${width} px: nothing is cut off, no group folds away, menus stay in the window`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
    await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
    const buttons = page.locator('[data-dock]');
    await expect(buttons).toHaveCount(12);
    for (const b of await buttons.all()) {
      const fits = await b.evaluate(e => {
        const r = e.getBoundingClientRect();
        return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && e.scrollWidth <= e.clientWidth + 1;
      });
      expect(fits, (await b.getAttribute('data-dock'))!).toBe(true);
    }
    for (const g of DOCK_GROUPS.filter(x => !x.direct)) {
      await page.locator(`[data-cy=lw-dock-${g.id}]`).click();
      const box = (await page.locator(`[data-cy=lw-dock-menu-${g.id}]`).boundingBox())!;
      expect(box.x >= 0 && box.y >= 0 && box.x + box.width <= width && box.y + box.height <= height, g.id).toBe(true);
      await page.keyboard.press('Escape');
    }
  });
}

test('one press takes up the tool last used, the next press on the image draws and closes the menu', async ({ page }) => {
  await openPetct(page);
  const measure = page.locator('[data-cy=lw-dock-measure]');
  await pick(page, 'Angle');
  await pick(page, 'WindowLevel');
  await expect(measure).toContainText('Measure');
  await measure.click();
  await expect(measure).toContainText('Angle');
  await expect(measure).toHaveAttribute('data-active', 'true');
  await pick(page, 'Length');
  await measure.click();
  const menu = page.locator('[data-cy=lw-dock-menu-measure]');
  await expect(menu).toBeVisible();
  const box = (await page.locator('[data-viewportid]').first().boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.3);
  await page.mouse.down();
  await expect(menu).toHaveCount(0);
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.3, { steps: 5 });
  await page.mouse.up();
  await expect.poll(() => page.evaluate(() => (window as any).services.measurementService.getMeasurements().length)).toBe(1);
});

test('dock by keyboard: one tab stop, arrows, Up opens, Esc goes back to the image', async ({ page }) => {
  await openPetct(page);
  await page.locator('[data-cy=lw-dock-window]').focus();
  const focused = () => page.evaluate(() => (document.activeElement as HTMLElement).dataset.cy);
  expect(await page.locator('[data-dock][tabindex="0"]').count()).toBe(1);
  await page.keyboard.press('ArrowRight');
  expect(await focused()).toBe('lw-dock-measure');
  await page.keyboard.press('ArrowUp');
  await expect.poll(focused).toBe('Length');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  expect(await focused()).toBe('Angle');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-cy=lw-dock-menu-measure]')).toHaveCount(0);
  await expect(page.locator('[data-cy=lw-dock-measure]')).toContainText('Angle');
  // The keyboard is with the images again: arrow down is the next image.
  const pane = page.locator('[data-cy=viewport-pane]').first();
  await expect(pane.locator('[data-part=n]')).toHaveText(/^1 \/ /);
  await page.keyboard.press('ArrowDown');
  await expect(pane.locator('[data-part=n]')).toHaveText(/^2 \/ /);
  // Keys pressed in the dock do not reach the image.
  const inverted = () => page.evaluate(() => (window as any).services.cornerstoneViewportService.getRenderingEngine().getViewports().map((v: any) => !!v.getProperties().invert));
  const before = await inverted();
  await page.locator('[data-cy=lw-dock-more]').focus();
  await page.keyboard.press('i');
  await page.keyboard.press('ArrowUp');
  await expect(page.locator('[data-cy=lw-dock-menu-more]')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('.lw-panes')).toBeFocused();
  expect(await inverted()).toEqual(before);
});

test('Find lists every tool, the presets, flip down, rotate left and fit, each with its key', async ({ page }) => {
  await openPetct(page);
  await page.keyboard.press('Control+k');
  const commands = page.locator('[data-cy=lw-command]');
  const text = (await commands.allInnerTexts()).map(t => t.replace(/\s+/g, ' '));
  for (const wanted of ['W/L', /^Lung \(W .*\) 2$/, 'Flip down V', 'Rotate left L', 'Fit =', 'Freehand', 'DICOM tags', 'Undo Ctrl+Z', 'Hide corner text T']) {
    expect(text.some(t => (typeof wanted === 'string' ? t.startsWith(wanted) : wanted.test(t))), String(wanted)).toBe(true);
  }
  expect(text.length).toBeGreaterThan(DOCK_GROUPS.flatMap(g => g.tools).length);
  await page.locator('[data-cy=lw-command-input]').fill('rotate left');
  await page.keyboard.press('Enter');
  const turned = () => page.evaluate(() => (window as any).services.cornerstoneViewportService.getRenderingEngine().getViewports()[0].getRotation?.() ?? 0);
  await expect.poll(turned).toBe(270);
});

test('cine: the controls stand in a bar under the panes, not on the image', async ({ page }) => {
  await openPetct(page);
  await page.keyboard.press('c');
  const bar = page.locator('[data-cy=lw-cine]');
  await expect(bar).toBeVisible();
  const panes = (await page.locator('.lw-panes').boundingBox())!;
  expect((await bar.boundingBox())!.y).toBeGreaterThanOrEqual(panes.y + panes.height - 1);
  await bar.locator('[data-cy=lw-cine-play]').click();
  await expect(bar.getByLabel('Pause')).toBeVisible();
  const n = page.locator('[data-cy=viewport-pane]').first().locator('[data-part=n]');
  const before = await n.innerText();
  await expect.poll(() => n.innerText()).not.toBe(before);
  await bar.locator('[data-cy=lw-cine-close]').click();
  await expect(bar).toHaveCount(0);
});

test('right-click on the image opens the tool menu; right-drag still zooms', async ({ page }) => {
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, {
    timeout: 30_000,
  });
  const box = (await page.locator('[data-viewportid]').first().boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  const menu = page.locator('[data-cy=leniewer-viewport-menu]');

  await openAllTools(page, cx, cy);
  await expect(menu).toBeVisible();
  for (const text of ['W/L', 'Soft tissue', 'Length', 'Invert', 'MPR', 'Fusion']) {
    await expect(menu.getByText(text, { exact: true })).toBeVisible();
  }
  // Enabled items read at full strength; only disabled ones (MIP on a stack) are dimmed
  const opacity = (id: string) =>
    page.locator(`[data-cy="menu-${id}"]`).evaluate(el => Number(getComputedStyle(el).opacity));
  expect(await opacity('Zoom')).toBe(1);
  expect(await opacity('leniewer.mip')).toBeLessThan(0.6);
  const color = (id: string) => page.locator(`[data-cy="menu-${id}"]`).evaluate(el => getComputedStyle(el).color);
  expect(await color('Pan')).not.toBe(await color('leniewer.mip'));
  await page.locator('[data-cy="menu-Length"]').click();
  await expect(menu).toHaveCount(0);
  await expect(page.locator('[data-cy=lw-dock-measure]')).toContainText('Length');

  // Keyboard: Escape closes
  await openAllTools(page, cx, cy);
  await expect(menu).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(menu).toHaveCount(0);

  // A right-drag is a zoom, not a click: no menu
  await page.mouse.move(cx, cy);
  await page.mouse.down({ button: 'right' });
  await page.mouse.move(cx, cy - 60, { steps: 6 });
  await page.mouse.up({ button: 'right' });
  // Give any late contextmenu/click handler time to (wrongly) open the menu
  await page.waitForTimeout(600);
  await expect(menu).toHaveCount(0);
  await expect(page.locator('[data-cy=lw-tool-ring]')).toHaveCount(0);
});

test('settings: corner text and tool names can be turned off and persist', async ({ page }) => {
  await page.goto(`/reading?StudyInstanceUIDs=${petct}`);
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
  const corner = page.locator('[data-cy=viewport-overlay-top-left]').first();
  await expect(corner).toBeVisible({ timeout: 30_000 });

  await page.locator('[data-cy=leniewer-settings-menu]').click();
  await page.locator('[data-cy=open-settings]').click();
  const settings = page.locator('[data-cy=leniewer-settings]');
  await expect(settings).toBeVisible();
  await expect(page.locator('body')).not.toContainText('OHIF');
  await page.locator('[data-cy=settings-tab-viewing]').click();
  await page.locator('[data-cy=settings-corner-text]').click();
  await page.locator('[data-cy=settings-ribbon-labels]').click();
  await page.locator('[data-cy=settings-save]').click();
  await expect(settings).toHaveCount(0);
  await expect(corner).toBeHidden();
  await expect(page.locator('[data-cy=leniewer-tool-palette]').getByText('Measure', { exact: true })).toBeHidden();

  // Persists across reloads on this workstation
  await page.reload();
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
  await expect(page.locator('[data-cy=viewport-overlay-top-left]').first()).toBeHidden();

  // About states the regulatory status
  await page.locator('[data-cy=leniewer-settings-menu]').click();
  await page.locator('[data-cy=open-about]').click();
  const about = page.locator('[data-cy=settings-about]');
  await expect(about).toContainText('Not cleared for diagnostic use');
  await expect(about).toContainText('has not received FDA clearance or CE marking');
  await expect(about).not.toContainText('OHIF');
  await expect(about).not.toContainText('not a medical device');

  // Shortcuts: short glyphs, no inherited segmentation entries
  await page.locator('[data-cy=settings-tab-shortcuts]').click();
  const shortcuts = page.locator('[data-cy=settings-shortcuts]');
  await expect(shortcuts).toContainText('↓');
  await expect(shortcuts).toContainText('PgDn');
  await expect(shortcuts).not.toContainText('Brush');
  await page.locator('[data-cy=settings-tab-about]').click();
  await page.locator('[data-cy=settings-reset]').click();
  await page.locator('[data-cy=settings-save]').click();
  await expect(page.locator('[data-cy=viewport-overlay-top-left]').first()).toBeVisible();
});
