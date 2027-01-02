import { CDPSession, expect, Page, test } from '@playwright/test';
import { pick, setLayout } from './dock';

const { LENIEWER_CURRENT_STUDY: ct, LENIEWER_CR_STUDY: cr, LENIEWER_NONIMAGE_STUDY: nonImage } = process.env;
test.skip(!ct || !cr, 'Set LENIEWER_CURRENT_STUDY and LENIEWER_CR_STUDY');

const ring = (page: Page) => page.locator('[data-cy=lw-tool-ring]');
const list = (page: Page) => page.locator('[data-cy=leniewer-viewport-menu]');
const place = (page: Page, id: string) => page.locator(`[data-cy="ring-${id}"]`);
const reason = (page: Page) => page.locator('[data-cy=lw-ring-reason]');
const measure = (page: Page) => page.locator('[data-cy=lw-dock-measure]');
const box = async (page: Page, selector = '[data-viewportid]') => (await page.locator(selector).first().boundingBox())!;
const middle = async (page: Page) => {
  const b = await box(page);
  return { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) };
};

async function open(page: Page, study = ct) {
  await page.goto(`/reading?StudyInstanceUIDs=${study}`);
  await page.waitForFunction(() => (window as any).cornerstone?.getEnabledElements()[0]?.viewport.getCurrentImageId?.(), null, { timeout: 30_000 });
  await page.waitForTimeout(800);
}
async function rightClick(page: Page, at?: { x: number; y: number }) {
  const { x, y } = at ?? (await middle(page));
  await page.mouse.click(x, y, { button: 'right' });
  await expect(ring(page)).toBeVisible();
  return { x, y };
}
/** All that a tool could have changed. */
const trace = (page: Page) =>
  page.evaluate(() => {
    const { cornerstone, cornerstoneTools, services } = window as any;
    const history = cornerstone.utilities.HistoryMemo.DefaultHistoryMemo;
    return {
      views: cornerstone.getEnabledElements().map(({ viewport: v }: any) => ({ window: v.getProperties().voiRange, camera: v.getCamera(), image: v.getCurrentImageIdIndex() })),
      drawn: cornerstoneTools.annotation.state.getAllAnnotations().map((a: any) => [a.annotationUID, JSON.stringify(a.data.handles?.points)]),
      findings: services.measurementService.getMeasurements().length,
      steps: [history.undoAvailable, history.redoAvailable, history.position],
      busy: cornerstoneTools.store.state?.isInteractingWithTool,
    };
  });
const zoom = async (page: Page) => (await trace(page)).views[0].camera.parallelScale;

for (const [width, height] of [[390, 844], [1024, 768], [1280, 720], [1920, 1080]]) {
  test(`${width} x ${height}: near every edge and corner the ring is whole, on the images only, and a still click opens all tools`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page);
    for (const panes of ['1x1', '4x4']) {
      if (panes === '4x4') {
        await page.evaluate(() => (window as any).commandsManager.run('setViewportGridLayout', { numRows: 4, numCols: 4 }));
        await expect(page.locator('[data-cy=viewport-pane]')).toHaveCount(16);
        await page.waitForTimeout(800);
      }
      const area = await box(page, '.lw-panes');
      const right = area.width - 30; // left of the rail, which takes its own presses
      for (const [dx, dy] of [[4, 5], [area.width / 2, 5], [right, 5], [4, area.height / 2], [right, area.height / 2], [4, area.height - 7], [area.width / 2, area.height - 7], [right, area.height - 7]]) {
        const at = { x: Math.round(area.x + dx), y: Math.round(area.y + dy) };
        await rightClick(page, at);
        const r = await ring(page).evaluate(el => ({ x: (el as HTMLElement).offsetLeft, y: (el as HTMLElement).offsetTop }));
        expect(r.x >= area.x + 7 && r.y >= area.y + 7 && r.x + 232 <= area.x + area.width - 7 && r.y + 232 <= area.y + area.height - 7, `${panes} ${dx},${dy}`).toBe(true);
        await page.mouse.click(at.x, at.y);
        await expect(list(page)).toBeVisible();
        await page.keyboard.press('Escape');
        await expect(list(page)).toHaveCount(0);
      }
    }
  });
}

