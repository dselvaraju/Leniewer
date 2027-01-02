import { readFileSync } from 'node:fs';
import { chromium, expect, Page, Route, test } from '@playwright/test';
import { finishReport, openCard, pick, toolState } from './dock';

/**
 * Images that fail or never answer, other patients, missing graphics and
 * refused sign-ins (fixes after the gate 4 retest of
 * docs/features/ecg-pdf-video-open.md).
 */
const ct = process.env.LENIEWER_CURRENT_STUDY;
const prior = process.env.LENIEWER_PRIOR_STUDY;
const cr = process.env.LENIEWER_CR_STUDY;
const mg = process.env.LENIEWER_MG_STUDY;
const nonImage = process.env.LENIEWER_NONIMAGE_STUDY;

test.skip(!ct || !prior || !cr || !mg, 'Set the fixture study UIDs');
test.use({ viewport: { width: 1440, height: 1000 } });

const message = (page: Page) => page.locator('[data-cy=lw-item-message]');
const loading = (page: Page) => page.locator('[data-cy=lw-item-loading]');
const pane = (page: Page) => page.locator('[data-cy=viewport-pane]').first();
const run = (page: Page, command: string, options = {}) =>
  page.evaluate(([c, o]) => void (window as any).commandsManager.run(c, o), [command, options] as const);

async function open(page: Page, uids: string) {
  await page.goto(`/reading?StudyInstanceUIDs=${uids}`);
  await expect(page.locator('[data-cy=lw-series-thumb]').first()).toBeVisible({ timeout: 30_000 });
}

async function slices(page: Page) {
  const all: any[] = await (await page.request.get(`/pacs/dicom-web/studies/${ct}/metadata`)).json();
  return all
    .filter(i => i['00080060'].Value[0] === 'CT')
    .sort((a, b) => a['00200013'].Value[0] - b['00200013'].Value[0])
    .map(i => i['00080018'].Value[0] as string);
}

const sopOf = (url: string) => url.split('/instances/')[1].split('/')[0];

/** Requests for these images get no answer until release() is called. */
async function hang(page: Page, sops: string[]) {
  const lost = new Set(sops);
  const held: Route[] = [];
  let released = false;
  await page.route(/\/frames/, r => (!released && lost.has(sopOf(r.request().url())) ? void held.push(r) : r.continue()));
  return {
    /** New requests are answered; the old ones still are not. */
    answerNew: () => void (released = true),
    release: async () => {
      released = true;
      await Promise.all(held.splice(0).map(r => r.continue().catch(() => {})));
    },
    /** Answers for one image only. */
    releaseOne: async (sop: string) => {
      lost.delete(sop);
      const mine = held.filter(r => sopOf(r.request().url()) === sop);
      await Promise.all(mine.map(r => r.continue().catch(() => {})));
    },
  };
}

const imageOnScreen = (page: Page) =>
  page.evaluate(() => {
    const { viewportGridService, cornerstoneViewportService } = (window as any).services ?? {};
    if (!viewportGridService) return undefined;
    const v = cornerstoneViewportService.getCornerstoneViewport(viewportGridService.getActiveViewportId());
    return v?.getCornerstoneImage?.()?.imageId as string | undefined;
  });

/** Scrolls the first pane to image 2 once image 1 is up. */
async function toImage2(page: Page) {
  await expect.poll(() => imageOnScreen(page), { timeout: 15_000 }).toBeTruthy();
  await pane(page).hover();
  await page.mouse.wheel(0, 100);
}

test('A: a slice that comes late takes its place and the warning goes', async ({ page }) => {
  test.setTimeout(120_000);
  const requests = await hang(page, (await slices(page)).slice(98, 102));
  await open(page, ct!);
  await pick(page, 'leniewer.mpr');
  await expect(message(page).first()).toContainText('4 of 200 images are missing', { timeout: 60_000 });
  await expect(message(page).first()).toContainText('drawn as empty');
  // Left edge of the axial view: air on every slice, and black where the slice is empty.
  const edge = () =>
    page.evaluate(() => {
      const c = (window as any).services.cornerstoneViewportService.getCornerstoneViewport('mpr-axial').getCanvas();
      const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
      let sum = 0;
      for (let i = 0; i < d.length; i += 4) sum += d[i];
      return sum / (d.length / 4);
    });
  await expect.poll(edge, { timeout: 5_000 }).toBeLessThan(5);
  await requests.release();
  await expect(message(page)).toHaveCount(0, { timeout: 20_000 });
  await expect.poll(edge, { timeout: 10_000 }).toBeGreaterThan(10);
});

