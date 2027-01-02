import { expect, test } from '@playwright/test';
import { openCard, pick, setLayout } from './dock';

/**
 * The reading screen: film strip, findings card, layout picker and command
 * palette are Leniewer's own, and the engine's study browser, panel strip and
 * layout selector are gone.
 */
const current = process.env.LENIEWER_CURRENT_STUDY;
const prior = process.env.LENIEWER_PRIOR_STUDY;

test.skip(!current || !prior, 'Set LENIEWER_CURRENT_STUDY and LENIEWER_PRIOR_STUDY');

async function open(page) {
  await page.goto(`/reading?StudyInstanceUIDs=${current},${prior}`);
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, {
    timeout: 30_000,
  });
}

test('series tray lists current and prior; a click shows the series in the active viewport', async ({ page }) => {
  await open(page);
  const tray = page.locator('[data-cy=lw-series-tray]');
  await expect(tray.locator('[data-cy=lw-tray-current]')).toContainText('Current');
  await expect(tray.locator('[data-cy=lw-tray-prior]')).toContainText('Prior');
  await expect(tray.locator('[data-cy=lw-series-thumb]').first()).toBeVisible();

  // The engine's study browser and side-panel strip are not rendered.
  await expect(page.locator('[data-cy=studyBrowser-panel], [data-cy=side-panel-header-left]')).toHaveCount(0);

  // Each viewport says which study it shows.
  await expect(page.locator('[data-cy=lw-viewport-study-tag]', { hasText: 'Current' }).first()).toBeVisible();
  await expect(page.locator('[data-cy=lw-viewport-study-tag]', { hasText: 'Prior' }).first()).toBeVisible();

  // Patient safety: another study with the same MRN but a different name or
  // birth date (the fixtures' "other patient") is flagged, never one click away.
  await expect(tray.locator('[data-cy=lw-tray-mismatch]').first()).toBeVisible({ timeout: 15_000 });
  await expect(tray.locator('[data-cy=lw-tray-mismatch]').first()).toContainText('Check before comparing: different name, different birth date');
  await expect(tray.locator('[data-cy=lw-tray-older-study]', { hasText: /other patient/i })).toHaveCount(0);
  await expect(tray.locator('[data-cy=lw-tray-mismatch] button')).toHaveCount(0);

  // Click the prior's first series: the active viewport now shows it.
  await tray.locator('[data-cy=lw-tray-prior] [data-cy=lw-series-thumb]').first().click();
  await expect(tray.locator('[data-cy=lw-tray-prior] [data-cy=lw-series-thumb][data-active=true]')).toHaveCount(1);

  // Opened from the prior alone, the newer study is listed as newer, not older.
  await page.goto(`/reading?StudyInstanceUIDs=${prior}`);
  await expect(page.locator('[data-cy=lw-tray-newer] [data-cy=lw-tray-older-study]').first()).toBeVisible({ timeout: 30_000 });
  await page.goto(`/reading?StudyInstanceUIDs=${current},${prior}`);
  await expect(tray.locator('[data-cy=lw-series-thumb]').first()).toBeVisible({ timeout: 30_000 });

  // Narrow and wide hold the same text, and the choice survives a reload.
  const words = () => tray.locator('h2, p, .lw-match-note, .lw-film-label, .lw-tray-row, .lw-tray-mismatch').evaluateAll(els => els.map(e => e.textContent));
  const before = await words();
  await expect(tray).toHaveAttribute('data-wide', String((page.viewportSize()?.width ?? 0) >= 1600));
  await page.locator('[data-cy=lw-tray-toggle]').click();
  await expect(tray).toHaveAttribute('data-wide', String((page.viewportSize()?.width ?? 0) < 1600));
  expect(await words()).toEqual(before);
  await page.reload();
  await expect(tray).toHaveAttribute('data-wide', String((page.viewportSize()?.width ?? 0) < 1600), { timeout: 30_000 });
  await page.locator('.lw-panes').focus();
  await page.keyboard.press('s');
  await expect(tray).toHaveAttribute('data-wide', String((page.viewportSize()?.width ?? 0) >= 1600));
});