test('a place runs its tool on the pane that was clicked, and a second right-click opens all tools', async ({ page }) => {
  await open(page, cr);
  const second = (await page.locator('[data-viewportid]').nth(1).boundingBox())!;
  const at = await rightClick(page, { x: Math.round(second.x + second.width / 2), y: Math.round(second.y + second.height / 2) });
  await expect(page.locator('[data-cy=viewport-pane]').nth(1)).toHaveAttribute('data-is-active', 'true');
  await expect(place(page, 'WindowLevel')).toHaveAttribute('data-active', 'true');
  await page.mouse.click(at.x + 20, at.y - 100); // not on the name, but in its sixth
  await expect(ring(page)).toHaveCount(0);
  await expect(measure(page)).toContainText('Length');
  await rightClick(page, at);
  await page.mouse.click(at.x + 80, at.y, { button: 'right' });
  await expect(list(page)).toBeVisible();
  const menu = await box(page, '[data-cy=leniewer-viewport-menu]');
  expect(Math.abs(menu.x - Math.min(at.x, page.viewportSize()!.width - menu.width - 4))).toBeLessThanOrEqual(1);
  // As in the dock: what is off does nothing and stays.
  await page.locator('[data-cy="menu-leniewer.mip"]').click({ force: true });
  await expect(list(page)).toBeVisible();
});

test('a right-drag zooms however slowly it starts, and never opens the ring; two fast right-clicks run no tool', async ({ page }) => {
  await open(page);
  const { x, y } = await middle(page);
  for (const pause of [0, 500, 2000]) {
    const before = await zoom(page);
    await page.mouse.move(x, y);
    await page.mouse.down({ button: 'right' });
    await page.waitForTimeout(pause);
    await expect(ring(page)).toHaveCount(0);
    await page.mouse.move(x, y - 60, { steps: 6 });
    await page.mouse.up({ button: 'right' });
    await page.waitForTimeout(300);
    await expect(ring(page)).toHaveCount(0);
    expect(await zoom(page), `after ${pause} ms`).not.toBeCloseTo(before, 1);
  }
  const before = await trace(page);
  for (let i = 0; i < 2; i++) await page.mouse.click(x, y, { button: 'right' });
  await expect(list(page)).toBeVisible();
  await page.waitForTimeout(400);
  expect(await trace(page)).toEqual(before);
  await expect(page.locator('[data-cy=lw-dock-window]')).toHaveAttribute('data-active', 'true');
});

test('Esc, a click outside, the wheel and a new layout close the ring and do nothing else', async ({ page }) => {
  await open(page);
  await pick(page, 'Length');
  const { x, y } = await middle(page);
  const before = await trace(page);
  const closers = [
    () => page.keyboard.press('Escape'),
    () => page.mouse.click(x - 200, y),
    async () => {
      await page.mouse.move(x - 200, y);
      await page.mouse.down();
      await page.mouse.move(x - 260, y + 40, { steps: 4 });
      await page.mouse.up();
    },
    () => page.mouse.wheel(0, 200),
    async () => page.mouse.click((await box(page, '[data-cy=lw-dock-region]')).x + 20, (await box(page, '[data-cy=lw-dock-region]')).y + 20),
  ];
  for (const close of closers) {
    await rightClick(page, { x, y });
    await close();
    await expect(ring(page)).toHaveCount(0);
    await page.waitForTimeout(500);
    expect(await trace(page)).toEqual(before);
    await expect(measure(page)).toContainText('Length');
    await expect(page.locator('[role=menu]')).toHaveCount(0);
  }
  await rightClick(page, { x, y });
  await page.evaluate(() => (window as any).commandsManager.run('setViewportGridLayout', { numRows: 1, numCols: 2 }));
  await expect(ring(page)).toHaveCount(0);
});

