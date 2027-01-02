import { APIRequestContext, expect, Page, test } from '@playwright/test';
import { openCard } from './dock';

const study = process.env.LENIEWER_CURRENT_STUDY;

test.skip(!study, 'Set LENIEWER_CURRENT_STUDY');

/** Removes Key Object Selection series from the test study, so runs start clean. */
async function deleteKeyImageSeries(request: APIRequestContext) {
  const res = await request.get(`/pacs/dicom-web/studies/${study}/series?Modality=KO`);
  const series = res.status() === 200 ? await res.json() : [];
  for (const s of series) {
    const uid = s['0020000E'].Value[0];
    const lookup = await (await request.post('/pacs/tools/lookup', { data: uid })).json();
    for (const hit of lookup) await request.delete(`/pacs/series/${hit.ID}`);
  }
}

async function koCount(request: APIRequestContext) {
  const res = await request.get(`/pacs/dicom-web/studies/${study}/series?Modality=KO`);
  return res.status() === 200 ? (await res.json()).length : 0;
}

async function openStudy(page: Page) {
  await page.goto(`/reading?StudyInstanceUIDs=${study}`);
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, {
    timeout: 30_000,
  });
  await openCard(page, 'keyImages');
  return page.locator('[data-cy=leniewer-key-images-panel]');
}

test.beforeAll(async ({ request }) => deleteKeyImageSeries(request));
test.afterAll(async ({ request }) => deleteKeyImageSeries(request));

test('key images are saved to the archive as a KOS and read back on another workstation', async ({
  page,
  request,
}) => {
  let panel = await openStudy(page);
  const pane = page.locator('[data-cy=viewport-pane]').first();
  const status = panel.locator('[data-cy=leniewer-key-images-status]');
  await pane.click({ position: { x: 200, y: 200 } });

  // Flag the first and the last image
  await page.keyboard.press('k');
  await page.keyboard.press('End');
  await expect(pane).toContainText(/(\d+) \/ \1/);
  await page.keyboard.press('k');
  await expect(panel).toContainText('Key images (2)');
  await expect(status).toHaveText('Not saved to the archive yet.');

  // Save: one KO series appears in the study
  await panel.locator('[data-cy=leniewer-key-images-save]').click();
  await expect(status).toHaveText('Saved to the archive.', { timeout: 15_000 });
  await expect(panel.locator('[data-cy=leniewer-key-images-save]')).toHaveCount(0);
  expect(await koCount(request)).toBe(1);

  // Another workstation: nothing stored locally, the flags come from the archive
  await page.evaluate(() => {
    Object.keys(localStorage).filter(k => k.startsWith('leniewer.keyImages.')).forEach(k => localStorage.removeItem(k));
  });
  panel = await openStudy(page);
  await expect(panel).toContainText('Key images (2)', { timeout: 15_000 });
  await expect(panel.locator('[data-cy=leniewer-key-images-status]')).toHaveText('Saved to the archive.');
  // The KOS is a note about images, not a series: no series card, no failed image load
  await expect(page.getByText('Key images (Leniewer)')).toHaveCount(0);
  // The study header lists image modalities only
  await expect(page.getByText(/\\KO\b/)).toHaveCount(0);
  await expect(page.getByText(/\\KO\b/)).toHaveCount(0); // study header lists image modalities only
  await expect(page.getByText(/something went wrong/i)).toHaveCount(0);
  await expect(page.locator('[data-sonner-toast][data-type=error]')).toHaveCount(0);
  // The read-back entries still jump to their image
  await panel.locator('[data-cy=leniewer-key-image-entry]').last().click();
  await expect(page.locator('[data-cy=leniewer-key-image-badge]')).toBeVisible({ timeout: 15_000 });

  // Removing a flag here is not undone by the archive copy on the next open
  const entry = panel.locator('[data-cy=leniewer-key-image-entry]').first();
  await entry.hover();
  await panel.getByRole('button', { name: 'Remove key image' }).first().click();
  await expect(panel).toContainText('Key images (1)');
  await expect(panel.locator('[data-cy=leniewer-key-images-status]')).toHaveText('Not saved to the archive yet.');
  panel = await openStudy(page);
  await expect(panel).toContainText('Key images (1)');

  // Removing the last flag cannot empty the archive copy, and the panel says so
  await panel.locator('[data-cy=leniewer-key-image-entry]').hover();
  await panel.getByRole('button', { name: 'Remove key image' }).click();
  await expect(panel).toContainText('Key images (0)');
  await expect(panel.locator('[data-cy=leniewer-key-images-status]')).toHaveText(
    'Removed here. The archive still has 2 key images.'
  );
  await expect(panel.locator('[data-cy=leniewer-key-images-save]')).toHaveCount(0);
  await expect(page.getByText(/something went wrong/i)).toHaveCount(0);
});
