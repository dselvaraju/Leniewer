import { expect, Page, test } from '@playwright/test';
import { openCard, pick } from './dock';

/** Panes of the reading screen: what is written on them, and where. Synthetic fixtures (tests/fixtures). */
const study = process.env.LENIEWER_CURRENT_STUDY!;
const prior = process.env.LENIEWER_PRIOR_STUDY!;
const xray = process.env.LENIEWER_CR_STUDY;
const mammo = process.env.LENIEWER_MG_STUDY;

export const openStudy = async (page: Page, uids: string) => {
  await page.goto(`/reading?StudyInstanceUIDs=${uids}`);
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, { timeout: 45_000 });
};
const panes = (page: Page) => page.locator('[data-cy=viewport-pane]');
/** Runs a command the way a key or a button does. */
const run = (page: Page, name: string, options = {}) => page.evaluate(([n, o]) => (window as any).commandsManager.run(n, o), [name, options] as const);

test('every pane says whose image it is, the window, the zoom and the image number', async ({ page }) => {
  await openStudy(page, `${study},${prior}`);
  await expect(panes(page)).toHaveCount(2);
  for (const [i, tag] of ['Current', /^Prior · 5 mo earlier$/].entries()) {
    const pane = panes(page).nth(i);
    await expect(pane.locator('[data-cy=lw-viewport-study-tag]')).toHaveText(tag);
    // Told apart by shape as well as by colour.
    await expect(pane.locator('[data-cy=lw-viewport-study-tag] svg')).toHaveAttribute('data-icon', i ? 'prior' : 'current');
    await expect(pane.locator('[data-part=name]')).toHaveText('Synthetic, Leniewer');
    await expect(pane.locator('[data-part=id]')).toHaveText('ID LENIEWER-SYN-001');
    await expect(pane.locator('[data-part=wl]')).toHaveText(/^W \d+ L -?\d+$/);
    await expect(pane.locator('[data-part=zoom]')).toHaveText(/^Zoom \d+%$/);
    await expect(pane.locator('[data-part=n]')).toHaveText(/^\d+ \/ \d+$/);
  }
});

test('T hides the corner text and brings it back; the tag stays and the pane says so', async ({ page }) => {
  await openStudy(page, `${study},${prior}`);
  const pane = panes(page).first();
  await expect(pane.locator('[data-part=name]')).toBeVisible();
  await page.keyboard.press('t');
  await expect(pane.locator('[data-part=name]')).toBeHidden();
  await expect(pane.locator('[data-part=wl]')).toBeHidden();
  await expect(pane.locator('[data-cy=lw-viewport-study-tag]')).toBeVisible();
  const note = () => pane.locator('.viewport-wrapper').evaluate(e => getComputedStyle(e, '::after').content);
  expect(await note()).toContain('Corner text off (T)');
  // Remembered on this workstation.
  await page.reload();
  await expect(pane.locator('[data-cy=lw-viewport-study-tag]')).toBeVisible({ timeout: 30_000 });
  await expect(pane.locator('[data-part=name]')).toBeHidden();
  await page.keyboard.press('t');
  await expect(pane.locator('[data-part=name]')).toBeVisible();
});

test('a pane too small for its text keeps the tag, the name and the ID last', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await openStudy(page, `${study},${prior}`);
  await run(page, 'setViewportGridLayout', { numRows: 4, numCols: 4 });
  await expect(panes(page)).toHaveCount(16);
  const pane = panes(page).first();
  await expect(pane.locator('[data-part=mini]')).toBeVisible({ timeout: 20_000 });
  await expect(pane.locator('[data-part=desc]')).toBeHidden();
  for (const part of ['[data-part=name]', '[data-part=id]', '[data-cy=lw-viewport-study-tag]']) {
    const box = await pane.locator(part).boundingBox();
    const frame = (await pane.boundingBox())!;
    expect(box && box.x >= frame.x && box.x + box.width <= frame.x + frame.width).toBeTruthy();
  }
});