test('B, E: an unanswered slice shows that it loads, then that it failed, and is never exported as its neighbour', async ({ page }) => {
  test.setTimeout(120_000);
  const requests = await hang(page, [(await slices(page))[1]]);
  await open(page, ct!);
  await toImage2(page);
  await expect(loading(page)).toContainText('image 2 of 200', { timeout: 3_000 });

  await run(page, 'leniewerOpenExport');
  const button = page.getByRole('button', { name: 'Export image' });
  await expect(button).toBeDisabled();
  await expect(page.locator('[data-cy=lw-export-refused]')).toContainText('Image 2 of 200 is still loading');
  await page.keyboard.press('Escape');

  await expect(message(page)).toContainText('image 2 of 200', { timeout: 40_000 });
  await expect(message(page)).toContainText('did not arrive');
  // The engine's own capture window would save what is on the canvas; it opens Leniewer's instead.
  await run(page, 'showDownloadViewportModal');
  await expect(button).toBeDisabled();
  await expect(page.locator('[data-cy=lw-export-refused]')).toContainText('Image 2 of 200 could not be loaded');
  await page.keyboard.press('Escape');

  requests.answerNew();
  await page.locator('[data-cy=lw-item-retry]').click();
  await expect(message(page)).toHaveCount(0, { timeout: 10_000 });
  await expect(loading(page)).toHaveCount(0);
});

test('B: the export itself refuses an image that is no longer the one on screen', async ({ page }) => {
  // Far from the first image, so that it is not on screen or asked for yet.
  await hang(page, [(await slices(page))[150]]);
  await open(page, ct!);
  await expect.poll(() => imageOnScreen(page), { timeout: 15_000 }).toBeTruthy();
  await run(page, 'leniewerOpenExport');
  await expect(page.locator('[data-cy=lw-export-image]')).toBeEnabled({ timeout: 15_000 });
  let saved = false;
  page.on('download', () => (saved = true));
  // The picture changes and the button is pressed before the window can turn it off.
  const wasEnabled = await page.evaluate(() => {
    const { viewportGridService, cornerstoneViewportService } = (window as any).services;
    const v = cornerstoneViewportService.getCornerstoneViewport(viewportGridService.getActiveViewportId());
    void v.setImageIdIndex(150);
    const button = document.querySelector('[data-cy=lw-export-image]') as HTMLButtonElement;
    const enabled = !button.disabled;
    button.click();
    return enabled;
  });
  expect(wasEnabled).toBe(true);
  await expect(page.locator('[data-cy=lw-notice]')).toContainText('Image 151 of 200 is still loading');
  expect(saved).toBe(false);
});

test('C: a late slice counts as missing for the export until it is drawn', async ({ page }) => {
  test.setTimeout(120_000);
  const late = (await slices(page)).slice(98, 102);
  const requests = await hang(page, late);
  await open(page, ct!);
  await pick(page, 'leniewer.mpr');
  await expect(message(page).first()).toContainText('4 of 200 images are missing', { timeout: 60_000 });
  await run(page, 'leniewerOpenExport');
  const incomplete = page.locator('[data-cy=lw-export-incomplete]');
  await expect(incomplete).toContainText('4 of 200 images are missing');
  // Hold back the drawing: the slices are there, the picture is still the old one.
  const drawing = (on: boolean) =>
    page.evaluate(draw => {
      const { cornerstoneViewportService: service } = (window as any).services;
      const engine = service.getCornerstoneViewport('mpr-axial').getRenderingEngine();
      if (draw) {
        delete engine._setViewportsToBeRenderedNextFrame;
        engine.render();
      } else engine._setViewportsToBeRenderedNextFrame = () => {};
    }, on);
  await drawing(false);
  // In two parts, as they may come before the next drawing.
  await requests.releaseOne(late[0]);
  await expect(message(page).first()).toContainText('3 of 200 images are missing', { timeout: 20_000 });
  await requests.release();
  await expect(message(page)).toHaveCount(0, { timeout: 20_000 }); // they have all come
  await expect(incomplete).toContainText('4 of 200 images');
  await drawing(true);
  await expect(incomplete).toHaveCount(0, { timeout: 10_000 });
});

/** How the study came in, as About tells it. */
async function loadTimes(page: Page) {
  await page.keyboard.press('Control+k');
  await page.locator('[data-cy=lw-command-input]').fill('About Leniewer');
  await page.keyboard.press('Enter');
  const text = await page.locator('[data-cy=settings-load-times]').innerText();
  // A window listens for Esc a moment after it is drawn. Find asked for while it closes went with it in 1 of 10 runs.
  await page.waitForTimeout(200);
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-cy=settings-load-times]')).toHaveCount(0);
  await page.waitForTimeout(200);
  return text;
}