test('inspector lists a new measurement and deletes it', async ({ page }) => {
  await open(page);
  await openCard(page, 'findings');
  const inspector = page.locator('[data-cy=lw-inspector]');
  await expect(inspector.locator('[data-cy=lw-findings-empty]')).toBeVisible();

  await pick(page, 'Length');
  const box = (await page.locator('[data-viewportid]').first().boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.35, box.y + box.height * 0.5);
  await page.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.5);
  const finding = inspector.locator('[data-cy=lw-finding]');
  await expect(finding).toHaveCount(1, { timeout: 10_000 });
  await expect(finding).toContainText(/\d+(\.\d+)? mm/);
  // No engine tracking prompt over the image: findings are simply listed.
  await expect(page.getByText('Track measurements for this series?')).toHaveCount(0);

  // A Length with no extent (both clicks on one point) is dropped, never listed as 0 mm.
  await page.mouse.click(box.x + box.width * 0.4, box.y + box.height * 0.3);
  await page.mouse.click(box.x + box.width * 0.4, box.y + box.height * 0.3);
  await page.waitForTimeout(500);
  await expect(finding).toHaveCount(1);

  await finding.hover();
  await finding.locator('[data-cy=lw-finding-delete]').click();
  await expect(inspector.locator('[data-cy=lw-findings-empty]')).toBeVisible();

  await page.locator('[data-cy=lw-inspector-close]').click();
  await expect(page.locator('[data-cy=lw-findings-pill]')).toContainText('Findings0');
});

test('layout picker and command palette', async ({ page }) => {
  await open(page);
  // 1 × 3: three viewport panes, filled or empty depending on the series available.
  await setLayout(page, '1x3');
  await expect(page.locator('[data-cy=viewport-pane]')).toHaveCount(3, { timeout: 15_000 });
  await page.locator('[data-cy=lw-dock-compare]').click();
  await page.locator('[data-cy=lw-layout-1x1]').click();
  await expect(page.locator('[data-viewportid]')).toHaveCount(1, { timeout: 15_000 });

  await page.keyboard.press('Control+k');
  const palette = page.locator('[data-cy=lw-command-palette]');
  await expect(palette).toBeVisible();
  await page.locator('[data-cy=lw-command-input]').fill('ellipse');
  await expect(palette.locator('[data-cy=lw-command]').first()).toContainText('Ellipse');
  await page.keyboard.press('Enter');
  await expect(palette).toHaveCount(0);
  await expect(page.locator('[data-cy=lw-dock-region]')).toContainText('Ellipse');
  await expect(page.locator('[data-cy=lw-dock-region]')).toHaveAttribute('data-active', 'true');

  // Settings opens from the palette too.
  await page.keyboard.press('Control+k');
  await page.locator('[data-cy=lw-command-input]').fill('shortcuts');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-cy=settings-shortcuts]')).toBeVisible();
});

test('the capsule names the patient whole, says what is missing, and opens the rest', async ({ page }) => {
  await page.route(/\/metadata/, async r => {
    const response = await r.fetch();
    await r.fulfill({ response, json: (await response.json()).map((row: any) => ({ ...row, '00100030': { vr: 'DA' }, '00101010': { vr: 'AS', Value: ['043Y'] } })) });
  });
  await open(page);
  const who = page.locator('[data-cy=leniewer-patient-banner]');
  await expect(who.locator('[data-cy=lw-banner-born]')).toHaveText('No birth date');
  await expect(who.locator('[data-cy=lw-banner-age]')).toContainText('Age 43 Y');
  await who.locator('[data-cy=lw-banner-name]').click();
  await expect(page.locator('[data-cy=lw-banner-details]')).toContainText('Study date');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-cy=lw-banner-details]')).toHaveCount(0);
});

for (const [width, height] of [[1024, 768], [1366, 768], [1920, 1080], [3840, 2160]]) {
  test(`${width} x ${height}: nothing over the images, label and patient on screen`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page);
    // A message stands in the left column.
    await page.evaluate(() => (window as any).services.uiNotificationService.show({ title: 'Export', message: 'Saved', type: 'success', duration: 9000 }));
    await expect(page.locator('[data-cy=lw-notice]')).toBeVisible();
    const seen = await page.evaluate(() => {
      const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
      const panes = box('.lw-panes');
      const outside = (s: string) => {
        const b = box(s);
        return b.width > 0 && b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight && (b.right <= panes.left + 1 || b.left >= panes.right - 1 || b.bottom <= panes.top + 1 || b.top >= panes.bottom - 1);
      };
      const scrolled = (e: Element | null): boolean => !!e && (/auto|scroll/.test(getComputedStyle(e).overflowY) || scrolled(e.parentElement));
      return {
        parts: ['[data-cy=lw-banner-name]', '[data-cy=leniewer-regulatory-label]', '[data-cy=leniewer-tool-palette]', '[data-cy=lw-notice]'].filter(s => !outside(s)),
        labelScrolls: scrolled(document.querySelector('[data-cy=leniewer-regulatory-label]')),
        wide: document.documentElement.scrollWidth > innerWidth,
      };
    });
    expect(seen).toEqual({ parts: [], labelScrolls: false, wide: false });
  });
}

