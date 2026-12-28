import { expect, Page, test } from '@playwright/test';

/**
 * What was put right after gate 4 (docs/features/ecg-pdf-video-open.md) and is
 * not covered by nonimage-defects.spec.ts. Nothing here needs more than the
 * fixtures of generate_nonimage.py and generate_ct.py: files and answers are
 * altered on their way to the browser.
 */
const study = process.env.LENIEWER_NONIMAGE_STUDY;
const ct = process.env.LENIEWER_CURRENT_STUDY;
const prior = process.env.LENIEWER_PRIOR_STUDY;
const petct = process.env.LENIEWER_PETCT_STUDY;
test.skip(!study, 'Set LENIEWER_NONIMAGE_STUDY');
test.use({ viewport: { width: 1440, height: 1000 } });

const message = (page: Page) => page.locator('[data-cy=lw-item-message]');
const thumb = (page: Page, name: string) =>
  page.locator('[data-cy=lw-series-thumb]').filter({ has: page.locator('.lw-thumb-name', { hasText: new RegExp(`${name}$`) }) });

async function open(page: Page, uids = study) {
  await page.goto(`/reading?StudyInstanceUIDs=${uids}`);
  await expect(page.locator('[data-cy=lw-series-thumb]').first()).toBeVisible({ timeout: 30_000 });
}

async function openEcg(page: Page, name = 'ECG calibrated') {
  await open(page);
  await thumb(page, name).click();
  await expect(page.locator('[data-cy=lw-ecg], [data-cy=lw-item-message]').first()).toBeVisible({ timeout: 20_000 });
}

/** Changes the bytes of whole files before the viewer reads them. Lengths must not change. */
async function alterFiles(page: Page, alter: (file: string) => string) {
  await page.route(/\/instances\/[\d.]+$/, async route => {
    const response = await route.fetch();
    const before = (await response.body()).toString('latin1');
    const after = alter(before);
    expect(after.length).toBe(before.length);
    await route.fulfill({ response, body: Buffer.from(after, 'latin1') });
  });
}

/** One DICOM element (explicit VR, little endian, decimal string), as bytes. */
const ds = (element: string, value: string) => `\x3a\x00${element}\x02DS${String.fromCharCode(value.length)}\x00${value}`;
const CORRECTION = '\x12';
const BASELINE = '\x13';
const TIME_SKEW = '\x14';
const el = (last: string, value: string) => ds(last, value);

/** Nothing of the engine's own error handling, in this page's whole life. */
async function neverShowsEngineErrors(page: Page) {
  await page.addInitScript(() => {
    const bad = /something went wrong|report issue|show details|github\.com|ohif/i;
    (window as any).__bad = [];
    const look = () => {
      const text = document.body?.innerText ?? '';
      const links = [...document.querySelectorAll('a[href]')].map(a => (a as HTMLAnchorElement).href).join(' ');
      if (bad.test(text) || bad.test(links) || document.querySelector('[data-sonner-toast]')) (window as any).__bad.push(text.match(bad)?.[0] ?? 'toast');
    };
    new MutationObserver(look).observe(document, { childList: true, subtree: true, characterData: true });
  });
  return async () => expect(await page.evaluate(() => (window as any).__bad)).toEqual([]);
}

// ---------- 1: calibration ----------

for (const [what, from, to] of [
  ['a correction factor of zero', el(CORRECTION, '1.25'), el(CORRECTION, '0.00')],
  ['a correction factor left empty', el(CORRECTION, '1.25'), el(CORRECTION, '    ')],
  ['a baseline that cannot be read', el(BASELINE, '100 '), el(BASELINE, '1x0 ')],
  ['a sensitivity that cannot be read', el('\x10', '2.5 '), el('\x10', '2,5 ')],
] as const) {
  test(`1: ${what} means no amplitude is claimed`, async ({ page }) => {
    let hits = 0;
    await alterFiles(page, f => f.replaceAll(from, () => (hits++, to)));
    await openEcg(page);
    await expect(page.locator('[data-cy=lw-ecg-uncalibrated]')).toBeVisible();
    await expect(page.locator('[data-cy=lw-ecg-scale]')).not.toContainText('mV');
    expect(hits).toBeGreaterThan(0);
  });
}

