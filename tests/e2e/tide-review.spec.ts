import { expect, Page, test } from '@playwright/test';
import { dockTool, pick, setLayout } from './dock';

/** Points of the review of the Tide reading screen. Synthetic fixtures; names and texts are rewritten on the way. */
const ct = process.env.LENIEWER_CURRENT_STUDY!;
const prior = process.env.LENIEWER_PRIOR_STUDY!;
const petct = process.env.LENIEWER_PETCT_STUDY!;
const cr = process.env.LENIEWER_CR_STUDY!;
const mg = process.env.LENIEWER_MG_STUDY!;
test.skip(!ct || !prior || !petct || !cr || !mg, 'Set the fixture study UIDs');

const LONG_NAME = 'Wolfeschlegelsteinhausenbergerdorff^Maximiliana Theodora Alexandra';
const LONG_ID = 'NL-ROTTERDAM-0028417-ACRIN-NSCLC-FDG-PET-028-B';
const pn = (Alphabetic: string) => ({ '00100010': { vr: 'PN', Value: [{ Alphabetic }] } });
const lo = (tag: string, v: string) => ({ [tag]: { vr: 'LO', Value: [v] } });

async function rewrite(page: Page, tags: object) {
  await page.route(/\/metadata/, async r => {
    const response = await r.fetch();
    await r.fulfill({ response, json: (await response.json()).map((row: any) => ({ ...row, ...tags })) });
  });
}
async function open(page: Page, ...uids: string[]) {
  await page.goto(`/reading?StudyInstanceUIDs=${uids.join(',')}`);
  await page.waitForFunction(() => ((window as any).__LENIEWER_PERF__?.firstImageMs ?? null) !== null, null, { timeout: 45_000 });
}
const pane = (page: Page, i = 0) => page.locator('[data-cy=viewport-pane]').nth(i);
type Box = { x: number; y: number; width: number; height: number };
const overlap = (a: Box, b: Box) => Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > 0.5 && Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > 0.5;

for (const [width, height] of [[1366, 650], [1024, 600]]) {
  test(`${width} x ${height}: a long name stays whole on screen beside three messages, also after a turn of the wheel`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await rewrite(page, { ...pn(LONG_NAME), ...lo('00100020', LONG_ID) });
    await open(page, ct);
    await page.evaluate(() =>
      ['Report', 'Key images', 'Export'].forEach(title =>
        (window as any).services.uiNotificationService.show({ title, message: 'The archive did not answer. Nothing was sent. Try again in a moment.', type: 'error', duration: 60_000 })
      )
    );
    await expect(page.locator('[data-cy=lw-notice]')).toHaveCount(3);
    const seen = () =>
      page.evaluate(() => {
        const box = (s: string) => document.querySelector(s)!.getBoundingClientRect();
        const cap = document.querySelector('.lw-cap')!;
        const [c, reg, strip, slot] = [cap.getBoundingClientRect(), box('.lw-reg'), box('.lw-strip'), box('.lw-notice-slot')];
        return {
          top: Math.round(c.top),
          cut: cap.scrollHeight > cap.clientHeight + 1 || cap.scrollWidth > cap.clientWidth + 1,
          lines: ['lw-banner-name', 'lw-banner-id', 'lw-banner-born', 'lw-banner-age'].filter(cy => box(`[data-cy=${cy}]`).bottom > strip.top || box(`[data-cy=${cy}]`).top < 0),
          inOrder: c.bottom <= strip.top && strip.bottom <= slot.top && slot.bottom <= reg.top && reg.bottom <= innerHeight,
          films: strip.height >= 40,
          messages: slot.height >= 40,
        };
      });
    const whole = { top: 8, cut: false, lines: [], inOrder: true, films: true, messages: true };
    expect(await seen()).toEqual(whole);
    // The newest message is the first; the others are a turn of the wheel away.
    await expect(page.locator('[data-cy=lw-notice]').first()).toContainText('Export');
    for (const over of ['.lw-cap', '.lw-strip', '.lw-notice-slot']) {
      const b = (await page.locator(over).boundingBox())!;
      await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
      await page.mouse.wheel(0, 600);
      await page.waitForTimeout(150);
      expect(await seen(), over).toEqual(whole);
    }
    expect(await page.locator('.lw-notice-slot').evaluate(e => e.scrollTop > 0 && getComputedStyle(e).scrollbarWidth !== 'none')).toBe(true);
  });
}