test('findings card: P opens it beside the images, P or Esc closes it, rows say tool, image and value', async ({ page }) => {
  await open(page);
  const card = page.locator('[data-cy=lw-inspector]');
  const pill = page.locator('[data-cy=lw-findings-pill]');
  await expect(card).toHaveCount(0);
  await expect(pill).toHaveAttribute('aria-label', 'Findings, 0');
  const width = () => page.locator('.lw-panes').evaluate(e => e.clientWidth);
  const full = await width();

  // Drawn on the third image.
  const number = page.locator('[data-cy=viewport-pane]').first().locator('[data-part=n]');
  await expect(number).toHaveText(/^1 /);
  await page.locator('.lw-panes').focus();
  for (let i = 0; i < 2; i++) await page.keyboard.press('ArrowDown');
  await expect(number).toHaveText(/^3 /);
  await pick(page, 'Length');
  const box = (await page.locator('[data-viewportid]').first().boundingBox())!;
  await page.mouse.click(box.x + box.width * 0.35, box.y + box.height * 0.5);
  await page.mouse.click(box.x + box.width * 0.6, box.y + box.height * 0.5);
  await expect(pill).toHaveAttribute('aria-label', 'Findings, 1');

  await page.locator('.lw-panes').focus();
  await page.keyboard.press('p');
  await expect(card.locator('[data-cy=lw-finding]')).toContainText(/^Length\s*[\d.]+ mm\s*Image 3$/);
  expect(await width()).toBeLessThan(full);
  expect(await card.evaluate(e => e.getBoundingClientRect().left >= document.querySelector('.lw-panes')!.getBoundingClientRect().right)).toBe(true);
  await page.keyboard.press('p');
  await expect(card).toHaveCount(0);
  await expect.poll(width).toBe(full);

  // From the button by keyboard: the keyboard goes into the card, and Esc gives it back to the images.
  await pill.focus();
  await page.keyboard.press('Enter');
  await expect(card.locator('[role=tab][aria-selected=true]')).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('[data-cy=keyImages-btn]')).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('Escape');
  await expect(card).toHaveCount(0);
  await expect(page.locator('.lw-panes')).toBeFocused();
  // It opens on the last tab.
  await page.keyboard.press('p');
  await expect(page.locator('[data-cy=keyImages-btn]')).toHaveAttribute('aria-selected', 'true');
});

test('the findings button warns while key images are not saved', async ({ page }) => {
  await open(page);
  const pill = page.locator('[data-cy=lw-findings-pill]');
  await expect(pill.locator('[data-unsaved=true]')).toHaveCount(0);
  await expect(page.locator('[data-cy=viewport-pane]').first().locator('[data-part=n]')).toHaveText(/^1 /);
  await page.locator('.lw-panes').focus();
  await page.keyboard.press('k');
  await expect(pill.locator('[data-unsaved=true]')).toBeVisible();
  await expect(pill).toHaveAttribute('aria-label', 'Findings, 0. Not saved to the archive: key images');
  await page.keyboard.press('k');
  await expect(pill.locator('[data-unsaved=true]')).toHaveCount(0);
});

test('safety: no menu, Find or dialog covers the patient line in a small window', async ({ page }) => {
  for (const [width, height] of [[360, 740], [390, 844], [844, 390], [768, 1024]]) {
    await page.setViewportSize({ width, height });
    await page.goto(`/reading?StudyInstanceUIDs=${process.env.LENIEWER_CURRENT_STUDY}`);
    await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible();
    const line = page.locator('.lw-line');
    /** At points all over the line, the line itself is on top. */
    const isFree = () =>
      line.evaluate(el => {
        const r = el.getBoundingClientRect();
        return [0.02, 0.2, 0.4, 0.6, 0.8, 0.98].every(x => [0.1, 0.5, 0.9].every(y => el.contains(document.elementsFromPoint(r.left + r.width * x, r.top + r.height * y).find(e => !e.matches('.lw-ring-ground, .lw-menu-ground'))!)));
      });
    for (const button of await page.locator('[data-cy^=lw-dock-]:visible').evaluateAll(list => list.map(b => b.getAttribute('data-cy')!))) {
      await page.locator(`[data-cy=${button}]`).click();
      const menu = page.locator('.lw-dock-menu');
      if (!(await menu.count())) continue;
      await expect(menu).toBeVisible();
      expect(await isFree(), `${button} at ${width} x ${height}`).toBe(true);
      // All of it can be reached.
      expect(await menu.evaluate(el => el.scrollHeight <= el.clientHeight || getComputedStyle(el).overflowY === 'auto')).toBe(true);
      await page.keyboard.press('Escape');
    }
    await page.mouse.click(width / 2, height / 2, { button: 'right' });
    await page.waitForTimeout(300);
    expect(await isFree(), `ring at ${width} x ${height}`).toBe(true);
    await page.keyboard.press('Escape');
  }
});
