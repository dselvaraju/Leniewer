import { expect, Page, test } from '@playwright/test';
import { pick, setLayout } from './dock';

/** The rail beside each stack: where the image stands, what has loaded, and where the marks are. */
const ct = process.env.LENIEWER_CURRENT_STUDY;
const mg = process.env.LENIEWER_MG_STUDY;
const cr = process.env.LENIEWER_CR_STUDY;

test.skip(!ct, 'Set LENIEWER_CURRENT_STUDY');

async function open(page: Page, uid = ct) {
  await page.goto(`/reading?StudyInstanceUIDs=${uid}`);
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, { timeout: 30_000 });
}
const rails = (page: Page) => page.locator('[data-cy=lw-rail]');
const pane = (page: Page, i = 0) => page.locator('[data-cy=viewport-pane]').nth(i);
const number = (page: Page, i = 0) => pane(page, i).locator('[data-part=n]');

async function drawLine(page: Page, i = 0) {
  await pick(page, 'Length');
  const box = (await pane(page, i).locator('[data-viewportid]').boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.35, box.y + box.height * 0.5);
  await page.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.5);
}

/** The size observer reports late, as on a busy computer. */
const lateSize = (page: Page) =>
  page.addInitScript(() => {
    const Real = window.ResizeObserver;
    window.ResizeObserver = class extends Real {
      constructor(tell: ResizeObserverCallback) {
        super((entries, me) => void ((entries[0].target as HTMLElement).className === 'lw-rail' ? setTimeout(() => tell(entries, me), 3000) : tell(entries, me)));
      }
    };
  });

test('safety: a press as soon as the rail is there goes to the image pressed, not to the last', async ({ page }) => {
  await lateSize(page);
  await open(page);
  const box = (await rails(page).first().boundingBox())!;
  await page.mouse.click(box.x + 11, box.y + box.height / 2);
  await expect(number(page)).toHaveText(/^10[01] \/ 200$/);
});

test('safety: a press and a drag just after the rail changed its height go to the image pressed', async ({ page }) => {
  await lateSize(page);
  await open(page);
  const tall = (await rails(page).first().boundingBox())!.height;
  await page.waitForTimeout(3500);
  const { width, height } = page.viewportSize()!;
  await page.setViewportSize({ width, height: height - 250 });
  await expect.poll(async () => (await rails(page).first().boundingBox())!.height, { intervals: [50] }).toBeLessThan(tall - 200);
  const box = (await rails(page).first().boundingBox())!;
  await page.mouse.move(box.x + 11, box.y + box.height / 2);
  await page.mouse.down();
  await expect(number(page)).toHaveText(/^10[01] \/ 200$/, { timeout: 1000 });
  await page.mouse.move(box.x + 11, box.y + box.height - 14);
  await expect(number(page)).toHaveText('200 / 200', { timeout: 1000 });
  await page.mouse.up();
});

test('the rail stands beside the image: click, drag and keys move through the stack', async ({ page }) => {
  await open(page);
  const rail = rails(page).first();
  await expect(rail).toHaveAttribute('aria-valuetext', 'Image 1 of 200');
  await expect(rail).toHaveRole('slider');
  const canvas = (await page.locator('canvas.cornerstone-canvas').first().boundingBox())!;
  const box = (await rail.boundingBox())!;
  expect(box.width).toBe(24);
  expect(canvas.x + canvas.width).toBeLessThanOrEqual(box.x + 0.5);

  // The middle of the track is the middle image; dragging the thumb to the end is the last one.
  await page.mouse.click(box.x + 11, box.y + box.height / 2);
  await expect(number(page)).toHaveText(/^10[01] \/ 200$/);
  await page.mouse.move(box.x + 11, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + 11, box.y + box.height * 0.75, { steps: 6 });
  await page.mouse.move(box.x + 60, box.y + box.height + 40, { steps: 4 });
  await page.mouse.up();
  await expect(number(page)).toHaveText('200 / 200');

  await rail.focus();
  await page.keyboard.press('Home');
  await expect(number(page)).toHaveText('1 / 200');
  await page.keyboard.press('PageDown');
  await expect(rail).toHaveAttribute('aria-valuetext', 'Image 11 of 200');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(number(page)).toHaveText('13 / 200');
  await page.keyboard.press('PageUp');
  await page.keyboard.press('ArrowUp');
  await expect(number(page)).toHaveText('2 / 200');
  await page.keyboard.press('End');
  await expect(number(page)).toHaveText('200 / 200');
  // A key of the image does nothing here.
  await page.keyboard.press('k');
  await expect(page.locator('[data-cy=leniewer-key-image-badge]')).toHaveCount(0);
});