for (const [what, uid] of [['X-ray', cr], ['mammogram', mg]]) {
  test(`a small ${what} pane keeps the window, the zoom and the image number`, async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 768 });
    await open(page, uid);
    await setLayout(page, '4x4');
    await expect(page.locator('[data-cy=viewport-pane]')).toHaveCount(16);
    const mini = pane(page).locator('[data-part=mini]');
    await expect(mini).toBeVisible({ timeout: 20_000 });
    await expect(mini).toHaveText(/^W \d+ L -?\d+ \d+% 1\/\d+$/);
    const [text, frame] = [(await mini.boundingBox())!, (await pane(page).boundingBox())!];
    expect(text.x >= frame.x && text.x + text.width <= frame.x + frame.width).toBe(true);
  });
}

test('planes: the fusion chip stands under the relation tag in each of them', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await open(page, petct, prior);
  await expect(pane(page).locator('[data-cy=lw-viewport-study-tag]')).toBeVisible();
  await pick(page, 'leniewer.fusion');
  await expect(pane(page).locator('.lw-fusion-chip')).toBeVisible({ timeout: 60_000 });
  for (const panes of [1, 3]) {
    if (panes === 3) {
      await pick(page, 'leniewer.mpr');
      await expect(page.locator('[data-cy=viewport-pane]')).toHaveCount(3, { timeout: 30_000 });
      if (!(await pane(page).locator('.lw-fusion-chip').count())) {
        for (const i of [0, 1, 2]) {
          await pane(page, i).click({ position: { x: 60, y: 200 } });
          await pick(page, 'leniewer.fusion');
        }
      }
    }
    for (let i = 0; i < panes; i++) {
      const chip = pane(page, i).locator('.lw-fusion-chip');
      await expect(chip).toBeVisible({ timeout: 30_000 });
      const [c, t] = [(await chip.boundingBox())!, (await pane(page, i).locator('[data-cy=lw-viewport-study-tag]').boundingBox())!];
      expect(c.y).toBeGreaterThanOrEqual(t.y + t.height);
      for (const part of await pane(page, i).locator('.lw-corner [data-part]:visible, .lw-fusion-badge span:visible').all()) expect(overlap(c, (await part.boundingBox())!), await part.innerText()).toBe(false);
    }
  }
});

test('an exported picture has a dark edge round the measurements', async ({ page }) => {
  await open(page, ct);
  await pick(page, 'Length');
  const box = (await page.locator('[data-viewportid]').first().boundingBox())!;
  const [x1, x2, y] = [box.x + box.width / 2 - 60, box.x + box.width / 2 + 60, box.y + box.height * 0.5] // on the grey body;
  await page.mouse.click(x1, y);
  await page.mouse.click(x2, y);
  await expect(page.locator('[data-cy=lw-findings-pill]')).toHaveAttribute('aria-label', 'Findings, 1');
  await page.locator('.lw-panes').focus();
  await pick(page, 'leniewer.export');
  const [file] = await Promise.all([page.waitForEvent('download'), page.locator('[data-cy=lw-export-image]').click()]);
  const png = require('node:fs').readFileSync(await file.path()).toString('base64');
  // Down through the line, a third of the way along it: how dark it is just beside the line, and well away from it.
  const column = await page.evaluate(
    async ([data, x, y0]) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await img.decode();
      const c = document.createElement('canvas');
      [c.width, c.height] = [img.width, img.height];
      const g = c.getContext('2d')!;
      g.drawImage(img, 0, 0);
      const scale = img.width / document.querySelector('canvas.cornerstone-canvas')!.clientWidth;
      const px = g.getImageData(Math.round((x as number) * scale), Math.round(((y0 as number) - 12) * scale), 1, Math.round(24 * scale)).data;
      return Array.from({ length: px.length / 4 }, (_, i) => [px[4 * i], px[4 * i + 1], px[4 * i + 2]]);
    },
    [png, x1 - box.x + 40, y - box.y] as const
  );
  const light = ([r, g, b]: number[]) => (r + g + b) / 3;
  expect(light(column[0])).toBeGreaterThan(100);
  expect(light(column[0])).toBeLessThan(160);
  const line = column.map((p, i) => (Math.max(...p) > 200 ? i : -1)).filter(i => i >= 0);
  expect(line.length).toBeGreaterThan(0);
  const [first, last] = [line[0], line[line.length - 1]];
  for (const beside of [column.slice(Math.max(0, first - 4), first), column.slice(last + 1, last + 5)]) expect(Math.min(...beside.map(light))).toBeLessThan(light(column[0]) / 2);
});

