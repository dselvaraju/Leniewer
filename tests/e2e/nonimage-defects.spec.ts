import { expect, Page, test } from '@playwright/test';

/**
 * Defects found at gate 4 (docs/features/ecg-pdf-video-open.md, "Test report").
 * Each test failed on the build it was written against.
 * Fixtures: tests/fixtures/generate_nonimage.py. Files are altered on their way to the browser.
 */
const study = process.env.LENIEWER_NONIMAGE_STUDY;
test.skip(!study, 'Set LENIEWER_NONIMAGE_STUDY');
test.use({ viewport: { width: 1440, height: 1000 } });

const message = (page: Page) => page.locator('[data-cy=lw-item-message]');
const thumb = (page: Page, name: string) =>
  page.locator('[data-cy=lw-series-thumb]').filter({ has: page.locator('.lw-thumb-name', { hasText: new RegExp(`${name}$`) }) });

async function open(page: Page) {
  await page.goto(`/reading?StudyInstanceUIDs=${study}`);
  await expect(page.locator('[data-cy=lw-series-thumb]').first()).toBeVisible({ timeout: 30_000 });
}

/** Changes the bytes of whole files (ECG, PDF) before the viewer reads them. Lengths must not change. */
async function alterFiles(page: Page, alter: (bytes: Buffer) => Buffer) {
  await page.route(/\/instances\/[\d.]+$/, async route => {
    const response = await route.fetch();
    const before = await response.body();
    const after = alter(Buffer.from(before));
    expect(after.length).toBe(before.length);
    await route.fulfill({ response, body: after });
  });
}

/** The frames of the readable CT, by instance number. */
async function ctFrames(page: Page): Promise<Map<number, string>> {
  const instances = await (await page.request.get(`/pacs/dicom-web/studies/${study}/metadata`)).json();
  return new Map(
    instances
      .filter((i: any) => i['0008103E']?.Value?.[0] === 'CT beside the ECG')
      .map((i: any) => [i['00200013'].Value[0], i['00080018'].Value[0]])
  );
}

test('safety: a correction factor that cannot be read is not taken for 1', async ({ page }) => {
  await alterFiles(page, b => Buffer.from(b.toString('latin1').replaceAll('\x3a\x00\x12\x02DS\x04\x001.25', '\x3a\x00\x12\x02DS\x04\x001,25'), 'latin1'));
  await open(page);
  await thumb(page, 'ECG calibrated').click();
  await expect(page.locator('[data-cy=lw-ecg]')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('[data-cy=lw-ecg-uncalibrated]')).toBeVisible();
});