test('E: a first image that never answers is not a black pane', async ({ page }) => {
  test.setTimeout(90_000);
  let answers = false;
  await page.route(/\/frames/, r => (answers ? r.continue() : undefined));
  await open(page, cr!);
  await expect(loading(page).first()).toBeVisible({ timeout: 5_000 });
  // Q: nothing has been drawn, so there is no time to first image.
  expect(await loadTimes(page)).not.toContain('First image');
  await expect(message(page).first()).toBeVisible({ timeout: 40_000 });
  expect(await loadTimes(page)).not.toContain('First image');
  answers = true;
  await page.locator('[data-cy=lw-item-retry]').first().click();
  await expect.poll(() => loadTimes(page), { timeout: 15_000 }).toContain('First image');
});

test('B: a series export that misses a file stops and names the image', async ({ page }) => {
  const lost = (await slices(page))[2];
  await open(page, ct!);
  await expect.poll(() => imageOnScreen(page), { timeout: 15_000 }).toBeTruthy();
  await page.route(new RegExp(`/instances/${lost}$`), r => r.fulfill({ status: 500, body: '' }));
  await run(page, 'leniewerOpenExport');
  let saved = false;
  page.on('download', () => (saved = true));
  await page.locator('[data-cy=lw-export-dicom]').click();
  await expect(page.locator('[data-cy=lw-notice]')).toContainText('Image 3 of series', { timeout: 30_000 });
  await expect(page.locator('[data-cy=lw-notice]')).toContainText('Nothing was exported');
  expect(saved).toBe(false);
});

test('B: a printed report says which key image is missing', async ({ page }) => {
  test.setTimeout(60_000);
  await page.addInitScript(() => (window.print = () => {}));
  await hang(page, [(await slices(page))[1]]);
  await open(page, ct!);
  await toImage2(page);
  await expect(loading(page)).toBeVisible();
  await page.keyboard.press('k');
  await openCard(page, 'report');
  await finishReport(page, 'print');
  await expect(page.frameLocator('#leniewer-report-print').locator('figure')).toContainText('could not be loaded', { timeout: 20_000 });
});

test('C: the export window says that slices are missing', async ({ page }) => {
  const lost = new Set((await slices(page)).slice(80, 120));
  await page.route(/\/frames/, r => (lost.has(sopOf(r.request().url())) ? r.fulfill({ status: 500, body: '' }) : r.continue()));
  await open(page, ct!);
  await pick(page, 'leniewer.mpr');
  await expect(message(page).first()).toContainText('40 of 200', { timeout: 40_000 });
  await expect(message(page).first()).not.toContainText('still loading', { timeout: 40_000 });
  await run(page, 'leniewerOpenExport');
  await expect(page.locator('[data-cy=lw-export-incomplete]')).toContainText('40 of 200 images are missing');
  await expect(page.locator('[data-cy=lw-export-incomplete]')).toContainText('written on the exported picture');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export image' }).click();
  const png = readFileSync((await (await download).path())!);
  // The band of words is in the warning colour, which no grey image has.
  const amber = await page.evaluate(async b64 => {
    const image = new Image();
    image.src = `data:image/png;base64,${b64}`;
    await image.decode();
    const c = document.createElement('canvas');
    [c.width, c.height] = [image.width, image.height];
    const ctx = c.getContext('2d')!;
    ctx.drawImage(image, 0, 0);
    const d = ctx.getImageData(0, 0, c.width, c.height).data;
    let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i] > 200 && d[i] - d[i + 2] > 100) n++;
    return n;
  }, png.toString('base64'));
  expect(amber).toBeGreaterThan(200);
});

test('D: another patient is called that, and is not hung as the prior', async ({ page }) => {
  await open(page, `${ct},${cr}`);
  await expect(page.locator('[data-cy=lw-tray-different]')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('[data-cy=lw-tray-prior]')).toHaveCount(0);
  await page.waitForTimeout(2_000);
  await expect(page.locator('[data-cy=lw-viewport-study-tag]', { hasText: /^Prior\b/ })).toHaveCount(0);
  await page.locator('[data-cy=lw-tray-different] [data-cy=lw-series-thumb]').first().click();
  await expect(pane(page).locator('[data-cy=lw-viewport-study-tag]')).toHaveText('Different patient');
});