test('narrow panes: the letter for the direction is clear of a long name', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await rewrite(page, pn(LONG_NAME));
  await open(page, ct, prior);
  await setLayout(page, '2x3');
  await expect(page.locator('[data-cy=viewport-pane]')).toHaveCount(6);
  const letter = pane(page).locator('.top-mid .orientation-marker-value');
  await expect(letter).toHaveText(/^[A-Z]+$/, { timeout: 20_000 });
  expect(await letter.evaluate(e => getComputedStyle(e).textShadow)).not.toBe('none'); // seen on white bone too
  const l = (await letter.boundingBox())!;
  for (const part of await pane(page).locator('.lw-corner--tl [data-part]:visible, .lw-corner--tr > :visible').all()) expect(overlap(l, (await part.boundingBox())!), await part.innerText()).toBe(false);
});

test('zoom: on a screen with two pixels to the point, 100% is still one screen pixel for each image pixel', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ baseURL, viewport: { width: 1366, height: 768 }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  await open(page, ct);
  await page.waitForFunction(() => (window as any).cornerstone.getEnabledElements()[0]?.viewport.getImageData?.());
  const drawn = await page.evaluate(() => {
    const vp = (window as any).cornerstone.getEnabledElements()[0].viewport;
    const { imageData } = vp.getImageData();
    const [a, b] = [0, 100].map(i => vp.worldToCanvas(imageData.indexToWorld([i, 0, 0]))[0]);
    return Math.round((Math.abs(b - a) * vp.canvas.width) / vp.canvas.clientWidth);
  });
  const shown = Number(/\d+/.exec(await pane(page).locator('[data-part=zoom]').innerText())![0]);
  expect(Math.abs(shown - drawn)).toBeLessThanOrEqual(1);
  await context.close();
});

