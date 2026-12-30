import { expect, Locator, Page, test } from '@playwright/test';

/**
 * ECG, PDF and video open, or the viewport says why not
 * (docs/features/ecg-pdf-video-open.md; the numbers are its "Must do" list).
 * Fixtures: tests/fixtures/generate_nonimage.py.
 */
const study = process.env.LENIEWER_NONIMAGE_STUDY;
const other = process.env.LENIEWER_NONIMAGE_OTHER_STUDY;

test.skip(!study || !other, 'Set LENIEWER_NONIMAGE_STUDY and LENIEWER_NONIMAGE_OTHER_STUDY');
test.use({ viewport: { width: 1920, height: 1500 } });

const LEADS = ['I', 'II', 'III', 'aVR', 'aVL', 'aVF', 'V1', 'V2', 'V3', 'V4', 'V5', 'V6'];
const PEAK_MV = [0.5, 1.0, 0.6, -0.8, 0.3, 0.7, -0.4, 0.9, 1.2, 1.5, 1.1, 0.8];

let errors: string[];
let hosts: Set<string>;

test.beforeEach(async ({ page }) => {
  errors = [];
  hosts = new Set();
  page.on('pageerror', e => errors.push(e.message));
  page.on('request', r => /^https?:/.test(r.url()) && hosts.add(new URL(r.url()).host));
});

async function open(page: Page, uids = study) {
  await page.goto(`/reading?StudyInstanceUIDs=${uids}`);
  await expect(page.locator('[data-cy=lw-series-thumb]').first()).toBeVisible({ timeout: 30_000 });
}

const thumb = (page: Page, name: string) =>
  page.locator('[data-cy=lw-series-thumb]').filter({ has: page.locator('.lw-thumb-name', { hasText: new RegExp(`${name}$`) }) });

const pane = (page: Page) => page.locator('[data-cy=viewport-pane]').first();

async function show(page: Page, name: string) {
  await thumb(page, name).click();
  await expect(pane(page).locator('[data-cy=lw-item-identity]')).toContainText(name);
  await expect(pane(page).locator('[data-cy=lw-item-loading]')).toHaveCount(0, { timeout: 20_000 });
}

/** Reads heights off the drawn pixels: at `second`, how far the trace of each lead reaches from its middle line, in mV. */
async function drawnPeaks(page: Page, second: number) {
  const middles = await page.locator('[data-cy=lw-ecg-lead]').evaluateAll(els =>
    els.map(e => ({ y: Number((e as HTMLElement).dataset.middleY), value: Number((e as HTMLElement).dataset.middleValue) }))
  );
  return page.locator('[data-cy=lw-ecg-canvas]').evaluate(
    (el, { middles, second }) => {
      const canvas = el as HTMLCanvasElement;
      const box = Number(canvas.dataset.boxPx);
      const x = Math.round(Number(canvas.dataset.gutterPx) + (second / 0.04) * box);
      const { data, width, height } = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height);
      // Wide enough for the foot of the spike, half a box to each side.
      const near = Array.from({ length: 2 * Math.ceil(box / 2) + 3 }, (_, i) => x - Math.ceil(box / 2) - 1 + i);
      const bright = (y: number) => near.some(c => data[(Math.round(y) * width + c) * 4] > 110);
      return middles.map(({ y, value }) => {
        let up = 0;
        let down = 0;
        // Follow the unbroken trace away from the middle line, both ways.
        while (y - up - 1 > 0 && bright(y - up - 1)) up++;
        while (y + down + 1 < height && bright(y + down + 1)) down++;
        return value + ((up > down ? up : -down) / box) * 0.1;
      });
    },
    { middles, second }
  );
}

test('1: data comes from the configured archive address only, with the sign-in', async ({ page }) => {
  // The archive writes another host into the metadata; make sure of it, whatever the test archive does.
  await page.route('**/metadata', async route => {
    const response = await route.fetch();
    const body = (await response.text()).replace(/"BulkDataURI"\s*:\s*"https?:\/\/[^/"]+/g, '"BulkDataURI":"http://archive.internal:8042');
    await route.fulfill({ response, body });
  });
  await open(page);
  await page.evaluate(() => {
    (window as any).services.userAuthenticationService.setServiceImplementation({
      getAuthorizationHeader: () => ({ Authorization: 'Bearer test-token' }),
    });
  });
  for (const [name, view] of [['ECG calibrated', 'lw-ecg'], ['PDF three pages', 'lw-pdf'], ['Clip H.264', 'lw-video']]) {
    const request = page.waitForRequest(r => /\/instances\/[\d.]+$/.test(r.url()));
    await show(page, name);
    await expect(page.locator(`[data-cy=${view}]`)).toBeVisible();
    expect((await request).headers().authorization).toBe('Bearer test-token');
  }
  expect([...hosts]).toEqual([new URL(page.url()).host]);
});

