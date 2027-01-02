import { APIRequestContext, expect, Page, test } from '@playwright/test';
import { finishReport, openCard, openReview, pick, review, saveFromReview } from './dock';

// The prior CT is used alone, so this spec never touches the current study's archive state.
const study = process.env.LENIEWER_PRIOR_STUDY;

test.skip(!study, 'Set LENIEWER_PRIOR_STUDY');

async function reportSeries(request: APIRequestContext) {
  const res = await request.get(`/pacs/dicom-web/studies/${study}/series?Modality=SR`);
  return res.status() === 200 ? ((await res.json()) as any[]) : [];
}

async function deleteReports(request: APIRequestContext) {
  for (const s of await reportSeries(request)) {
    const lookup = await (await request.post('/pacs/tools/lookup', { data: s['0020000E'].Value[0] })).json();
    for (const hit of lookup) await request.delete(`/pacs/series/${hit.ID}`);
  }
}

async function openReport(page: Page) {
  await page.goto(`/reading?StudyInstanceUIDs=${study}`);
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, {
    timeout: 30_000,
  });
  await openCard(page, 'report');
  const panel = page.locator('[data-cy=leniewer-report-panel]');
  await expect(panel).toBeVisible();
  return panel;
}

test.beforeAll(async ({ request }) => deleteReports(request));
test.afterAll(async ({ request }) => deleteReports(request));

test('report: write, measure, save as DICOM SR, read back elsewhere, finalise and print', async ({
  page,
  request,
}) => {
  let panel = await openReport(page);
  const status = () => panel.locator('[data-cy=leniewer-report-status]');

  // A measurement on the image is listed in the report
  await pick(page, 'Length');
  const pane = page.locator('[data-cy=viewport-pane]').first();
  const box = (await pane.boundingBox())!;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.mouse.move(cx - 60, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 60, cy, { steps: 8 });
  await page.mouse.up();
  await expect(panel.locator('[data-cy=leniewer-report-measurements] li')).toHaveCount(1, { timeout: 10_000 });
  await expect(panel.locator('[data-cy=leniewer-report-measurements]')).toContainText('Length');
  await expect(panel.locator('[data-cy=leniewer-report-measurements]')).toContainText('mm');

  await panel.locator('[data-cy=leniewer-report-findings]').fill('Round lesion in the right lower lobe.');
  await panel.locator('[data-cy=leniewer-report-impression]').fill('Stable since the prior. Follow up in 6 months.');
  await expect(status()).toHaveText('Draft on this workstation. Not saved to the archive.');

  // Save draft: one SR in the study, with the text and the measurement inferred from its image
  await saveFromReview(page);
  await expect(status()).toHaveText('Saved to the archive as preliminary.', { timeout: 15_000 });
  const series = await reportSeries(request);
  expect(series).toHaveLength(1);
  const meta = await (
    await request.get(`/pacs/dicom-web/studies/${study}/series/${series[0]['0020000E'].Value[0]}/metadata`)
  ).json();
  const sr = JSON.stringify(meta);
  expect(sr).toContain('Round lesion in the right lower lobe.');
  expect(sr).toContain('Stable since the prior.');
  expect(sr).toMatch(/Length: [\d.]+ mm/);
  expect(meta[0]['0040A491'].Value[0]).toBe('PARTIAL'); // CompletionFlag

  // Another workstation: the report comes back from the archive; no report series card, no error
  await page.evaluate(() => Object.keys(localStorage).filter(k => k.startsWith('leniewer.report.')).forEach(k => localStorage.removeItem(k)));
  panel = await openReport(page);
  await expect(panel.locator('[data-cy=leniewer-report-findings]')).toHaveValue(
    'Round lesion in the right lower lobe.',
    { timeout: 15_000 }
  );
  await expect(panel.locator('[data-cy=leniewer-report-impression]')).toHaveValue(
    'Stable since the prior. Follow up in 6 months.'
  );
  await expect(status()).toHaveText('Saved to the archive as preliminary.');
  await expect(page.getByText('Report (Leniewer)')).toHaveCount(0);
  await expect(page.getByText(/something went wrong/i)).toHaveCount(0);

  // Edit, then mark final
  await panel.locator('[data-cy=leniewer-report-impression]').fill('Stable since the prior. No follow-up needed.');
  await expect(status()).toHaveText('Changed since the last save.');
  await saveFromReview(page, 'final');
  await expect(status()).toHaveText('Saved to the archive as final (not signed).', { timeout: 15_000 });
  await openReview(page);
  await expect(review(page).locator('[data-cy=leniewer-report-final]')).toBeDisabled();

  // Print (dialog suppressed in the test): header, text and the regulatory notice
  await page.evaluate(() => ((window as any).__LENIEWER_NO_PRINT_DIALOG__ = true));
  await finishReport(page, 'print');
  const printed = page.frameLocator('#leniewer-report-print');
  await expect(printed.locator('body')).toContainText('No follow-up needed.');
  await expect(printed.locator('body')).toContainText('LENIEWER-SYN-001');
  await expect(printed.locator('[data-cy=report-status]')).toHaveText('Final (not signed)');
  await expect(printed.locator('body')).toContainText('Not cleared for diagnostic use');
  await expect(printed.locator('body')).not.toContainText('OHIF');
});