test('the rail follows the reader before the image has come', async ({ page }) => {
  // Only the first images: the rest is still on its way.
  let n = 0;
  await page.route(/\/frames\//, r => (++n > 3 ? new Promise(() => {}) : r.fallback()));
  await open(page, ct);
  const rail = page.locator('[data-cy=lw-rail]').first();
  await rail.focus();
  await page.keyboard.press('End');
  await expect(rail).toHaveAttribute('aria-valuenow', '200', { timeout: 1_000 });
  await page.keyboard.press('PageUp');
  await expect(rail).toHaveAttribute('aria-valuenow', '190', { timeout: 1_000 });
});

const cornerNote = (page: Page) =>
  pane(page).locator('.viewport-wrapper').evaluate(e => [...getComputedStyle(e, '::after').content.matchAll(/"((?:\\.|[^"])*)"/g)].map(m => m[1]).join(''));
/** Sets a shortcut in the open list. */
async function setKey(page: Page, label: string, key: string) {
  const row = page.locator('.lw-shortcut-row', { has: page.getByText(label, { exact: true }) });
  await row.locator('[data-cy=settings-shortcut]').click();
  await expect(row.locator('[data-cy=settings-shortcut]')).toHaveText('Press keys…');
  await page.keyboard.press(key);
  await expect(row.locator('[data-cy=settings-shortcut]')).toHaveText(key.toUpperCase(), { timeout: 5_000 });
  return row;
}
const openShortcuts = async (page: Page) => {
  await page.locator('[data-cy=leniewer-settings-menu]').click();
  await page.locator('[data-cy=open-shortcuts]').click();
  await expect(page.locator('[data-cy=settings-shortcuts]')).toBeVisible();
};

test('a changed key is named in the pane, one key for two things is said, and Reset gives every key back', async ({ page }) => {
  await open(page, ct);
  await page.keyboard.press('t');
  await expect.poll(() => cornerNote(page)).toBe('Corner text off (T)');
  await openShortcuts(page);
  const warning = page.locator('[data-cy=settings-shortcut-shared]');
  await expect(warning).toHaveCount(0); // none among the usual keys
  const row = await setKey(page, 'Corner text', 'k');
  await expect(row.locator('[data-cy=settings-shortcut-shared]')).toHaveText('K is also Key image. Only one of them will work.');
  await expect(warning).toHaveCount(2);
  await setKey(page, 'Corner text', 'g');
  await expect(warning).toHaveCount(0);
  await setKey(page, 'Key image', 't');
  await page.locator('[data-cy=settings-save]').click();
  await expect.poll(() => cornerNote(page)).toBe('Corner text off (G)');

  // Kept, also when the usual key of one is now that of the other.
  await page.reload();
  await expect.poll(() => cornerNote(page), { timeout: 30_000 }).toBe('Corner text off (G)');
  await openShortcuts(page);
  await page.locator('[data-cy=settings-reset]').click();
  const keyOf = (label: string) => page.locator('.lw-shortcut-row', { has: page.getByText(label, { exact: true }) }).locator('[data-cy=settings-shortcut]');
  await expect(keyOf('Corner text')).toHaveText('T');
  await expect(keyOf('Key image')).toHaveText('K');
  await page.locator('[data-cy=settings-save]').click();
  // Reset gives the corner text back too, so it is there; and the keys work.
  await expect(pane(page).locator('[data-part=name]')).toBeVisible();
  await page.locator('.lw-panes').focus();
  await page.keyboard.press('t');
  await expect.poll(() => cornerNote(page)).toBe('Corner text off (T)');
  await expect(pane(page).locator('[data-part=name]')).not.toBeVisible();
  await page.keyboard.press('k');
  await expect(page.locator('[data-cy=leniewer-key-image-badge]')).toHaveCount(1);
});

test('after Reset neither Flip nor Invert nor the More button stays lit', async ({ page }) => {
  await open(page, ct);
  const more = page.locator('[data-cy=lw-dock-more]');
  await page.locator('.lw-panes').focus();
  await page.keyboard.press('h');
  await expect(more).toHaveAttribute('data-active', 'true');
  await page.keyboard.press('h');
  await expect(more).toHaveAttribute('data-active', 'false');
  await page.keyboard.press('h');
  await page.keyboard.press('i');
  await expect(await dockTool(page, 'invert')).toHaveAttribute('aria-checked', 'true');
  await page.keyboard.press('Escape');
  await page.locator('.lw-panes').focus();
  await page.keyboard.press('Space');
  await expect(more).toHaveAttribute('data-active', 'false');
  await expect(await dockTool(page, 'invert')).toHaveAttribute('aria-checked', 'false');
});

test('a film whose picture failed is asked for again until it is there', async ({ page }) => {
  let refused = 0;
  let down = true;
  await page.route(/\/frames\//, r => (down && ++refused ? r.fulfill({ status: 503, body: '' }) : r.fallback()));
  await page.goto(`/reading?StudyInstanceUIDs=${prior}`);
  await expect(page.locator('[data-cy=lw-series-thumb]')).toHaveCount(1, { timeout: 30_000 });
  await expect.poll(() => refused).toBeGreaterThan(0);
  await page.waitForTimeout(1500);
  down = false;
  await expect(page.locator('[data-cy=lw-series-thumb] img')).toHaveCount(1, { timeout: 20_000 });
});

for (const width of [1366, 1024, 900]) {
  test(`${width} px: Find and dialogs neither dim nor cover who it is and the label`, async ({ page }) => {
    await page.setViewportSize({ width, height: 768 });
    await open(page, ct);
    const parts = width < 1024 ? ['.lw-line'] : ['.lw-cap', '.lw-reg'];
    await page.locator('.lw-panes').focus();
    await page.mouse.move(width - 5, 300);
    /** How bright each part's background and its brightest letters are. Dimming changes them; how a browser smooths the edges of letters does not. */
    const look = async () => {
      const shots: string[] = [];
      for (const p of parts) shots.push((await page.locator(p).screenshot({ animations: 'disabled' })).toString('base64'));
      return page.evaluate(
        all =>
          Promise.all(
            all.map(async data => {
              const img = new Image();
              img.src = `data:image/png;base64,${data}`;
              await img.decode();
              const c = document.createElement('canvas');
              [c.width, c.height] = [img.width, img.height];
              const g = c.getContext('2d')!;
              g.drawImage(img, 0, 0);
              const { data: px } = g.getImageData(0, 0, c.width, c.height);
              const light: number[] = [];
              for (let i = 0; i < px.length; i += 4) light.push((px[i] + px[i + 1] + px[i + 2]) / 3);
              light.sort((x, y) => x - y);
              return [light[light.length >> 1], light[light.length - 1]];
            })
          ),
        shots
      );
    };
    const before = await look();
    const openers: [string, () => Promise<void>, string][] = [
      ['Find', () => page.keyboard.press('Control+k'), '[data-cy=lw-command-palette]'],
      ['Settings', async () => { await page.locator('[data-cy=leniewer-settings-menu]').click(); await page.locator('[data-cy=open-settings]').click(); }, '[data-cy=lw-settings-dialog]'],
      ['Export', () => pick(page, 'leniewer.export'), '[data-cy=lw-export-dialog]'],
      ['DICOM tags', () => pick(page, 'TagBrowser'), '[role=dialog]'],
    ];
    for (const [name, press, dialog] of openers) {
      await press();
      await expect(page.locator(dialog)).toBeVisible();
      await page.mouse.move(width - 5, 300);
      await page.waitForTimeout(400);
      const d = (await page.locator(dialog).boundingBox())!;
      for (const p of parts) expect(overlap(d, (await page.locator(p).boundingBox())!), `${name} over ${p}`).toBe(false);
      expect(d.x + d.width <= width && d.y + d.height <= 768 && d.y >= 0, name).toBe(true);
      const now = await look();
      parts.forEach((p, i) => now[i].forEach((v, k) => expect(Math.abs(v - before[i][k]), `${name} dims ${p}: ${before[i]} to ${now[i]}`).toBeLessThanOrEqual(3)));
      await page.keyboard.press('Escape');
      await expect(page.locator(dialog)).toHaveCount(0);
    }
  });
}

test('no other arrangement: said in Leniewer’s words', async ({ page }) => {
  await open(page, ct);
  await page.locator('.lw-panes').focus();
  await page.keyboard.press(',');
  const notice = page.locator('[data-cy=lw-notice]');
  await expect(notice).toHaveText(/There is no other arrangement/);
  await expect(notice).not.toContainText(/protocol|stage/i);
});

for (const [width, height] of [[1366, 768], [1024, 600]]) {
  test(`${width} x ${height}: the list of a right-click fits, and every key in it does what it says`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await open(page, ct);
    const box = (await page.locator('[data-viewportid]').first().boundingBox())!;
    const menu = page.locator('[data-cy=leniewer-viewport-menu]');
    for (const [fx, fy] of [[0.5, 0.5], [0.97, 0.97], [0.03, 0.03]]) {
      await page.mouse.click(box.x + box.width * fx, box.y + box.height * fy, { button: 'right' });
      await expect(menu).toBeVisible();
      const m = (await menu.boundingBox())!;
      expect(m.x >= 0 && m.y >= 0 && m.x + m.width <= width && m.y + m.height <= height).toBe(true);
      expect(await menu.evaluate(e => e.scrollHeight <= e.clientHeight + 2)).toBe(true);
      await page.keyboard.press('Escape');
    }
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, { button: 'right' });
    await expect(menu).toBeVisible();
    const presets = await menu.locator('[data-cy^=menu-preset-]').evaluateAll(els =>
      els.map(e => ({ text: e.textContent ?? '', wl: e.querySelector('.lw-vmenu-hint > span')?.textContent ?? '', key: e.querySelector('kbd')?.textContent ?? '' }))
    );
    expect(presets.length).toBeGreaterThan(4);
    expect(presets.map(p => p.key)).toEqual(presets.map((_, i) => (i < 4 ? `${i + 1}` : '')));
    for (const p of presets.slice(4)) expect(p.text).not.toMatch(/^\d/);
    await page.keyboard.press('Escape');
    for (const p of presets.filter(x => x.key)) {
      await page.keyboard.press(p.key);
      await expect(pane(page).locator('[data-part=wl]')).toHaveText(p.wl);
    }
  });
}