test('2: every lead is drawn with its own name over the whole recording; the group shown is named', async ({ page }) => {
  await open(page);
  await show(page, 'ECG calibrated');
  await expect(page.locator('[data-cy=lw-ecg-lead]')).toHaveText(LEADS);
  await expect(page.locator('[data-cy=lw-ecg-range]')).toHaveText('0.0–10.0 s of 10.0 s');
  // Present near the start and in the last second.
  for (const second of [1, 9]) {
    for (const mv of await drawnPeaks(page, second)) expect(Math.abs(mv)).toBeGreaterThan(0.2);
  }
  await expect(page.locator('[data-cy=lw-ecg-group]')).toHaveCount(0);

  await show(page, 'ECG two groups');
  const group = page.locator('[data-cy=lw-ecg-group]');
  await expect(group.locator('option:checked')).toHaveText('Recording 1 of 2: RHYTHM');
  await group.selectOption({ label: 'Recording 2 of 2: MEDIAN BEAT' });
  await expect(page.locator('[data-cy=lw-ecg-range]')).toHaveText('0.0–2.0 s of 2.0 s');
  // The second group is half as high.
  (await drawnPeaks(page, 1)).forEach((mv, i) => expect(Math.abs(mv - PEAK_MV[i] / 2)).toBeLessThan(0.05));
});

test('3: amplitude and time follow sensitivity, correction and baseline', async ({ page }) => {
  await open(page);
  await show(page, 'ECG calibrated');
  const peaks = await drawnPeaks(page, 1);
  peaks.forEach((mv, i) => expect(Math.abs(mv - PEAK_MV[i]), `${LEADS[i]} drawn as ${mv} mV`).toBeLessThan(0.05));
  // The marker is at 1 s and nowhere near 1.5 s: the time scale is right, too.
  (await drawnPeaks(page, 1.5)).forEach(mv => expect(Math.abs(mv)).toBeLessThan(0.05));
});

test('4: the grid is true to the data and claims no physical size', async ({ page }) => {
  await open(page);
  await show(page, 'ECG calibrated');
  await expect(page.locator('[data-cy=lw-ecg-scale]')).toContainText('Small box 0.04 s, 0.1 mV. Large box 0.2 s, 0.5 mV.');
  await expect(page.locator('body')).not.toContainText(/mm\/s|mm\/mV/);
  // Distance between large grid lines, measured on the canvas in both directions, is five small boxes.
  const { across, down, box } = await page.locator('[data-cy=lw-ecg-canvas]').evaluate(el => {
    const canvas = el as HTMLCanvasElement;
    const ctx = canvas.getContext('2d')!;
    const x0 = Math.round(Number(canvas.dataset.gutterPx));
    const step = (values: number[]) => {
      // Strongest repeat of the brightness pattern.
      let best = { lag: 0, score: -Infinity };
      const mean = values.reduce((a, b) => a + b, 0) / values.length;
      for (let lag = 12; lag < 70; lag++) {
        let score = 0;
        for (let i = 0; i + lag < values.length; i++) score += (values[i] - mean) * (values[i + lag] - mean);
        score /= values.length - lag;
        if (score > best.score * 1.02) best = { lag, score };
      }
      return best.lag;
    };
    const box = Number(canvas.dataset.boxPx);
    const row = ctx.getImageData(x0 + 2, Math.round(box * 2.5), 700, 1).data;
    const column = ctx.getImageData(Math.round(x0 + box * 2.5), 2, 1, 700).data;
    const red = (d: Uint8ClampedArray) => Array.from({ length: d.length / 4 }, (_, i) => Math.min(d[i * 4], 80));
    return { across: step(red(row)), down: step(red(column)), box };
  });
  for (const found of [across, down]) {
    const boxes = found / (box * 5);
    expect(Math.abs(boxes - Math.round(boxes)) * box * 5, `${found} px for boxes of ${box} px`).toBeLessThan(1.5);
    expect(Math.round(boxes)).toBeGreaterThan(0);
  }
});