test('1: a sampling frequency that cannot be read means no trace', async ({ page }) => {
  let hits = 0;
  await alterFiles(page, f => f.replaceAll('\x3a\x00\x1a\x00DS\x04\x00500 ', () => (hits++, '\x3a\x00\x1a\x00DS\x04\x005,0 ')));
  await openEcg(page);
  await expect(message(page)).toHaveAttribute('data-kind', 'damaged');
  await expect(page.locator('[data-cy=lw-ecg-canvas]')).toHaveCount(0);
  expect(hits).toBeGreaterThan(0);
});

// ---------- 2: PDF forms ----------

/** A one-page form with the given field, written over the document in the file. */
function formFile(file: string, field: string) {
  const text = 'BT /F1 20 Tf 72 700 Td (Result:) Tj ET';
  const objects = [
    '<</Type/Catalog/Pages 2 0 R/AcroForm<</Fields[6 0 R]/DR<</Font<</F1 5 0 R>>>>>>>>',
    '<</Type/Pages/Kids[3 0 R]/Count 1>>',
    '<</Type/Page/Parent 2 0 R/MediaBox[0 0 612 792]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>/Annots[6 0 R]>>',
    `<</Length ${text.length}>>stream\n${text}\nendstream`,
    '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>',
    `<</Type/Annot/Subtype/Widget/F 4/T(r)/P 3 0 R/Rect[260 690 500 720]${field}>>`,
    '<</Type/XObject/Subtype/Form/BBox[0 0 240 30]/Length 0>>stream\n\nendstream', // a picture with nothing in it
  ];
  const start = file.indexOf('%PDF-');
  if (start < 0) return file;
  const end = file.indexOf('%%EOF', start) + 5;
  let pdf = '%PDF-1.7\n';
  const at = objects.map((o, i) => {
    const offset = pdf.length;
    pdf += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return offset;
  });
  const tail = (xref: string) =>
    `xref\n0 8\n0000000000 65535 f \n${at.map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer<</Size 8/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`;
  const xref = end - start - tail('0000').length;
  expect(xref).toBeGreaterThanOrEqual(pdf.length);
  return file.slice(0, start) + pdf.padEnd(xref) + tail(String(xref).padStart(4, '0')) + file.slice(end);
}

const inkIn = (page: Page) =>
  page.locator('[data-cy=lw-pdf-page][data-page="1"] canvas').evaluate(e => {
    const c = e as HTMLCanvasElement;
    const s = c.width / 612;
    const { data } = c.getContext('2d')!.getImageData(262 * s, 74 * s, 236 * s, 26 * s);
    return data.filter((v, i) => i % 4 === 0 && v < 100).length;
  });

for (const [what, field, drawn] of [
  ['a text value beside an empty picture', '/FT/Tx/V(POSITIVE)/DA(/F1 18 Tf 0 g)/AP<</N 7 0 R>>', true],
  ['a text value without a font setting', '/FT/Tx/V(POSITIVE)', false],
  ['a chosen list value', '/FT/Ch/Ff 131072/Opt[(NEGATIVE)(POSITIVE)]/V(POSITIVE)/DA(/F1 18 Tf 0 g)', true],
  ['a ticked box', '/FT/Btn/V/Yes/AS/Yes', false],
  ['a value that may be only the default', '/FT/Tx/DV(POSITIVE)/DA(/F1 18 Tf 0 g)', false],
] as const) {
  test(`2: ${what} is ${drawn ? 'drawn' : 'announced as possibly missing'}`, async ({ page }) => {
    await alterFiles(page, f => formFile(f, field));
    await open(page);
    await thumb(page, 'PDF three pages').click();
    await expect(page.locator('[data-cy=lw-pdf-page][data-page="1"]')).toHaveAttribute('data-state', 'drawn', { timeout: 20_000 });
    const told = page.locator('[data-cy=lw-pdf-incomplete]');
    if (drawn) {
      expect(await inkIn(page)).toBeGreaterThan(20);
      await expect(told).toHaveCount(0);
    } else {
      await expect(told).toContainText('may not be shown');
    }
  });
}

// ---------- 3: volumes ----------