test('names of studies and series break between words, never inside one', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  const [study, series] = ['Thoracentesis_mitContrastmedium/Nativ Pneumoencephalographieuntersuchung', 'Oberbauch_Thoracentesis-nativ/Weichteilrekonstruktion'];
  await rewrite(page, { ...lo('00081030', study), ...lo('0008103E', series) });
  await open(page, ct);
  await expect(page.locator('.lw-thumb-name').first()).toBeVisible();
  const cut = await page.evaluate(() =>
    [...document.querySelectorAll('.lw-thumb-name, .lw-strip-study > p > span')].flatMap(el => {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      const found: string[] = [];
      const range = document.createRange();
      let last: { ch: string; top: number } | undefined;
      for (let node = walker.nextNode(); node; node = walker.nextNode())
        [...node.textContent!].forEach((ch, i) => {
          range.setStart(node!, i);
          range.setEnd(node!, i + 1);
          const { top } = range.getBoundingClientRect();
          if (last && top > last.top + 4 && /\p{L}/u.test(last.ch) && /\p{L}/u.test(ch)) found.push(`${last.ch}|${ch} in ${el.textContent}`);
          last = { ch, top };
        });
      return found;
    })
  );
  expect(cut).toEqual([]);
  // The whole of it is in the tooltip.
  await expect(page.locator('.lw-strip-desc')).toHaveAttribute('title', study);
  await page.locator('[data-cy=lw-series-thumb]').first().hover();
  await expect(page.locator('[data-cy=lw-tooltip]').first()).toContainText(series);
});