test('5: without a voltage calibration there is no amplitude grid, and pressure is not drawn', async ({ page }) => {
  await open(page);
  await show(page, 'ECG no sensitivity');
  await expect(page.locator('[data-cy=lw-ecg-uncalibrated]')).toHaveText('Amplitude not calibrated');
  await expect(page.locator('[data-cy=lw-ecg-scale]')).not.toContainText('mV');
  // A column between two vertical grid lines holds nothing but the 12 traces.
  const runs = await page.locator('[data-cy=lw-ecg-canvas]').evaluate(el => {
    const canvas = el as HTMLCanvasElement;
    const x = Math.round(Number(canvas.dataset.gutterPx) + Number(canvas.dataset.boxPx) * 2.5);
    const d = canvas.getContext('2d')!.getImageData(x, 0, 1, canvas.height).data;
    let n = 0;
    for (let i = 4; i < d.length; i += 4) if (d[i] > 20 && d[i - 4] <= 20) n++;
    return n;
  });
  expect(runs).toBe(12);
  for (const name of ['Pressure', 'ECG with pressure units']) {
    await show(page, name);
    await expect(page.locator('[data-cy=lw-item-message]')).toContainText('pressure recording');
    await expect(page.locator('[data-cy=lw-ecg-canvas]')).toHaveCount(0);
  }
});

test('6: every page of a PDF can be read, scrolled and zoomed', async ({ page }) => {
  await open(page);
  await show(page, 'PDF three pages');
  const pages = page.locator('[data-cy=lw-pdf-page]');
  await expect(pages).toHaveCount(3);
  /** Width of the black bar as a share of the page: 100, 200 and 300 of 612 points. */
  const bar = (p: Locator) =>
    p.locator('canvas').evaluate(el => {
      const c = el as HTMLCanvasElement;
      const d = c.getContext('2d')!.getImageData(0, Math.round((c.height * (792 - 620)) / 792), c.width, 1).data;
      let n = 0;
      for (let i = 0; i < d.length; i += 4) if (d[i] < 50) n++;
      return (n / c.width) * 612;
    });
  for (const n of [1, 2, 3]) {
    const p = pages.nth(n - 1);
    await p.scrollIntoViewIfNeeded();
    await expect(p).toHaveAttribute('data-state', 'drawn', { timeout: 15_000 });
    expect(Math.abs((await bar(p)) - 100 * n)).toBeLessThan(3);
  }
  await page.locator('.lw-pdf-scroll').evaluate(el => el.scrollTo(0, el.scrollHeight));
  await expect(page.locator('[data-cy=lw-pdf-position]')).toHaveText('Page 3 of 3');
  const before = (await pages.nth(2).boundingBox())!.width;
  await page.locator('[data-cy=lw-pdf-zoom-in]').click();
  await expect(page.locator('[data-cy=lw-pdf-zoom]')).toHaveText('125%');
  expect((await pages.nth(2).boundingBox())!.width / before).toBeCloseTo(1.25, 1);
  await expect(pages.nth(2)).toHaveAttribute('data-state', 'drawn');
});

test('7: H.264 plays, pauses and seeks, and never starts by itself', async ({ page }) => {
  await open(page);
  for (const name of ['Clip H.264', 'Clip ultrasound H.264']) {
    await show(page, name);
    const video = page.locator('[data-cy=lw-video] video');
    const time = page.locator('[data-cy=lw-video-time]');
    const at = () => video.evaluate((v: HTMLVideoElement) => v.currentTime);
    await expect(time).toHaveText('0:00.0 / 0:04.0');
    await page.waitForTimeout(700);
    expect(await at()).toBe(0);
    await page.locator('[data-cy=lw-video-play]').click();
    await expect.poll(at).toBeGreaterThan(0.3);
    await page.locator('[data-cy=lw-video-play]').click();
    await expect(page.locator('[data-cy=lw-video-play]')).toHaveText('Play');
    const paused = await at();
    await page.waitForTimeout(400);
    expect(await at()).toBe(paused);
    await page.locator('[data-cy=lw-video-seek]').fill('2.5');
    await expect(time).toHaveText('0:02.5 / 0:04.0');
    await expect.poll(at).toBeCloseTo(2.5, 1);
    // A picture is there, not only a clock.
    const colours = await video.evaluate((v: HTMLVideoElement) => {
      const c = document.createElement('canvas');
      [c.width, c.height] = [32, 24];
      c.getContext('2d')!.drawImage(v, 0, 0, 32, 24);
      const d = c.getContext('2d')!.getImageData(0, 0, 32, 24).data;
      return new Set(Array.from({ length: d.length / 4 }, (_, i) => `${d[i * 4] >> 6}${d[i * 4 + 1] >> 6}${d[i * 4 + 2] >> 6}`)).size;
    });
    expect(colours).toBeGreaterThan(4);
  }
});