test('keyboard only: each place, all tools and Esc; the keyboard goes back to the images; no other key reaches the image', async ({ page }) => {
  await open(page);
  const onImages = () => page.evaluate(() => document.activeElement?.classList.contains('lw-panes'));
  await page.locator('.lw-panes').focus();
  await page.keyboard.press('Shift+F10');
  await expect(place(page, 'Length')).toBeFocused();
  expect(await page.getByRole('menu', { name: 'Tool ring' }).getByRole('menuitem').count()).toBe(6);
  await expect(page.getByRole('menuitemcheckbox', { name: 'W/L', checked: true })).toBeVisible();
  const before = await trace(page);
  for (const k of ['i', '2', 'z', 'k', 'F6']) await page.keyboard.press(k);
  await page.waitForTimeout(200);
  expect(await trace(page)).toEqual(before);
  for (const id of ['WindowLevel', 'Zoom', 'leniewer.keyImage', 'compare', 'leniewer.undo', 'all', 'Length']) {
    await page.keyboard.press('ArrowRight');
    await expect(place(page, id)).toBeFocused();
  }
  await page.keyboard.press('ArrowUp');
  await expect(place(page, 'all')).toBeFocused();
  await page.keyboard.press('ArrowLeft');
  await expect(place(page, 'leniewer.undo')).toHaveAttribute('aria-disabled', 'true');
  await expect(place(page, 'leniewer.undo')).toHaveAttribute('aria-description', 'Nothing to undo');
  await expect(reason(page)).toHaveText('Nothing to undo');
  await page.keyboard.press('Enter');
  await expect(ring(page)).toBeVisible();
  await page.keyboard.press('Escape');
  expect(await onImages()).toBe(true);

  await page.keyboard.press('ContextMenu');
  await page.keyboard.press('Enter');
  await expect(measure(page)).toContainText('Length');
  expect(await onImages()).toBe(true);
  await page.keyboard.press('Shift+F10');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  await expect(page.locator('[data-cy=lw-dock-more]')).toContainText('Zoom');
  await page.keyboard.press('Shift+F10');
  for (let i = 0; i < 3; i++) await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-cy="leniewer.keyImage"]')).toHaveAttribute('data-active', 'true');
  await page.locator('.lw-panes').focus();
  await page.keyboard.press('Shift+F10');
  await expect(place(page, 'leniewer.keyImage')).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-cy=menu-WindowLevel]')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-cy=menu-Pan]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-cy=lw-dock-more]')).toContainText('Pan');
  expect(await onImages()).toBe(true);
  // Elsewhere the keys do what they did.
  await page.locator('[data-cy=lw-dock-measure]').focus();
  await page.keyboard.press('Shift+F10');
  await expect(ring(page)).toHaveCount(0);
});

