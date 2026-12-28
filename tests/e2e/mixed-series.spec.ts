import { expect, test } from '@playwright/test';

/** A series the engine itself refuses is not built into a volume from an empty plane either. */
const ct = process.env.LENIEWER_CURRENT_STUDY;
test.skip(!ct, 'Set LENIEWER_CURRENT_STUDY');
const z = (r: any) => r['00200032'].Value[2];

for (const kind of ['two images at each position', 'one image at another angle']) {
  test(`safety: a series with missing slices and ${kind} is not built into a volume`, async ({ page }) => {
    await page.route(/\/metadata/, async r => {
      const response = await r.fetch();
      const all: any[] = (await response.json()).sort((a: any, b: any) => z(a) - z(b));
      const rows = [...all.slice(0, 40), ...all.slice(50)];
      if (kind.startsWith('two')) for (let i = 1; i < rows.length; i += 2) rows[i]['00200032'].Value = [...rows[i - 1]['00200032'].Value];
      else rows[rows.length - 1]['00200037'].Value = [1, 0, 0, 0, 0.98, 0.199];
      await r.fulfill({ response, json: rows });
    });
    await page.goto(`/reading?StudyInstanceUIDs=${ct}&hangingProtocolId=mpr`);
    await page.locator('.lw-film').first().dblclick();
    await page.waitForTimeout(6000);
    const volumes = await page.evaluate(() => (window as any).cornerstone.getEnabledElements().filter((e: any) => e.viewport.type !== 'stack' && e.viewport.getActors().length).length);
    expect(volumes, 'panes that show the series as a volume').toBe(0);
  });
}