/** Fails every `nth` image of a series until told otherwise; returns how many differ. */
async function loseImages(page: Page, uid: string, modality: string, lost: (i: number) => boolean) {
  const all: any[] = await (await page.request.get(`/pacs/dicom-web/studies/${uid}/metadata`)).json();
  const sops = all.filter(i => i['00080060'].Value[0] === modality).map(i => i['00080018'].Value[0]).sort();
  const gone = new Set(sops.filter((_, i) => lost(i)));
  const state = { down: true, lost: gone.size, total: sops.length };
  await page.route(/\/frames/, r =>
    state.down && gone.has(r.request().url().split('/instances/')[1].split('/')[0]) ? r.fulfill({ status: 500, body: '' }) : r.fallback()
  );
  return state;
}

const partial = (page: Page) => page.locator('[data-cy=lw-item-message][data-partial]');

test('3: every MPR pane says how many images are missing, draws the gap as empty, and Retry fills it', async ({ page }) => {
  const all: any[] = await (await page.request.get(`/pacs/dicom-web/studies/${study}/metadata`)).json();
  const middle = all.find(i => i['0008103E']?.Value?.[0] === 'CT beside the ECG' && i['00200013'].Value[0] === 2)['00080018'].Value[0];
  let down = true;
  await page.route(u => u.href.includes(middle) && u.href.includes('/frames'), r => (down ? r.fulfill({ status: 500, body: '' }) : r.continue()));
  await open(page);
  await thumb(page, 'CT beside the ECG').click();
  await page.locator('[data-cy="leniewer.mpr"]').click();
  await expect(partial(page)).toHaveCount(3, { timeout: 20_000 });
  for (const m of await partial(page).all()) await expect(m).toContainText('CT: 1 of 3 images is missing');

  /** Brightness in the middle of each pane; the reformats cut through the missing slice there. */
  const centres = () =>
    page.evaluate(() => {
      const { cornerstoneViewportService, viewportGridService } = (window as any).services;
      return [...viewportGridService.getState().viewports.keys()].map(id => {
        const c = cornerstoneViewportService.getCornerstoneViewport(id).getCanvas();
        const [r, g, b] = c.getContext('2d').getImageData(c.width / 2, c.height / 2, 1, 1).data;
        return (r + g + b) / 3;
      });
    });
  await expect.poll(async () => Math.max(...(await centres())), { timeout: 10_000 }).toBeLessThan(20);
  // It stays, whatever the reader does.
  await page.waitForTimeout(12_000);
  await expect(partial(page)).toHaveCount(3);
  down = false;
  await partial(page).first().locator('[data-cy=lw-item-retry]').click();
  await expect(message(page)).toHaveCount(0, { timeout: 10_000 });
  await expect.poll(async () => Math.min(...(await centres())), { timeout: 10_000 }).toBeGreaterThan(80);
});

test('3: when no image of the volume loads there is a message and no grey planes', async ({ page }) => {
  await page.route(/\/frames/, r => r.fulfill({ status: 500, body: '' }));
  await open(page);
  await thumb(page, 'CT beside the ECG').click();
  await page.locator('[data-cy="leniewer.mpr"]').click();
  await expect(page.locator('[data-cy=viewport-pane]')).toHaveCount(3, { timeout: 20_000 });
  await expect(message(page)).toHaveCount(3, { timeout: 20_000 });
  await expect(partial(page)).toHaveCount(0);
  await expect(message(page).first()).toContainText('None of the images could be loaded');
});

test('3: the 3D view carries the message too', async ({ page }) => {
  test.setTimeout(240_000); // each 3D drawing takes seconds without a graphics card
  test.skip(!ct, 'Set LENIEWER_CURRENT_STUDY');
  const s = await loseImages(page, ct!, 'CT', i => i % 50 === 7);
  await open(page, ct);
  // Every image is asked for before the slow drawing of the 3D view begins.
  await page.locator('[data-cy="leniewer.mpr"]').click();
  await expect(partial(page)).toHaveCount(3, { timeout: 40_000 });
  await expect(partial(page).first()).not.toContainText('still loading', { timeout: 40_000 });
  await page.locator('[data-cy="leniewer.3d"]').click();
  await expect(page.locator('[data-cy=viewport-pane]')).toHaveCount(4, { timeout: 20_000 });
  await expect(partial(page)).toHaveCount(4, { timeout: 40_000 });
  await expect(partial(page).first()).toContainText(`${s.lost} of ${s.total} images are missing`);
  s.down = false;
  // Drawing in 3D can ask for the images again by itself, so the button may go before it is pressed.
  await expect(async () => {
    const retry = page.locator('[data-cy=lw-item-retry]').first();
    if (await retry.count()) await retry.click({ timeout: 30_000 }).catch(() => {});
    await expect(message(page)).toHaveCount(0, { timeout: 45_000 });
  }).toPass({ timeout: 150_000 });
});