test('opened with the pointer, a stray Enter runs nothing until the pointer moves', async ({ page }) => {
  await open(page);
  const { x, y } = await rightClick(page);
  await page.keyboard.press('Enter');
  await page.keyboard.press('Space');
  await expect(ring(page)).toBeVisible();
  await page.mouse.move(x, y - 80, { steps: 3 });
  await expect(place(page, 'Length')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(measure(page)).toContainText('Length');
});

test("the Compare place puts the current study beside its prior, and takes it away again", async ({ page }) => {
  await open(page, process.env.LENIEWER_CURRENT_STUDY!);
  const tags = page.locator('[data-cy=viewport-pane] [data-cy=lw-viewport-study-tag]');
  await expect(page.locator('[data-cy=lw-tray-older-study]').first()).toBeVisible({ timeout: 20_000 });
  const at = await rightClick(page);
  await page.mouse.click(at.x - 69, at.y + 40);
  await expect(tags).toHaveText(['Current', /^Prior · .+ earlier$/], { timeout: 20_000 });
  await rightClick(page);
  await expect(place(page, 'compare')).toHaveAttribute('data-active', 'true');
  await place(page, 'compare').click();
  await expect(page.locator('[data-cy=viewport-pane]')).toHaveCount(1);
  await expect(tags).toHaveText(['Current']);
  // The grids are in the dock.
  await page.locator('[data-cy=lw-dock-compare]').click();
  await page.locator('[data-cy=lw-layout-2x2]').click();
  await expect(page.locator('[data-cy=viewport-pane]')).toHaveCount(4);
});

test('each reason: empty pane, message, planes; the ring stays open on it', async ({ page }) => {
  await open(page);
  await setLayout(page, '1x2');
  await page.waitForTimeout(500);
  const pane = (i: number) => page.locator('[data-cy=viewport-pane]').nth(i).boundingBox();
  const click = async (i: number) => {
    const b = (await pane(i))!;
    return rightClick(page, { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) });
  };
  await click(1);
  await expect(page.locator('.lw-ring-place[aria-disabled=true]')).toHaveCount(5);
  await place(page, 'WindowLevel').click({ force: true });
  await expect(reason(page)).toHaveText('Open an image first');
  await expect(ring(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await click(0);
  await page.keyboard.press('Escape');
  await setLayout(page, '1x1');
  await page.waitForTimeout(500);
  await pick(page, 'leniewer.mpr');
  await expect(page.locator('[data-viewportid]')).toHaveCount(3, { timeout: 30_000 });
  await page.waitForTimeout(1500);
  await click(1); // the first pane shows the stored images themselves
  await place(page, 'leniewer.keyImage').click({ force: true });
  await expect(reason(page)).toHaveText('Works on original images, not on planes');
  await page.keyboard.press('Escape');

  test.skip(!nonImage, 'Set LENIEWER_NONIMAGE_STUDY');
  await page.goto(`/reading?StudyInstanceUIDs=${nonImage}`);
  await page.locator('[data-cy=lw-series-thumb]', { hasText: 'ECG calibrated' }).first().click();
  await expect(page.locator('[data-cy=lw-ecg]').first()).toBeVisible({ timeout: 30_000 });
  const e = await box(page, '[data-cy=lw-ecg]');
  await rightClick(page, { x: Math.round(e.x + e.width / 2), y: Math.round(e.y + e.height / 2) });
  await place(page, 'Length').click({ force: true });
  await expect(reason(page)).toHaveText('Works on images only');
});

test('Undo takes back a step of this study, and never one of the study before', async ({ page }) => {
  await open(page);
  await pick(page, 'Length');
  const { x, y } = await middle(page);
  await page.mouse.move(x - 150, y + 150);
  await page.mouse.down();
  await page.mouse.move(x - 50, y + 180, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => (await trace(page)).findings).toBe(1);
  await rightClick(page, { x, y: y - 50 });
  await place(page, 'leniewer.undo').click();
  await expect.poll(async () => (await trace(page)).findings).toBe(0);
  await page.evaluate(() => (window as any).commandsManager.run('redo'));
  await expect.poll(async () => (await trace(page)).findings).toBe(1);
  // Within the same page, as from the worklist.
  await page.evaluate(() => ((window as any).__SAME_PAGE__ = true));
  await page.locator('.lw-back').first().click();
  await page.locator('[data-cy=lw-leave], [role=dialog] button', { hasText: /leave|without/i }).first().click({ timeout: 1500 }).catch(() => {});
  await page.waitForURL(u => u.pathname === '/');
  await page.evaluate(uid => {
    window.history.pushState({}, '', `/reading?StudyInstanceUIDs=${uid}`);
    window.dispatchEvent(new PopStateEvent('popstate'));
  }, cr);
  await expect(page.locator('[data-viewportid]').first()).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => (window as any).__SAME_PAGE__)).toBe(true);
  await rightClick(page);
  await expect(place(page, 'leniewer.undo')).toHaveAttribute('aria-description', 'Nothing to undo');
});

test('a right-click on a measurement keeps its own menu', async ({ page }) => {
  await open(page);
  await pick(page, 'Length');
  const { x, y } = await middle(page);
  await page.mouse.move(x - 60, y);
  await page.mouse.down();
  await page.mouse.move(x + 60, y, { steps: 6 });
  await page.mouse.up();
  await expect.poll(async () => (await trace(page)).findings).toBe(1);
  await page.waitForTimeout(500);
  await page.mouse.click(x, y, { button: 'right' });
  await expect(page.getByText(/Delete/).first()).toBeVisible();
  await expect(ring(page)).toHaveCount(0);
});