test('D: the same patient’s older study is still the prior', async ({ page }) => {
  await open(page, `${ct},${prior}`);
  await expect(page.locator('[data-cy=lw-tray-prior]')).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('[data-cy=lw-viewport-study-tag]', { hasText: /^Prior\b/ }).first()).toBeVisible({ timeout: 20_000 });
  await expect(page.locator('[data-cy=lw-tray-different]')).toHaveCount(0);
});

test('F: without graphics acceleration the pane says so and what to do', async ({ baseURL }) => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: ['--disable-gpu', '--disable-3d-apis'],
  });
  try {
    const page = await browser.newPage({ baseURL, viewport: { width: 1440, height: 1000 } });
    await open(page, ct!);
    await expect(message(page).first()).toContainText('graphics acceleration is off', { timeout: 15_000 });
    await expect(message(page).first()).toContainText('Turn on graphics (hardware) acceleration');
    expect((await toolState(page, 'leniewer.mpr')).off).toBeTruthy();
    await page.waitForTimeout(5_000);
    await expect(message(page).first()).toBeVisible();
    await expect(page.locator('body')).not.toContainText(/OHIF/i);
    await expect(page.locator('[data-cy=lw-notice]')).toHaveCount(0);
  } finally {
    await browser.close();
  }
});

for (const [name, uid] of [['X-ray', cr], ['mammogram', mg]] as const) {
  test(`G: volume tools are off, with the reason, on a ${name}`, async ({ page }) => {
    await open(page, uid!);
    for (const id of ['leniewer.mpr', 'leniewer.3d', 'leniewer.fusion', 'leniewer.mip']) {
      expect((await toolState(page, id)).off, id).toBeTruthy();
    }
    // Tooltips open on the wrapper of a disabled button only by its text, so read what the button is told.
    const told = await page.evaluate(() => (window as any).services.toolbarService.getButtonProps('leniewer.mpr').disabledText);
    expect(told).toContain('can’t be turned into a volume');

    await page.keyboard.press('Control+k');
    await page.locator('[data-cy=lw-command-input]').fill('MPR axial');
    const item = page.locator('[data-cy=lw-command]').first();
    await expect(item).toHaveAttribute('aria-disabled', 'true');
    await expect(item).toContainText('Needs a CT, MR');
    await page.keyboard.press('Enter');
    await page.keyboard.press('Escape');

    // The way a shortcut takes.
    await run(page, 'toggleHangingProtocol', { protocolId: 'mpr' });
    await expect(page.locator('[data-cy=lw-notice]')).toContainText('can’t be turned into a volume');
    await expect(pane(page)).toBeVisible();
    expect(await page.evaluate(() => (window as any).services.hangingProtocolService.getState().protocolId)).not.toBe('mpr');
  });
}

test('G: a volume view that matched nothing can be left again', async ({ page }) => {
  await open(page, cr!);
  await expect.poll(() => imageOnScreen(page), { timeout: 15_000 }).toBeTruthy();
  const force = () => page.evaluate(() => (window as any).services.hangingProtocolService.setProtocol('mpr'));
  await force();
  await page.waitForTimeout(1_500);
  await page.locator('[data-cy=lw-series-thumb]').first().click();
  await page.waitForTimeout(1_000);
  await expect(page.locator('[data-cy=leniewer-layout]')).toBeVisible();

  await page.reload();
  await expect.poll(() => imageOnScreen(page), { timeout: 30_000 }).toBeTruthy();
  await force();
  await page.waitForTimeout(1_500);
  await pick(page, 'leniewer.mpr');
  await expect.poll(() => imageOnScreen(page), { timeout: 15_000 }).toBeTruthy();
  await expect(page.locator('[data-cy=lw-notice]')).toHaveCount(0);
});

test('G: MPR still works on a CT, and comes back', async ({ page }) => {
  await open(page, ct!);
  await expect.poll(() => imageOnScreen(page), { timeout: 15_000 }).toBeTruthy();
  await pick(page, 'leniewer.mpr');
  await expect(page.locator('[data-viewportid="mpr-axial"]')).toBeVisible({ timeout: 15_000 });
  await pick(page, 'leniewer.mpr');
  await expect(page.locator('[data-viewportid="mpr-axial"]')).toHaveCount(0);
});

