import { expect, Page, test } from '@playwright/test';
import { pick } from './dock';

/** Focus view, moving between the parts of the screen by keyboard, and narrow windows. */
const ct = process.env.LENIEWER_CURRENT_STUDY;
const prior = process.env.LENIEWER_PRIOR_STUDY;
const stranger = process.env.LENIEWER_NONIMAGE_OTHER_STUDY;
test.skip(!ct || !prior, 'Set LENIEWER_CURRENT_STUDY and LENIEWER_PRIOR_STUDY');

async function open(page: Page, ...uids: string[]) {
  await page.goto(`/reading?StudyInstanceUIDs=${uids.join(',')}`);
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, { timeout: 30_000 });
}
const WHO = ['lw-banner-name', 'lw-banner-id', 'lw-banner-born', 'lw-banner-age', 'leniewer-regulatory-label'];

/** Parts of the identity that are not whole on screen, or that lie over an image. */
const notWhole = (page: Page) =>
  page.evaluate(cys => {
    const panes = document.querySelector('.lw-panes')!.getBoundingClientRect();
    return cys.filter(cy => {
      const el = document.querySelector(`[data-cy=${cy}]`);
      if (!el) return true;
      const b = el.getBoundingClientRect();
      const over = b.right > panes.left + 1 && b.left < panes.right - 1 && b.bottom > panes.top + 1 && b.top < panes.bottom - 1;
      return b.width === 0 || b.left < 0 || b.top < 0 || b.right > innerWidth || b.bottom > innerHeight || el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline' || over;
    });
  }, WHO);

test('F leaves the image and who it is of; F or the button brings the panels back', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await open(page, ct!);
  await page.locator('.lw-panes').focus();
  await page.keyboard.press('f');
  await expect(page.locator('[data-cy=lw-series-tray], [data-cy=leniewer-tool-palette], [data-cy=lw-findings-pill]')).toHaveCount(0);
  expect(await notWhole(page)).toEqual([]);
  await expect.poll(() => page.locator('canvas.cornerstone-canvas').first().boundingBox()).toEqual({ x: 0, y: 36, width: 1342, height: 732 });
  // The reader's keys go on working.
  await page.keyboard.press('ArrowDown');
  await expect(page.locator('[data-part=n]').first()).toHaveText(/^2 \//);
  // A message stands in the line, not over the image.
  await page.evaluate(() => (window as any).services.uiNotificationService.show({ title: 'Export', message: 'Saved', type: 'success' }));
  await expect(page.locator('.lw-line [data-cy=lw-notice]')).toBeVisible();
  await page.locator('[data-cy=lw-show-panels]').click();
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible();
  await expect(page.locator('.lw-panes')).toBeFocused();
  await page.keyboard.press('f');
  await page.keyboard.press('p');
  await expect(page.locator('[data-cy=lw-inspector]')).toBeVisible();
});

test('F6 goes through the parts of the screen in order, Shift F6 back', async ({ page }) => {
  await open(page, ct!, prior!);
  const part = () => page.evaluate(() => document.activeElement?.closest<HTMLElement>('[data-region]')?.dataset.region);
  await page.locator('.lw-panes').focus();
  const seen: (string | undefined)[] = [];
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('F6');
    seen.push(await part());
  }
  expect(seen).toEqual(['dock', 'pill', 'capsule', 'strip', 'panes']);
  await page.keyboard.press('Shift+F6');
  expect(await part()).toBe('strip');
  // What has the keyboard is seen to have it.
  expect(await page.evaluate(() => getComputedStyle(document.activeElement!).outlineStyle)).toBe('solid');
  await page.locator('.lw-panes').focus();
  await page.keyboard.press('p');
  await page.locator('.lw-panes').focus();
  await page.keyboard.press('F6');
  expect(await part()).toBe('card');
});

for (const [width, height] of [[390, 844], [700, 900], [1000, 700]]) {
  test(`${width} px wide: the patient is whole, panels open one at a time beside the images, tools are in reach`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, ct!, ...(stranger ? [stranger] : [prior!]));
    expect(await notWhole(page)).toEqual([]);
    const strip = page.locator('[data-cy=lw-series-tray]');
    const card = page.locator('[data-cy=lw-inspector]');
    await expect(strip).toHaveCount(0);
    await page.locator('[data-cy=lw-dock-series]').click();
    await expect(strip).toBeVisible();
    expect(await notWhole(page)).toEqual([]);
    await page.locator('[data-cy=lw-dock-findings]').click();
    await expect(card).toBeVisible();
    await expect(strip).toHaveCount(0);
    const [panes, open_] = [(await page.locator('.lw-panes').boundingBox())!, (await card.boundingBox())!];
    expect(open_.x).toBeGreaterThanOrEqual(panes.x + panes.width);
    expect(open_.x + open_.width).toBeLessThanOrEqual(width);
    await page.locator('[data-cy=lw-inspector-close]').click();
    await expect(card).toHaveCount(0);
    // Groups that do not fit are in More.
    const dock = (await page.locator('[data-cy=leniewer-tool-palette]').boundingBox())!;
    expect(dock.x).toBeGreaterThanOrEqual(0);
    expect(dock.x + dock.width).toBeLessThanOrEqual(width);
    if (width < 600) {
      await page.locator('[data-cy=lw-dock-more]').click();
      await page.locator('[data-cy=lw-dock-menu-more] [data-cy=lw-dock-measure]').click();
      await page.locator('[data-cy=lw-dock-menu-measure] [data-cy=Angle]').click();
    } else await pick(page, 'Angle');
    await expect.poll(() => page.evaluate(() => (window as any).services.toolGroupService.getToolGroupForViewport((window as any).services.viewportGridService.getActiveViewportId()).getActivePrimaryMouseButtonTool())).toBe('Angle');
    await page.locator('.lw-panes').focus();
    await page.keyboard.press('f');
    await expect(page.locator('[data-cy=leniewer-tool-palette]')).toHaveCount(0);
    expect(await notWhole(page)).toEqual([]);
  });
}