test('8: whatever cannot be shown says what it is, why, and what to do', async ({ page }) => {
  await open(page);
  const cases: [string, string, string, RegExp][] = [
    ['ECG truncated', 'damaged', '12-lead ECG', /number of samples/],
    ['ECG mu-law', 'unsupported', '12-lead ECG', /format Leniewer does not read/],
    ['Pressure', 'unsupported', 'Pressure recording', /pressure recording/],
    ['PDF corrupt', 'damaged', 'PDF document', /cannot be read/],
    ['CDA document', 'unsupported', 'Clinical document', /no view/],
    ['Clip H.264 cut short', 'damaged', 'Video clip', /cut short/],
    ['Clip MPEG-2', 'unsupported', 'Video clip', /MPEG-2 video/],
    ['Raw data', 'unsupported', 'Raw data', /no view/],
    ['Unknown object', 'unsupported', 'Unknown object', /does not know/],
  ];
  const heading = { damaged: 'Damaged or incomplete', unsupported: 'Not supported' };
  for (const [name, kind, item, why] of cases) {
    await show(page, name);
    const message = pane(page).locator('[data-cy=lw-item-message]');
    await expect(message, name).toHaveAttribute('data-kind', kind);
    await expect(message).toContainText(item);
    await expect(message).toContainText(heading[kind as keyof typeof heading]);
    await expect(message).toContainText(why);
    await expect(message).not.toContainText(/https?:|\d+\.\d+\.\d+|Error/);
    await expect(message.locator('[data-cy=lw-item-retry]')).toHaveCount(0);
  }
  // An ordinary image that cannot be decoded: the engine alone leaves this black.
  await thumb(page, 'CT unreadable').click();
  const cover = page.locator('.lw-image-problems [data-cy=lw-item-message]');
  await expect(cover).toHaveAttribute('data-kind', 'damaged');
  await expect(cover).toContainText('CT image');
  await show(page, 'ECG calibrated');
  await expect(cover).toHaveCount(0);
});

test('8 and 9: a failed load says so and Retry recovers', async ({ page }) => {
  let broken = true;
  await open(page);
  await page.route(/\/instances\/[\d.]+$/, route => (broken ? route.fulfill({ status: 500, body: 'no' }) : route.continue()));
  await show(page, 'ECG calibrated');
  const message = page.locator('[data-cy=lw-item-message]');
  await expect(message).toHaveAttribute('data-kind', 'failed');
  await expect(message).toContainText('Could not be loaded');
  broken = false;
  await message.locator('[data-cy=lw-item-retry]').click();
  await expect(page.locator('[data-cy=lw-ecg-lead]')).toHaveText(LEADS);
});

test('9: loading is announced, and 30 s without data becomes a message', async ({ page }) => {
  await open(page);
  await page.route(/\/instances\/[\d.]+$/, () => {}); // never answered
  const started = Date.now();
  for (const [name, text] of [['Clip H.264', 'Loading video'], ['PDF three pages', 'Loading document'], ['ECG calibrated', 'Loading ECG']]) {
    await thumb(page, name).click();
    await expect(page.locator('[data-cy=lw-item-loading]')).toHaveText(text);
  }
  const opened = Date.now();
  const message = page.locator('[data-cy=lw-item-message]');
  await expect(message).toHaveAttribute('data-kind', 'failed', { timeout: 40_000 });
  await expect(message).toContainText('30 seconds');
  expect(Date.now() - started).toBeGreaterThan(29_000);
  expect(Date.now() - opened).toBeLessThan(33_000);
  await expect(message.locator('[data-cy=lw-item-retry]')).toBeVisible();
});

test('10: the series list marks what cannot be shown before it is opened', async ({ page }) => {
  await open(page);
  for (const name of ['ECG mu-law', 'Pressure', 'ECG with pressure units', 'CDA document', 'Clip MPEG-2', 'Raw data', 'Unknown object']) {
    await expect(thumb(page, name), name).toHaveAttribute('data-cannot-show', 'true');
    await expect(thumb(page, name).locator('.lw-thumb-notice')).toBeVisible();
  }
  for (const name of ['CT beside the ECG', 'ECG calibrated', 'ECG no sensitivity', 'PDF three pages', 'Clip H.264']) {
    await expect(thumb(page, name), name).toHaveAttribute('data-cannot-show', 'false');
  }
  await thumb(page, 'Clip MPEG-2').hover();
  await expect(page.locator('[data-cy=lw-tooltip]').first()).toContainText('MPEG-2 video, which this browser cannot play');
});