test('3: fusion names the series that is incomplete, or absent', async ({ page }) => {
  test.skip(!petct, 'Set LENIEWER_PETCT_STUDY');
  const some = await loseImages(page, petct!, 'PT', i => i % 20 === 3);
  await open(page, petct);
  await page.locator('[data-cy="leniewer.fusion"]').click();
  await expect(partial(page)).toContainText(`PT: ${some.lost} of ${some.total} images are missing`, { timeout: 40_000 });
  await expect(partial(page)).not.toContainText('CT:');
  some.down = false;

  await page.unroute(/\/frames/);
  const all = await loseImages(page, petct!, 'PT', () => true);
  await open(page, petct);
  await page.locator('[data-cy="leniewer.fusion"]').click();
  await expect(partial(page)).toContainText(`PT: none of the ${all.total} images could be loaded`, { timeout: 40_000 });
});

// ---------- 4 and 5: single images ----------

test('4 and 5: with the network off the image asks for Retry, which fails again, then shows it', async ({ page }) => {
  let down = true;
  await page.route(/\/frames/, r => (down ? r.abort('failed') : r.continue()));
  await open(page);
  await thumb(page, 'CT beside the ECG').click();
  await expect(message(page)).toContainText('Could not be loaded', { timeout: 20_000 });
  await expect(message(page)).not.toContainText(/damaged/i);
  await page.locator('[data-cy=lw-item-retry]').click();
  await expect(message(page)).toContainText('Could not be loaded', { timeout: 10_000 });
  down = false;
  await page.locator('[data-cy=lw-item-retry]').click();
  await expect(message(page)).toHaveCount(0, { timeout: 10_000 });
  await expect(page.locator('.lw-image-problems')).toHaveCount(0);
});

// ---------- 6: commands ----------

test('6: on an ECG nothing changes findings or another viewport, by key, button or command', async ({ page }) => {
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
  const state = () =>
    page.evaluate(() => {
      const { measurementService, viewportGridService, cornerstoneViewportService, hangingProtocolService } = (window as any).services;
      const image = cornerstoneViewportService.getCornerstoneViewport([...viewportGridService.getState().viewports.keys()][0]);
      return JSON.stringify({
        findings: measurementService.getMeasurements().map((m: any) => m.uid),
        panes: viewportGridService.getState().viewports.size,
        stage: hangingProtocolService.getState(),
        slice: image.getCurrentImageIdIndex(),
        look: image.getProperties().voiRange,
        inverted: image.getProperties().invert,
        camera: image.getCamera().parallelScale,
      });
    });
  await expect.poll(async () => JSON.parse(await state()).findings.length).toBe(1);
  await panes.nth(1).click({ position: { x: 200, y: 12 } });
  const before = await state();
  for (const key of ['Backspace', 'Delete', 'Control+z', 'Control+y', 'i', 'r', 'h', 'v', '+', '-', '=', 'Space', '1', '2', '3', '.', ',', '/', 'l', 'm', 'c', 'z', 'w', 'Escape']) {
    await page.keyboard.press(key);
  }
  // Every command of the engine and of Leniewer that is not a layout, navigation or window command.
  const ran = await page.evaluate(async () => {
    const { commandsManager, services } = window as any;
    if (!commandsManager) return 'no commandsManager';
    const uid = services.measurementService.getMeasurements()[0].uid;
    for (const name of ['deleteMeasurement', 'removeMeasurement', 'clearMeasurements', 'undo', 'redo', 'invertViewport', 'resetViewport', 'nextStage', 'previousStage', 'toggleHangingProtocol', 'setToolActive', 'aCommandNobodyKnows']) {
      if (commandsManager.runCommand(name, { uid, protocolId: 'mpr', toolName: 'Length' }) !== undefined) return name;
    }
    return '';
  });
  if (ran !== 'no commandsManager') expect(ran).toBe('');
  await page.waitForTimeout(500);
  expect(await state()).toBe(before);
  await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Redo' })).toBeDisabled();
  // Back on the image, the same keys work again.
  await panes.nth(0).click({ position: { x: 200, y: 12 } });
  await expect(page.getByRole('button', { name: 'Undo' })).toBeEnabled();
  await page.keyboard.press('Backspace');
  await expect.poll(async () => JSON.parse(await state()).findings.length).toBe(0);
});