test('X-ray: the text stands clear of the image, also after a new layout', async ({ page }) => {
  test.skip(!xray, 'Set LENIEWER_CR_STUDY');
  await page.setViewportSize({ width: 1024, height: 768 });
  await openStudy(page, xray!);
  for (const layout of [undefined, { numRows: 2, numCols: 2 }]) {
    if (layout) await run(page, 'setViewportGridLayout', layout);
    await expect
      .poll(
        () =>
          page.evaluate(() => {
            const viewport = (window as any).services.cornerstoneViewportService.getRenderingEngine().getViewports()[0];
            const image = viewport?.getImageData();
            if (!image) return 'no image';
            const [w, h] = image.dimensions;
            const canvas = viewport.canvas.getBoundingClientRect();
            const [a, b] = [[-0.5, -0.5, 0], [w - 0.5, h - 0.5, 0]].map(p => viewport.worldToCanvas(image.imageData.indexToWorld(p)));
            const img = { l: canvas.x + Math.min(a[0], b[0]), r: canvas.x + Math.max(a[0], b[0]), t: canvas.y + Math.min(a[1], b[1]), b: canvas.y + Math.max(a[1], b[1]) };
            const texts = [...viewport.element.closest('[data-cy=viewport-pane]').querySelectorAll('.lw-corner [data-part]')]
              .map((e: Element) => e.getBoundingClientRect())
              .filter(r => r.width);
            if (!texts.length) return 'no text';
            return texts.filter(r => r.left < img.r - 1 && r.right > img.l + 1 && r.top < img.b - 1 && r.bottom > img.t + 1).length;
          }),
        { timeout: 20_000 }
      )
      .toBe(0);
  }
});

test('mammogram: all text is away from the chest wall, and follows a flip', async ({ page }) => {
  test.skip(!mammo, 'Set LENIEWER_MG_STUDY');
  await openStudy(page, mammo!);
  const side = (i: number) =>
    panes(page).nth(i).evaluate(pane => {
      const text = pane.querySelector('[data-part=name]')!.getBoundingClientRect();
      const box = pane.getBoundingClientRect();
      return text.left + text.width / 2 < box.left + box.width / 2 ? 'left' : 'right';
    });
  // Right breast first: chest wall on the right, so text on the left.
  await expect(panes(page).first().locator('[data-part=view]')).toHaveText('R CC', { timeout: 20_000 });
  expect(await side(0)).toBe('left');
  expect(await side(1)).toBe('right');
  await run(page, 'flipViewportHorizontal');
  await expect.poll(() => side(0)).toBe('right');
  await run(page, 'rotateViewportCW');
  await expect(panes(page).first()).toHaveAttribute('data-air', /top|bottom/);
});

test('a finding or key image pressed makes the pane that shows it the active one, and the other pane stays as it was', async ({ page }) => {
  await openStudy(page, `${study},${prior}`);
  await expect(panes(page)).toHaveCount(2);
  const grid = () => page.evaluate(() => {
    const state = (window as any).services.viewportGridService.getState();
    const all = [...state.viewports.keys()];
    return { active: all.indexOf(state.activeViewportId), series: [...state.viewports.values()].map((v: any) => v.displaySetInstanceUIDs[0]) };
  });
  const active = async () => (await grid()).active;
  const activate = (n: number) => page.evaluate(i => {
    const { viewportGridService: g } = (window as any).services;
    g.setActiveViewportId([...g.getState().viewports.keys()][i]);
  }, n);
  await expect(panes(page).first().locator('[data-part=n]')).toHaveText(/^\d+ \/ \d+$/);
  await activate(0);
  await pick(page, 'Length');
  const b = (await panes(page).first().boundingBox())!;
  await page.mouse.move(b.x + b.width / 2 - 40, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 + 40, b.y + b.height / 2, { steps: 6 });
  await page.mouse.up();
  await page.keyboard.press('k');
  const before = (await grid()).series;

  for (const [tab, row] of [['findings', '[data-cy=lw-findings]'], ['keyImages', '[data-cy=leniewer-key-images-panel]'], ['report', '[data-cy=leniewer-report-measurements]']] as const) {
    await openCard(page, tab);
    await activate(1);
    await expect.poll(active).toBe(1);
    await page.locator(`${row} .lw-finding-main`).first().click();
    await expect.poll(active).toBe(0);
    await page.waitForTimeout(300);
    expect((await grid()).series).toEqual(before);
  }
});