test('safety: a filled form field in a PDF is shown, or the reader is told', async ({ page }) => {
  const text = 'BT /F1 20 Tf 72 700 Td (Result:) Tj ET';
  const objects = [
    '<</Type/Catalog/Pages 2 0 R/AcroForm<</Fields[6 0 R]/DA(/F1 12 Tf 0 g)/DR<</Font<</F1 5 0 R>>>>>>>>',
    '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>/Annots[6 0 R]>>',
    `<</Length ${text.length}>>stream\n${text}\nendstream`,
    '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>',
    '<</Type/Annot/Subtype/Widget/FT/Tx/F 4/T(r)/V(POSITIVE)/P 3 0 R/Rect[260 690 500 720]/DA(/F1 18 Tf 0 g)>>',
  ];
  let pdf = '%PDF-1.7\n';
  const offsets = objects.map((o, i) => {
    const at = pdf.length;
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return at;
  });
  const xref = pdf.length;
  const table = offsets.map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('');
  const tail = `xref\n0 7\n0000000000 65535 f \n${table}trailer<</Size 7/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
  await alterFiles(page, b => {
    const start = b.indexOf('%PDF-');
    const end = b.indexOf('%%EOF', start) + 5;
    if (start < 0) return b;
    // Padding goes before the cross-reference table, so that the file still ends in %%EOF.
    const padding = end - start - pdf.length - tail.length;
    expect(padding).toBeGreaterThanOrEqual(0);
    b.write(pdf + ' '.repeat(padding) + tail.replace(`startxref\n${xref}`, `startxref\n${xref + padding}`.slice(0, 10 + String(xref).length)), start, 'latin1');
    return b;
  });
  await open(page);
  await thumb(page, 'PDF three pages').click();
  const first = page.locator('[data-cy=lw-pdf-page][data-page="1"]');
  await expect(first).toHaveAttribute('data-state', 'drawn', { timeout: 20_000 });
  const dark = (x0: number, x1: number) =>
    first.locator('canvas').evaluate((el, [x0, x1]) => {
      const c = el as HTMLCanvasElement;
      const s = c.width / 612;
      const { data } = c.getContext('2d')!.getImageData(x0 * s, 70 * s, (x1 - x0) * s, 35 * s);
      return data.filter((v, i) => i % 4 === 0 && v < 100).length;
    }, [x0, x1]);
  expect(await dark(72, 200), 'the page text itself').toBeGreaterThan(20);
  const told = await page.locator('[data-cy=lw-pdf-incomplete]').count();
  expect(told || (await dark(260, 500)), 'the value typed into the form').toBeGreaterThan(0);
});

test('safety: a slice missing from a reformatted view is announced', async ({ page }) => {
  const middle = (await ctFrames(page)).get(2)!;
  await page.route(u => u.href.includes(middle) && u.href.includes('/frames'), r => r.fulfill({ status: 500, body: '' }));
  await open(page);
  await thumb(page, 'CT beside the ECG').click();
  await page.getByText('MPR', { exact: true }).first().click();
  await expect(page.locator('[data-cy=viewport-pane]')).toHaveCount(3, { timeout: 20_000 });
  await expect(message(page).first()).toBeVisible({ timeout: 10_000 });
});

test('blocker: Retry shows an image that has since arrived', async ({ page }) => {
  // A study where nothing else fails: another failed image hides the fault.
  const ct = process.env.LENIEWER_CURRENT_STUDY;
  test.skip(!ct, 'Set LENIEWER_CURRENT_STUDY');
  const url = `/reading?StudyInstanceUIDs=${ct}`;
  await page.goto(url);
  const shown = () =>
    page.evaluate(() => {
      const { viewportGridService, cornerstoneViewportService } = (window as any).services ?? {};
      const id = cornerstoneViewportService && cornerstoneViewportService.getCornerstoneViewport(viewportGridService.getActiveViewportId())?.getCurrentImageId?.();
      return id?.split('/instances/')[1]?.split('/')[0] ?? '';
    });
  // While the page starts, the viewer's services exist before they can answer.
  await expect.poll(() => shown().catch(() => ''), { timeout: 30_000 }).not.toBe('');
  const sop = await shown();
  let down = true;
  await page.route(
    u => u.href.includes('/frames') && u.href.includes(sop),
    r => (down ? r.fulfill({ status: 500, body: '' }) : r.continue())
  );
  await page.goto(url);
  await expect(message(page)).toBeVisible({ timeout: 20_000 });
  await page.waitForTimeout(2_000);
  down = false;
  await page.locator('[data-cy=lw-item-retry]').click();
  await expect(message(page)).toHaveCount(0, { timeout: 10_000 });
});

test('major: an image lost to the network is not called damaged, and can be retried', async ({ page }) => {
  await page.route(/\/frames/, r => r.abort('internetdisconnected'));
  await open(page);
  await thumb(page, 'CT beside the ECG').click();
  await expect(message(page)).toBeVisible({ timeout: 20_000 });
  await expect(message(page)).toHaveAttribute('data-kind', 'failed');
});

test('major: Backspace on an ECG leaves the measurements of another viewport alone', async ({ page }) => {
  await open(page);
  await thumb(page, 'CT beside the ECG').click();
  await page.locator('[data-cy=Layout]').first().click();
  await page.locator('[data-cy=lw-grid-1x2]').click();
  const panes = page.locator('[data-cy=viewport-pane]');
  await expect(panes).toHaveCount(2);
  await page.waitForTimeout(1_500);
  await panes.nth(1).click({ position: { x: 200, y: 12 } });
  await thumb(page, 'ECG calibrated').click();
  await expect(panes.nth(1).locator('[data-cy=lw-ecg]')).toBeVisible({ timeout: 20_000 });
  await panes.nth(0).click({ position: { x: 200, y: 200 } });
  await page.locator('[data-cy=Length]').first().click();
  const box = (await panes.nth(0).boundingBox())!;
  await page.mouse.move(box.x + 150, box.y + 350);
  await page.mouse.down();
  await page.mouse.move(box.x + 300, box.y + 400, { steps: 5 });
  await page.mouse.up();
  const count = () => page.evaluate(() => (window as any).services.measurementService.getMeasurements().length);
  await expect.poll(count).toBe(1);
  await panes.nth(1).click({ position: { x: 200, y: 12 } });
  await page.keyboard.press('Backspace');
  await page.waitForTimeout(500);
  expect(await count()).toBe(1);
});