test('6: layout can still be changed while an ECG is active', async ({ page }) => {
  await openEcg(page);
  await page.locator('[data-cy=Layout]').first().click();
  await page.locator('[data-cy=lw-grid-1x2]').click();
  await expect(page.locator('[data-cy=viewport-pane]')).toHaveCount(2);
});

// ---------- 7: the engine's own error handling ----------

test('7: no failure brings up the engine’s error toast, details or link', async ({ page }) => {
  const check = await neverShowsEngineErrors(page);
  await page.route(/\/frames/, r => r.abort('failed'));
  await open(page);
  await thumb(page, 'CT beside the ECG').click();
  await expect(message(page)).toBeVisible({ timeout: 20_000 });
  await page.evaluate(() => {
    setTimeout(() => {
      throw new TypeError('synthetic fault in a timer');
    });
    void Promise.reject(new Error('synthetic rejection'));
    const { uiNotificationService } = (window as any).services;
    uiNotificationService.show({ title: 'Something went wrong.', message: 'Cornerstone: x is undefined', type: 'error', id: 'error-x' });
  });
  await expect(page.locator('[data-cy=lw-notice]').first()).toContainText('A step did not finish');
  await page.waitForTimeout(1_000);
  await expect(page.locator('[data-cy=lw-notice]')).toHaveCount(1);
  await page.locator('[data-cy=lw-notice]').getByRole('button', { name: 'Dismiss' }).click();
  await expect(page.locator('[data-cy=lw-notice]')).toHaveCount(0);
  await check();
  // On the worklist as well.
  await page.route(/\/studies(\?|$)/, r => r.abort('failed'));
  await page.goto('/');
  await page.evaluate(() => void Promise.reject(new TypeError('synthetic')));
  await page.waitForTimeout(1_500);
  await check();
});

// ---------- 8, 9, 10, 12: ECG ----------

test('8: in a narrow window the ECG keeps a usable trace, or says there is no room', async ({ page }) => {
  await openEcg(page);
  for (const width of [1200, 800, 700, 600, 500, 450, 390, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.waitForTimeout(400);
    if (await page.locator('[data-cy=lw-ecg-too-small]').count()) {
      await expect(page.locator('[data-cy=lw-ecg-too-small]')).toContainText('too small');
      await expect(page.locator('[data-cy=lw-ecg-canvas]')).toHaveCount(0);
      continue;
    }
    const canvas = page.locator('[data-cy=lw-ecg-canvas]');
    const [w, gutter] = await canvas.evaluate(e => [(e as HTMLElement).clientWidth, Number((e as HTMLElement).dataset.gutterPx)]);
    expect(w - gutter, `${width} px`).toBeGreaterThanOrEqual(90);
    const [from, to] = (await page.locator('[data-cy=lw-ecg-range]').innerText()).match(/[-−]?\d+\.\d/g)!.map(Number);
    expect(from).toBeGreaterThanOrEqual(0);
    expect(to).toBeGreaterThan(from);
  }
  await expect(page.locator('[data-cy=lw-ecg-too-small]')).toBeVisible(); // 320 px has no room beside the series list
});

test('9: skew between leads is announced; without it nothing is said', async ({ page }) => {
  await openEcg(page);
  await expect(page.locator('[data-cy=lw-ecg-skew]')).toHaveCount(0);
  await alterFiles(page, f => f.replaceAll(el(BASELINE, '100 '), el(TIME_SKEW, '100 ')));
  await openEcg(page);
  await expect(page.locator('[data-cy=lw-ecg-skew]')).toContainText('not applied');
});

test('10: a lead moved off its 0 mV line is named, with the value of the line', async ({ page }) => {
  await openEcg(page);
  await expect(page.locator('[data-cy=lw-ecg-shifted]')).toHaveCount(0);
  await alterFiles(page, f => f.replaceAll(el(BASELINE, '100 '), el(BASELINE, '9000'))); // aVL sits at +9 mV
  await openEcg(page);
  await expect(page.locator('[data-cy=lw-ecg-shifted]')).toHaveText('Shifted off 0 mV to fit: aVL.');
  await expect(page.locator('[data-cy=lw-ecg-lead]').filter({ hasText: 'aVL' })).toContainText(/line at \+9\.\d mV/);
});

for (const [width, height] of [[1024, 768], [1366, 768]]) {
  test(`12: at ${width} x ${height} the leads out of view are counted and named`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await openEcg(page);
    const cue = page.locator('[data-cy=lw-ecg-hidden-below]');
    await expect(cue).toBeInViewport({ ratio: 1 });
    const count = Number((await cue.innerText()).match(/(\d+) leads?/)![1]);
    // Counted again from what is on screen.
    const cut = await page.locator('.lw-ecg-scroll').evaluate(s => {
      const bottom = s.getBoundingClientRect().bottom;
      return [...s.querySelectorAll('[data-cy=lw-ecg-lead]')].filter(l => l.getBoundingClientRect().top > bottom).length;
    });
    expect(count).toBeGreaterThanOrEqual(cut);
    expect(cut).toBeGreaterThan(0);
    await expect(cue).toContainText('V6');
    for (let i = 0; i < 12 && (await cue.count()); i++) {
      await cue.click({ timeout: 1_000 }).catch(() => {});
      await page.waitForTimeout(150);
    }
    await expect(cue).toHaveCount(0);
    await expect(page.locator('[data-cy=lw-ecg-hidden-above]')).toContainText('I');
  });
}