for (const view of ['stack', 'reformatted']) {
  test(`a mark on the rail leads back to its finding and key image, ${view}`, async ({ page }) => {
    await open(page);
    if (view === 'reformatted') {
      await pick(page, 'leniewer.mpr');
      await expect(pane(page, 2)).toBeVisible({ timeout: 30_000 });
      await expect(rails(page)).toHaveCount(3, { timeout: 30_000 });
    }
    const rail = rails(page).first();
    await rail.focus();
    await page.keyboard.press('Home');
    for (let i = 0; i < 4; i++) await page.keyboard.press('PageDown');
    await expect(rail).toHaveAttribute('aria-valuenow', '41');
    await drawLine(page);
    await expect(rail.locator('[data-cy=lw-rail-finding]')).toHaveAttribute('data-image', '41');
    await page.locator('.lw-panes').focus();
    if (view === 'stack') {
      await page.keyboard.press('k');
      await expect(rail.locator('[data-cy=lw-rail-key]')).toHaveAttribute('data-image', '41');
    }
    await rail.focus();
    await page.keyboard.press('End');
    await expect(rail).not.toHaveAttribute('aria-valuenow', '41');
    // The mark stays with its image, whichever way the view runs, and other planes do not show it.
    await expect(rail.locator('[data-cy=lw-rail-finding]')).toHaveAttribute('data-image', '41');
    await expect(page.locator('[data-cy=lw-rail-finding]')).toHaveCount(1);
    const mark = (await rail.locator('[data-cy=lw-rail-finding]').boundingBox())!;
    await page.mouse.click(mark.x + 8, mark.y + mark.height / 2 + 3);
    await expect(rail).toHaveAttribute('aria-valuenow', '41');
    await page.evaluate(() => (window as any).services.measurementService.clearMeasurements());
    await expect(rail.locator('[data-cy=lw-rail-finding]')).toHaveCount(0);
  });
}

test('an image that failed leaves a gap and a tick', async ({ page }) => {
  let nth = 0;
  let bad = '';
  await page.route(/\/frames\//, r => {
    if (++nth === 4) bad = r.request().url();
    return r.request().url() === bad ? r.fulfill({ status: 404, body: '' }) : r.continue();
  });
  await open(page);
  await expect(rails(page).first().locator('[data-cy=lw-rail-failed]').first()).toBeVisible({ timeout: 40_000 });
  await expect.poll(() => rails(page).first().locator('[data-cy=lw-rail-loaded]').count(), { timeout: 60_000 }).toBeGreaterThan(1);
});

test('panes stay equal, the rail is narrower from three columns, and single images have none', async ({ page }) => {
  await open(page);
  await setLayout(page, '2x3');
  await expect(rails(page).first()).toBeVisible();
  await expect.poll(async () => (await rails(page).first().boundingBox())?.width).toBe(16);
  const widths = await page.locator('[data-cy=viewport-pane]').evaluateAll(els => els.map(e => Math.round(e.getBoundingClientRect().width - parseFloat(getComputedStyle(e).paddingRight))));
  expect(Math.max(...widths) - Math.min(...widths)).toBeLessThanOrEqual(1);

  for (const uid of [cr, mg].filter(Boolean)) {
    await open(page, uid);
    await expect(page.locator('.lw-panes')).toHaveAttribute('data-rails', 'none');
    await expect(rails(page)).toHaveCount(0);
  }
});