test('I: a file request is not taken to another host', async ({ page }) => {
  test.skip(!nonImage, 'Set LENIEWER_NONIMAGE_STUDY');
  const elsewhere: string[] = [];
  page.on('request', r => r.url().includes('elsewhere.invalid') && elsewhere.push(r.url()));
  await page.route(/\/instances\/[\d.]+$/, r => r.fulfill({ status: 302, headers: { location: 'https://elsewhere.invalid/file' } }));
  await open(page, nonImage!);
  await page.locator('[data-cy=lw-series-thumb]').filter({ has: page.locator('.lw-thumb-name', { hasText: /ECG calibrated$/ }) }).first().click();
  await expect(message(page).first()).toContainText('another address', { timeout: 15_000 });
  expect(elsewhere).toEqual([]);
});

test('J: a file that arrived but does not open is not blamed on the archive', async ({ page }) => {
  test.skip(!nonImage, 'Set LENIEWER_NONIMAGE_STUDY');
  test.setTimeout(90_000);
  await page.route(/pdf[^/]*worker|\/pdfjs\//, () => undefined);
  // The reader is built into a chunk of its own, asked for by a worker.
  await page.addInitScript(() => {
    window.Worker = class extends EventTarget {
      postMessage() {}
      terminate() {}
    } as any;
  });
  await page.goto(`/reading?StudyInstanceUIDs=${nonImage}`);
  await page.locator('[data-cy=lw-series-thumb]').filter({ has: page.locator('.lw-thumb-name', { hasText: /PDF/ }) }).first().click({ timeout: 30_000 });
  await expect(message(page).first()).toContainText('The file arrived, but opening it took longer than 30 seconds', { timeout: 45_000 });
  await expect(page.locator('[data-cy=lw-item-retry]')).toBeVisible();
});

test('L: this engine has every part Leniewer hooks into', async ({ page }) => {
  const said: string[] = [];
  page.on('console', m => m.type() === 'error' && said.push(m.text()));
  await open(page, ct!);
  await pick(page, 'leniewer.mpr');
  await page.waitForTimeout(2_000);
  expect(said.filter(t => t.includes('this engine version lacks'))).toEqual([]);
});

test('M: a message says Current once a second study is there', async ({ page }) => {
  test.skip(!nonImage, 'Set LENIEWER_NONIMAGE_STUDY');
  let there = false;
  await page.route(new RegExp(`/studies/${ct}/`), r => (there ? r.continue() : r.fulfill({ status: 500, body: '' })));
  await page.goto(`/reading?StudyInstanceUIDs=${nonImage},${ct}`);
  await page.locator('[data-cy=lw-series-thumb]').filter({ has: page.locator('.lw-thumb-name', { hasText: /ECG calibrated$/ }) }).first().click({ timeout: 30_000 });
  const tag = pane(page).locator('[data-cy=lw-item-identity] [data-cy=lw-viewport-study-tag]');
  await expect(pane(page).locator('[data-cy=lw-item-identity]')).toBeVisible();
  await expect(tag).toHaveCount(0);
  there = true;
  await page.locator('[data-cy=lw-study-missing-retry]').click();
  await expect(tag).toHaveText('Current', { timeout: 20_000 });
});

test('O: a refused sign-in is said for an image', async ({ page }) => {
  await page.route(/\/frames/, r => r.fulfill({ status: 403, body: '' }));
  await open(page, cr!);
  await expect(message(page).first()).toContainText('did not accept your sign-in', { timeout: 15_000 });
});

test('O: a refused sign-in is said for a study', async ({ page }) => {
  await page.route(/\/studies\/[\d.]+\/.*metadata/, r => r.fulfill({ status: 401, body: '' }));
  await page.route(/\/studies\/[\d.]+\/series\?/, r => r.fulfill({ status: 401, body: '' }));
  await page.goto(`/reading?StudyInstanceUIDs=${ct}`);
  await expect(page.locator('[data-cy=lw-study-problem]')).toContainText('Your sign-in was refused', { timeout: 20_000 });
});

test('O: a refused sign-in is said when the archive refuses everything', async ({ page }) => {
  await page.route(/\/dicom-web\//, r => r.fulfill({ status: 401, body: '' }));
  await page.goto(`/reading?StudyInstanceUIDs=${ct}`);
  await expect(page.locator('[data-cy=lw-study-problem]')).toContainText('Your sign-in was refused', { timeout: 20_000 });
});

test('P: of several studies, the one that is missing is named', async ({ page }) => {
  await page.route(new RegExp(`/studies/${prior}/`), r => r.fulfill({ status: 500, body: '' }));
  await page.goto(`/reading?StudyInstanceUIDs=${ct},${prior},${cr}`);
  const line = page.locator('[data-cy=lw-study-missing]');
  await expect(line).toContainText('CT Chest (prior)', { timeout: 30_000 });
  await expect(line).toContainText(/prior study of .*2026/);
});