// ---------- 11: worklist ----------

for (const width of [1024, 1280, 1366, 1440, 1920]) {
  test(`11: at ${width} px the modality tags stay in their cell`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const row = page.locator('[data-cy=leniewer-worklist-row]').filter({ hasText: /LENIEWER-SYN-NI(?!2)/ }).first();
    await expect(row).toBeVisible({ timeout: 30_000 });
    const bad = await page.locator('.lw-wl-table tbody tr').evaluateAll(rows =>
      rows.flatMap(r => {
        const box = r.getBoundingClientRect();
        return [...r.querySelectorAll('[data-cy=lw-modalities], [data-cy=lw-modalities] *')].filter(t => {
          const cell = t.closest('td')!.getBoundingClientRect();
          const b = t.getBoundingClientRect();
          return b.width > 0 && (b.right > cell.right + 1 || b.left < cell.left - 1 || b.bottom > box.bottom + 1 || b.top < box.top - 1);
        }).map(t => t.textContent);
      })
    );
    expect(bad).toEqual([]);
    const tags = row.locator('[data-cy=lw-modalities]');
    await expect(tags).toContainText(/\+\d/);
    await tags.hover();
    await expect(page.getByRole('tooltip')).toContainText('ECG');
    await expect(page.getByRole('tooltip')).toContainText('US');
  });
}

// ---------- 13: study metadata ----------

const problem = (page: Page) => page.locator('[data-cy=lw-study-problem]');

/** Has the viewer ask for each series by itself, as sites with large studies set it up. */
const seriesBySeries = (page: Page) =>
  page.route(/\/app-config\.js/, async r => {
    const response = await r.fetch();
    await r.fulfill({ response, body: `${await response.text()}\nwindow.config.dataSources[0].configuration.enableStudyLazyLoad = true;` });
  });

for (const [what, lazy, pattern] of [
  ['the study metadata', false, /\/studies\/[\d.]+\/metadata/],
  ['the list of series', true, /\/series\?/],
  ['every series', true, /\/series\/[\d.]+\/metadata/],
] as const) {
  test(`13: when ${what} fails there is a message, and Retry opens the study`, async ({ page }) => {
    const check = await neverShowsEngineErrors(page);
    if (lazy) await seriesBySeries(page);
    let down = true;
    await page.route(pattern, r => (down ? r.fulfill({ status: 500, body: '' }) : r.continue()));
    await page.goto(`/reading?StudyInstanceUIDs=${study}`);
    await expect(problem(page)).toContainText('could not be loaded', { timeout: 15_000 });
    await expect(page.locator('body')).not.toContainText('Opening study');
    await page.locator('[data-cy=lw-study-retry]').click();
    await expect(problem(page)).toHaveCount(0);
    await expect(problem(page)).toContainText('could not be loaded', { timeout: 15_000 });
    down = false;
    await page.locator('[data-cy=lw-study-retry]').click();
    await expect(page.locator('[data-cy=lw-series-thumb]').first()).toBeVisible({ timeout: 20_000 });
    await expect(page.locator('[data-cy=leniewer-patient-banner]')).toBeVisible();
    await expect(problem(page)).toHaveCount(0);
    await check();
  });
}

