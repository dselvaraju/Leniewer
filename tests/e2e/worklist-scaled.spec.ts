import { expect, test } from '@playwright/test';

/** A display at 125%, as Windows laptops come: rows stand at fractions of a pixel once scrolled. */
test.use({
  viewport: null,
  deviceScaleFactor: undefined,
  launchOptions: { executablePath: process.env.CHROME_PATH || undefined, args: ['--force-device-scale-factor=1.25', '--window-size=1366,768'] },
});

test('at 125% display scaling, a study opens right after scrolling', async ({ page, context }) => {
  const long = 'CHEST ABDOMEN PELVIS WITH CONTRAST LATE PHASE AND THREE PLANES CORRECTED';
  await page.route(/\/dicom-web\/studies/, route => {
    const url = new URL(route.request().url());
    if (!url.pathname.endsWith('/studies')) return route.fulfill({ status: 404, body: '' });
    return route.fulfill({
      json: Array.from({ length: 60 }, (_, i) => ({
        '0020000D': { vr: 'UI', Value: [`1.${i + 1}`] },
        '00080020': { vr: 'DA', Value: ['20261230'] },
        '00080030': { vr: 'TM', Value: [String(200000 - i)] },
        '00080061': { vr: 'CS', Value: ['CT'] },
        '00081030': { vr: 'LO', Value: [i % 3 ? 'CHEST' : long] },
        '00100010': { vr: 'PN', Value: [{ Alphabetic: `Patient${i + 1}^A` }] },
        '00100020': { vr: 'LO', Value: [`ID-${i + 1}`] },
      })),
    });
  });
  await page.goto('/');
  await expect(page.locator('[data-uid]').first()).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(900);
  const box = (await page.locator('.lw-wl-rows').boundingBox())!;
  const x = box.x + 260;
  await page.mouse.move(x, box.y + 200);
  for (const step of [7.37, 11.6, 23.3, 7.37, 11.6, 23.3]) {
    for (let i = 0; i < 5; i++) {
      await page.mouse.wheel(0, step);
      await page.waitForTimeout(16);
    }
    await page.waitForTimeout(100);
    const y = await page.evaluate(([left, top]) => {
      for (let at = top; at < top + 60; at += 6) if (document.elementFromPoint(left, at)?.closest('[data-uid]')) return at;
      return top;
    }, [x, box.y + 200]);
    const opened = context.waitForEvent('page', { timeout: 3000 });
    await page.keyboard.down('Control');
    await page.mouse.click(x, y);
    await page.keyboard.up('Control');
    await (await opened).close();
    await page.waitForTimeout(300);
  }
});