test('small planes: the name in one line with an ellipsis, the ID in one line and whole', async ({ page }) => {
  await page.setViewportSize({ width: 1366, height: 768 });
  await rewrite(page, { ...pn(LONG_NAME), ...lo('00100020', 'ACRIN-NSCLC-FDG-PET-028') });
  await open(page, ct);
  await pick(page, 'leniewer.mpr');
  for (const plane of ['coronal', 'sagittal']) {
    const p = page.locator('[data-cy=viewport-pane]', { has: page.locator(`[data-viewportid="mpr-${plane}"]`) });
    await expect(p.locator('[data-part=name]')).toBeVisible({ timeout: 30_000 });
    const measured = await p.evaluate(e =>
      ['name', 'id'].map(part => {
        const el = e.querySelector<HTMLElement>(`[data-part=${part}]`)!;
        return { oneLine: el.offsetHeight <= 18, cut: el.scrollWidth > el.clientWidth + 1, ellipsis: getComputedStyle(el).textOverflow };
      })
    );
    expect(measured[0]).toEqual({ oneLine: true, cut: true, ellipsis: 'ellipsis' });
    expect(measured[1]).toMatchObject({ oneLine: true, cut: false });
    const letter = await p.locator('.top-mid .orientation-marker-value').boundingBox();
    if (letter) for (const part of ['name', 'id']) expect(overlap(letter, (await p.locator(`[data-part=${part}]`).boundingBox())!)).toBe(false);
  }
  await expect(page.locator('[data-cy=lw-banner-name]')).toHaveText('Wolfeschlegelsteinhausenbergerdorff, Maximiliana Theodora Alexandra');
});

test('the licences of all three typefaces come with the build', async ({ request }) => {
  const text = await (await request.get('/THIRD_PARTY_NOTICES.txt')).text();
  for (const face of ['Manrope', 'Onest', 'Atkinson Hyperlegible Next']) expect(text).toContain(`${face} typeface\n`);
  expect(text).toContain('The Atkinson Hyperlegible Next Project Authors');
});