test('13: one series that did not come is announced, and Retry adds it alone', async ({ page }) => {
  await seriesBySeries(page);
  const all: any[] = await (await page.request.get(`/pacs/dicom-web/studies/${study}/metadata`)).json();
  const uid = all.find(i => i['0008103E']?.Value?.[0] === 'PDF three pages')['0020000E'].Value[0];
  let down = true;
  await page.route(u => u.href.includes(`/series/${uid}/metadata`), r => (down ? r.fulfill({ status: 500, body: '' }) : r.continue()));
  await open(page);
  const strip = page.locator('[data-cy=lw-study-missing]');
  await expect(strip).toContainText('1 series of this study could not be loaded and is not shown.', { timeout: 15_000 });
  const before = await page.locator('[data-cy=lw-series-thumb]').count();
  down = false;
  await page.locator('[data-cy=lw-study-missing-retry]').click();
  await expect(strip).toHaveCount(0, { timeout: 15_000 });
  await expect(page.locator('[data-cy=lw-series-thumb]')).toHaveCount(before + 1);
  await expect(thumb(page, 'PDF three pages')).toHaveCount(1);
});

test('13: an archive that never answers is announced after 30 s', async ({ page }) => {
  test.setTimeout(60_000);
  await page.route(/\/studies\/[\d.]+\/metadata/, () => {});
  await page.goto(`/reading?StudyInstanceUIDs=${study}`);
  await expect(problem(page)).toContainText('has not answered yet', { timeout: 40_000 });
});

test('13: when the archive cannot be reached at all, the page is Leniewer’s and Retry goes back', async ({ page }) => {
  const check = await neverShowsEngineErrors(page);
  let down = true;
  await page.route(/\/pacs\//, r => (down ? r.abort('internetdisconnected') : r.continue()));
  await page.goto(`/reading?StudyInstanceUIDs=${study}`);
  await expect(problem(page)).toBeVisible({ timeout: 20_000 });
  down = false;
  await page.waitForTimeout(500);
  await page.locator('[data-cy=lw-study-retry]').click();
  await expect(page.locator('[data-cy=lw-series-thumb]').first()).toBeVisible({ timeout: 20_000 });
  await check();
});

test('13: a prior that did not come is announced beside the current study, and Retry adds it', async ({ page }) => {
  test.skip(!ct || !prior, 'Set LENIEWER_CURRENT_STUDY and LENIEWER_PRIOR_STUDY');
  let down = true;
  await page.route(u => u.href.includes(`${prior!}/metadata`), r => (down ? r.fulfill({ status: 500, body: '' }) : r.continue()));
  await page.goto(`/reading?StudyInstanceUIDs=${ct},${prior}`);
  const strip = page.locator('[data-cy=lw-study-missing]');
  await expect(strip).toHaveText(/The prior study could not be loaded and is not shown\./, { timeout: 20_000 });
  const before = await page.locator('[data-cy=lw-series-thumb]').count();
  down = false;
  await page.locator('[data-cy=lw-study-missing-retry]').click();
  await expect(strip).toHaveCount(0, { timeout: 15_000 });
  await expect.poll(() => page.locator('[data-cy=lw-series-thumb]').count()).toBeGreaterThan(before);
});

test('13: when the current study did not come, the reader is told, and the prior does not take its pane', async ({ page }) => {
  test.skip(!ct || !prior, 'Set LENIEWER_CURRENT_STUDY and LENIEWER_PRIOR_STUDY');
  await page.route(u => u.href.includes(`${ct!}/metadata`), r => r.fulfill({ status: 500, body: '' }));
  await page.goto(`/reading?StudyInstanceUIDs=${ct},${prior}`);
  await expect(page.locator('[data-cy=lw-study-missing]')).toContainText('The current study could not be loaded and is not shown.', { timeout: 20_000 });
  await expect(page.locator('[data-cy=lw-series-thumb]').first()).toBeVisible();
  await expect(page.locator('[data-cy=lw-empty-slot]').first()).toHaveText('Current study not loaded');
  await expect(page.locator('[data-cy=lw-viewport-study-tag]')).toHaveCount(0);
});