test('Settings: the six can be changed, swapped and reset, and stay after a reload', async ({ page }) => {
  await open(page);
  const settings = async () => {
    await page.locator('[data-cy=leniewer-settings-menu]').click();
    await page.locator('[data-cy=open-settings]').click();
    await page.locator('[data-cy=settings-tab-viewing]').click();
  };
  const six = async () => {
    await rightClick(page);
    const ids = await page.locator('.lw-ring-place:not(.lw-ring-core)').evaluateAll(all => all.map(e => (e as HTMLElement).dataset.cy!.slice(5)));
    await page.keyboard.press('Escape');
    return ids;
  };
  await settings();
  await page.locator('[data-cy=settings-ring-0]').selectOption('EllipticalROI');
  await page.locator('[data-cy=settings-ring-3]').selectOption({ label: 'Current beside prior' });
  await expect(page.locator('[data-cy=settings-ring-4]')).toHaveValue('leniewer.keyImage');
  await page.locator('[data-cy=settings-save]').click();
  const chosen = ['EllipticalROI', 'WindowLevel', 'Zoom', 'compare', 'leniewer.keyImage', 'leniewer.undo'];
  expect(await six()).toEqual(chosen);
  await open(page);
  expect(await six()).toEqual(chosen);
  await rightClick(page);
  await place(page, 'EllipticalROI').click();
  await expect(page.locator('[data-cy=lw-dock-region]')).toContainText('Ellipse');
  await settings();
  await page.locator('[data-cy=settings-reset]').click();
  await page.locator('[data-cy=settings-save]').click();
  expect(await six()).toEqual(['Length', 'WindowLevel', 'Zoom', 'leniewer.keyImage', 'compare', 'leniewer.undo']);
});