test('11: identity stays right, tools that do not apply are off, nothing is left over', async ({ page }) => {
  await open(page, `${study},${other}`);
  const banner = page.locator('[data-cy=leniewer-patient-banner]');
  await page.locator('[data-cy=lw-tray-current] [data-cy=lw-series-thumb]').first().click();
  const measure = page.locator('[data-cy=lw-dock-measure]');
  await expect(measure).toBeEnabled({ timeout: 20_000 });

  for (const name of ['ECG calibrated', 'PDF three pages', 'Clip H.264', 'Raw data']) {
    await show(page, name);
    await expect(banner).toContainText('Synthetic, Nonimage');
    const identity = pane(page).locator('[data-cy=lw-item-identity]');
    await expect(identity).toContainText('Synthetic, Nonimage');
    await expect(identity).toContainText('LENIEWER-SYN-NI');
    await expect(identity.locator('[data-cy=lw-viewport-study-tag]')).toHaveText('Current');
    // The CT that was here is gone, not hidden.
    await expect(pane(page).locator('[data-viewportid]')).toHaveCount(0);
    const enabled = (which: string) => page.locator(`${which}:not([aria-disabled=true])`).evaluateAll(els => els.map(e => (e as HTMLElement).dataset.cy));
    expect(await enabled('.lw-dock-btn')).toEqual(['lw-dock-compare', 'lw-dock-more']);
    await page.locator('[data-cy=lw-dock-more]').click();
    expect(await enabled('[data-cy=lw-dock-menu-more] [data-menu-item]')).toEqual(['leniewer.cornerText', 'TagBrowser', 'leniewer.export']);
    await page.keyboard.press('Escape');
  }
  // Find a tool lists the measurement with the reason why it is off.
  await page.keyboard.press('Control+k');
  await page.locator('[data-cy=lw-command-input]').fill('ellipse');
  await expect(page.locator('[data-cy=lw-command]').first()).toHaveAttribute('aria-disabled', 'true');
  await expect(page.locator('[data-cy=lw-command]').first()).toContainText('Works on images only');
  await page.keyboard.press('Escape');

  // The other patient's ECG names the other patient, and leaves nothing of the first one.
  await show(page, 'Other patient ECG');
  const identity = pane(page).locator('[data-cy=lw-item-identity]');
  await expect(identity).toContainText('Different, Person');
  await expect(identity.locator('[data-cy=lw-viewport-study-tag]')).toHaveText('Different patient');
  await expect(pane(page)).not.toContainText('Synthetic, Nonimage');
  await expect(banner).toContainText('Multiple patients');

  // Back on images, the tools work again.
  await page.locator('[data-cy=lw-tray-current] [data-cy=lw-series-thumb]').first().click();
  await expect(measure).toBeEnabled();
  await expect(pane(page).locator('[data-cy=lw-item-viewport]')).toHaveCount(0);
});

test('11: a slow item never lands in the viewport of the next one', async ({ page }) => {
  await open(page);
  let held: (() => void) | undefined;
  await page.route(/\/instances\/[\d.]+$/, async route => {
    if (!held) {
      await new Promise<void>(resolve => (held = resolve));
      await route.continue().catch(() => {});
    } else await route.continue();
  });
  await thumb(page, 'ECG calibrated').click();
  await expect(page.locator('[data-cy=lw-item-loading]')).toBeVisible();
  await show(page, 'PDF three pages');
  held?.();
  await page.waitForTimeout(1000);
  await expect(page.locator('[data-cy=lw-pdf]')).toBeVisible();
  await expect(page.locator('[data-cy=lw-ecg]')).toHaveCount(0);
});

test('12: no uncaught error on any item, by mouse or by shortcut', async ({ page }) => {
  await open(page);
  const names = await page.locator('.lw-thumb-name').allTextContents();
  expect(names.length).toBeGreaterThan(15);
  const thumbs = page.locator('[data-cy=lw-series-thumb]');
  for (let i = 0; i < names.length; i++) {
    await thumbs.nth(i).click();
    await page.waitForTimeout(400);
    // Never blank: a view, a message, or the engine's image viewport.
    await expect(pane(page).locator('[data-cy=lw-item-viewport], [data-viewportid]').first(), names[i]).toBeVisible();
  }
  await show(page, 'ECG calibrated');
  for (const key of ['i', 'k', 'l', 'h', 'v', 'r', 'z', 'c', 'm', '1', '4', '+', '-', '=', 'ArrowDown', 'ArrowUp', 'Home', 'End', 'Space', 'Backspace', 'Enter', 'n', 'e', 'b', 'a', ',', '.', 'Escape']) {
    await page.keyboard.press(key);
  }
  await page.locator('[data-cy=lw-ecg]').click({ button: 'right' });
  await page.setViewportSize({ width: 900, height: 700 });
  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
});