test.describe('touch', () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
  type Point = { x: number; y: number };
  const touch = (cdp: CDPSession, type: 'touchStart' | 'touchMove' | 'touchEnd', ...points: Point[]) =>
    cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((p, id) => ({ ...p, id })) });
  const start = async (page: Page, tool?: string) => {
    await open(page);
    if (tool) await page.evaluate(toolName => (window as any).commandsManager.run('setToolActiveToolbar', { toolName }), tool);
    return { cdp: await page.context().newCDPSession(page), at: await middle(page) };
  };

  for (const tool of ['Length', 'WindowLevel', 'EllipticalROI', 'Angle', 'Bidirectional', 'ArrowAnnotate', 'PlanarFreehandROI', 'Probe', 'Pan', 'Zoom', 'StackScroll', 'Magnify']) {
    test(`a long press with ${tool} opens the ring and leaves no trace of the tool`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', e => errors.push(e.message));
      const { cdp, at } = await start(page, tool);
      const before = await trace(page);
      await touch(cdp, 'touchStart', at);
      // Chromium keeps such small moves from the page; other browsers do not.
      await page.evaluate(({ x, y }) => {
        for (const d of [2, 4, 6, 8]) {
          const touches = [new Touch({ identifier: 0, target: document.body, clientX: x + d, clientY: y + d / 2, pageX: x + d, pageY: y + d / 2 })];
          document.dispatchEvent(new TouchEvent('touchmove', { touches, changedTouches: touches, bubbles: true }));
        }
      }, at);
      if (tool !== 'Magnify') expect(await trace(page), 'the tool had begun').not.toEqual(before);
      await expect(ring(page)).toBeVisible();
      expect(await trace(page)).toEqual(before);
      // The finger moves on, in the middle: nothing reaches the image.
      await touch(cdp, 'touchMove', { x: at.x + 20, y: at.y + 5 });
      await touch(cdp, 'touchEnd');
      await page.waitForTimeout(700);
      await expect(ring(page)).toBeVisible();
      expect(await trace(page)).toEqual(before);
      await expect(page.locator('[role=dialog]')).toHaveCount(0);
      await page.touchscreen.tap(at.x, at.y + 80);
      await expect(ring(page)).toHaveCount(0);
      await expect.poll(() => page.evaluate(() => (window as any).services.toolbarService.getButtonProps('leniewer.keyImage').isActive)).toBe(true);
      expect(errors).toEqual([]);
    });
  }

  test('lifting without a slide leaves the ring open, also where it had to move in from an edge', async ({ page }) => {
    const { cdp } = await start(page);
    const area = await box(page, '.lw-panes');
    const at = { x: Math.round(area.x + area.width - 70), y: Math.round(area.y + area.height - 60) };
    await touch(cdp, 'touchStart', at);
    await expect(ring(page)).toBeVisible();
    await touch(cdp, 'touchEnd');
    await page.waitForTimeout(500);
    await expect(ring(page)).toBeVisible();
    await place(page, 'all').tap();
    await expect(page.locator('[role=menu]').first()).toBeVisible();
    await page.touchscreen.tap(area.x + 10, area.y + 10);
    await expect(page.locator('[role=menu]')).toHaveCount(0);
  });

  test('slide to a place and lift runs it; the next stroke draws; a second finger or an early move cancels', async ({ page }) => {
    const { cdp, at } = await start(page);
    await touch(cdp, 'touchStart', at);
    await expect(ring(page)).toBeVisible();
    await touch(cdp, 'touchMove', { x: at.x, y: at.y - 40 });
    await touch(cdp, 'touchMove', { x: at.x, y: at.y - 80 });
    await expect(place(page, 'Length')).toHaveAttribute('data-at', 'true');
    await touch(cdp, 'touchEnd');
    await expect(ring(page)).toHaveCount(0);
    await touch(cdp, 'touchStart', { x: at.x - 60, y: at.y });
    for (let d = -40; d <= 60; d += 20) await touch(cdp, 'touchMove', { x: at.x + d, y: at.y });
    await touch(cdp, 'touchEnd');
    await expect.poll(async () => (await trace(page)).findings).toBe(1);

    const low = { x: at.x, y: at.y + 120 };
    await touch(cdp, 'touchStart', low);
    await touch(cdp, 'touchStart', low, { x: low.x + 60, y: low.y });
    await page.waitForTimeout(700);
    await expect(ring(page)).toHaveCount(0);
    await touch(cdp, 'touchEnd');
    await page.waitForTimeout(400);
    await touch(cdp, 'touchStart', low);
    await touch(cdp, 'touchMove', { x: low.x + 30, y: low.y });
    await page.waitForTimeout(700);
    await expect(ring(page)).toHaveCount(0);
    await touch(cdp, 'touchEnd');
  });

  test('a long press on a measurement opens its own menu and does not move it', async ({ page }) => {
    const { cdp, at } = await start(page, 'Length');
    await touch(cdp, 'touchStart', { x: at.x - 60, y: at.y });
    for (let d = -40; d <= 60; d += 20) await touch(cdp, 'touchMove', { x: at.x + d, y: at.y });
    await touch(cdp, 'touchEnd');
    await expect.poll(async () => (await trace(page)).findings).toBe(1);
    await page.waitForTimeout(500);
    const { drawn, steps } = await trace(page);
    for (const x of [at.x + 60, at.x]) {
      await touch(cdp, 'touchStart', { x, y: at.y });
      for (const d of [3, 6]) await touch(cdp, 'touchMove', { x: x + d, y: at.y + 2 });
      await expect(page.getByText(/Delete/).first()).toBeVisible();
      await touch(cdp, 'touchEnd');
      const after = await trace(page);
      expect([after.drawn, after.steps]).toEqual([drawn, steps]);
      await expect(ring(page)).toHaveCount(0);
      await page.keyboard.press('Escape');
      await expect(page.getByText(/Delete/)).toHaveCount(0);
      await page.waitForTimeout(400);
    }
  });
});
