import { expect, Page, test } from '@playwright/test';
import { openCard, pick } from './dock';

/**
 * The card beside the images: what a finding and the report say is what is
 * drawn on the image, and the report's status is that of the archive
 * (docs/features/tool-ring-and-report-card.md).
 */
const { LENIEWER_FINDINGS_STUDY: study, LENIEWER_CURRENT_STUDY: current, LENIEWER_PRIOR_STUDY: prior } = process.env;
test.skip(!study || !current || !prior, 'Set LENIEWER_FINDINGS_STUDY, LENIEWER_CURRENT_STUDY and LENIEWER_PRIOR_STUDY');

const card = (page: Page) => page.locator('[data-cy=lw-inspector]');
const rows = (page: Page) => page.locator('[data-cy=lw-finding]');
const values = (page: Page, n = 0) => rows(page).nth(n).locator('[data-cy=lw-finding-values] > span').allInnerTexts();
const reportRows = (page: Page) => page.locator('[data-cy=leniewer-report-measurements] li');
const text = (page: Page) => page.locator('[data-cy=leniewer-report-findings]');
const status = (page: Page) => page.locator('[data-cy=leniewer-report-status]');
const save = (page: Page) => page.locator('[data-cy=leniewer-report-save]');
const pane = (page: Page) => page.locator('[data-cy=viewport-pane]').first();
const DRAFT = 'Draft on this workstation. Not saved to the archive.';
const SAVED = 'Saved to the archive as preliminary.';
const CHANGED = 'Changed since the last save.';

/** Within the app, as from the worklist, so that the page is not loaded anew. */
const goTo = (page: Page, uids: string) =>
  page.evaluate(url => {
    history.pushState({}, '', url);
    dispatchEvent(new PopStateEvent('popstate', { state: {} }));
  }, uids && `/reading?StudyInstanceUIDs=${uids}`);

async function ready(page: Page, first: string) {
  await page.waitForFunction(uid => {
    const cs = (window as any).cornerstone;
    return cs?.getEnabledElements().some((e: any) => {
      const id = e.viewport.getCurrentImageId?.();
      return id && cs.metaData.get('instance', id)?.StudyInstanceUID === uid;
    });
  }, first, { timeout: 30_000 });
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible();
}

/** Opens studies with one pane, and card. */
async function open(page: Page, uids = study!) {
  await page.goto(`/reading?StudyInstanceUIDs=${uids}`);
  await ready(page, uids.split(',')[0]);
  await page.evaluate(() => (window as any).commandsManager.runCommand('setViewportGridLayout', { numRows: 1, numCols: 1 }));
  await openCard(page, 'findings');
  await page.waitForTimeout(800);
}

const go = async (page: Page, index: number) => {
  await page.evaluate(n => (window as any).cornerstone.getEnabledElements()[0].viewport.setImageIdIndex(n), index);
  await page.waitForTimeout(250);
};

/** Places in the pane, from its middle. */
type At = [number, number];
async function at(page: Page, [dx, dy]: At): Promise<At> {
  const b = (await pane(page).boundingBox())!;
  return [b.x + b.width / 2 + dx, b.y + b.height / 2 + dy];
}
async function drag(page: Page, ...path: At[]) {
  await page.mouse.move(...(await at(page, path[0])));
  await page.mouse.down();
  for (const p of path.slice(1)) await page.mouse.move(...(await at(page, p)), { steps: 6 });
  await page.mouse.up();
}
const click = async (page: Page, p: At) => page.mouse.click(...(await at(page, p)));
const line = async (page: Page, y = 0) => {
  await pick(page, 'Length');
  await drag(page, [-60, y], [60, y]);
};

/** The lines of the text boxes on the images. */
const drawn = (page: Page) =>
  page.locator('[data-cy=viewport-pane] svg text').evaluateAll(all => all.flatMap(t => [...t.querySelectorAll('tspan')].map(s => (s.textContent ?? '').replace(/\s+/g, ' ').trim())).filter(Boolean));

/**
 * Answers for the archive: what is sent is kept here, and answered when `hold`
 * lets it. Reports that earlier runs stored in the study are not listed.
 */
async function archive(page: Page, hold: () => Promise<unknown> = async () => undefined) {
  const sent: string[] = [];
  await page.route(u => /\/studies\/[\d.]+\/metadata$/.test(u.pathname), async r => {
    const response = await r.fetch();
    const rows: any[] = await response.json();
    await r.fulfill({ response, json: rows.filter(row => row['00080060']?.Value?.[0] !== 'SR') });
  });
  await page.route(u => /\/studies(\/[\d.]+)?$/.test(u.pathname), async r => {
    if (r.request().method() !== 'POST') return r.fallback();
    sent.push(r.request().postDataBuffer()!.toString('utf8'));
    await hold();
    await r.fulfill({ json: {} });
  });
  return sent;
}
function gate() {
  let open = () => {};
  const shut = new Promise<void>(resolve => (open = resolve));
  return { shut, open };
}

/** The engine's probe reads a value on the first image of a series only; on any other it has none, on the image as in the list. */
const indexOf = (n: number) => (TOOLS[n][0] === 'Probe' ? 0 : 10 + n);
const TOOLS: [tool: string, name: string, draw: (page: Page) => Promise<unknown>][] = [
  ['Length', 'Length', p => drag(p, [-60, 0], [60, 20])],
  ['Bidirectional', 'Long/short axis', p => drag(p, [-60, 0], [60, 20])],
  ['Angle', 'Angle', async p => { await drag(p, [-60, 0], [0, 40]); await click(p, [70, -30]); }],
  ['CobbAngle', 'Cobb angle', async p => { await drag(p, [-60, -40], [60, -30]); await drag(p, [-60, 40], [60, 70]); }],
  ['EllipticalROI', 'Ellipse', p => drag(p, [0, 0], [60, 40])],
  ['RectangleROI', 'Rectangle', p => drag(p, [-50, -30], [60, 40])],
  ['CircleROI', 'Circle', p => drag(p, [0, 0], [50, 20])],
  ['PlanarFreehandROI', 'Freehand', p => drag(p, [-50, -30], [60, -30], [60, 40], [-50, 40], [-50, -28])],
  ['Probe', 'Probe', p => click(p, [0, 0])],
];

test('safety: every tool: the image, the list, the report, the stored report and the print give the same values', async ({ page }) => {
  const sent = await archive(page);
  await open(page);
  const all: string[][] = [];
  for (const [n, [tool, name, draw]] of TOOLS.entries()) {
    await go(page, indexOf(n));
    await pick(page, tool);
    await draw(page);
    await expect(rows(page), tool).toHaveCount(n + 1);
    await expect.poll(async () => (await drawn(page)).length, { message: tool }).toBeGreaterThan(0);
    await page.waitForTimeout(400);
    const onImage = await drawn(page);
    await expect.poll(() => values(page, n), { message: tool }).toEqual(onImage);
    await expect(rows(page).nth(n)).toContainText(name);
    await expect(rows(page).nth(n)).toContainText(`Image ${indexOf(n) + 1}`);
    all.push(onImage);
  }
  expect(all[4].length, 'area, mean, max, min and deviation').toBeGreaterThanOrEqual(5);

  // A handle is moved: the row follows.
  await go(page, 10);
  await drag(page, [60, 20], [90, -50]);
  await expect.poll(() => values(page)).not.toEqual(all[0]);
  await page.waitForTimeout(800);
  all[0] = await drawn(page);
  expect(await values(page)).toEqual(all[0]);

  await openCard(page, 'report');
  await text(page).fill('Text');
  await expect(reportRows(page)).toHaveCount(TOOLS.length);
  for (const n of all.keys()) expect(await reportRows(page).nth(n).locator('[data-cy=lw-finding-values] > span').allInnerTexts()).toEqual(all[n]);
  await save(page).click();
  await expect(status(page)).toHaveText(SAVED);
  await page.evaluate(() => ((window as any).__LENIEWER_NO_PRINT_DIALOG__ = true));
  await page.locator('[data-cy=leniewer-report-print]').click();
  const print = page.frameLocator('#leniewer-report-print').locator('body');
  for (const [n, onImage] of all.entries()) {
    const words = `${TOOLS[n][1]}: ${onImage.join(' · ')} (Se 1 · Im ${indexOf(n) + 1})`;
    expect(sent[0]).toContain(words);
    await expect(print).toContainText(words);
  }
});

test('safety: the status follows findings, key images and text, also those of a moment ago', async ({ page }) => {
  let wait = Promise.resolve();
  const sent = await archive(page, () => wait);
  await open(page);
  await line(page);
  await openCard(page, 'report');
  await text(page).fill('Text');
  await expect(status(page)).toHaveText(DRAFT);
  await save(page).click();
  await expect(status(page)).toHaveText(SAVED);

  await drag(page, [60, 0], [90, 30]);
  await expect(status(page)).toHaveText(CHANGED);
  await save(page).click();
  await expect(status(page)).toHaveText(SAVED);

  await page.keyboard.press('k');
  await expect(status(page)).toHaveText(CHANGED);
  await save(page).click();
  await expect(status(page)).toHaveText(SAVED);

  // Typed while the archive has not answered yet.
  await text(page).fill('Text two');
  const answer = gate();
  wait = answer.shut;
  await save(page).click();
  await expect.poll(() => sent.length).toBe(4);
  await expect(save(page)).toBeDisabled();
  await text(page).fill('Text two and three');
  // From somewhere else, while it runs: refused, and said.
  await page.evaluate(() => (window as any).commandsManager.runCommand('leniewerSaveReport', { final: true }));
  await expect(page.locator('[data-cy=lw-notice]', { hasText: 'already being saved' })).toBeVisible();
  answer.open();
  await expect(save(page)).toBeEnabled();
  await expect(status(page)).toHaveText(CHANGED);
  expect(sent).toHaveLength(4);
  expect(sent[3]).toContain('Text two');
  expect(sent[3]).not.toContain('and three');

  // A finding that is taken away is a change too.
  await save(page).click();
  await expect(status(page)).toHaveText(SAVED);
  await openCard(page, 'findings');
  await rows(page).hover();
  await page.locator('[data-cy=lw-finding-delete]').click();
  await openCard(page, 'report');
  await expect(status(page)).toHaveText(CHANGED);
});

test('safety: a save begun on one study and answered in the next stays with the first', async ({ page }) => {
  const answer = gate();
  const sent = await archive(page, () => answer.shut);
  await page.goto('/');
  await goTo(page, study!);
  await ready(page, study!);
  await openCard(page, 'report');
  await line(page);
  await text(page).fill('Of the first study');
  await save(page).click();
  await expect.poll(() => sent.length).toBe(1);
  await goTo(page, prior!);
  await ready(page, prior!);
  await openCard(page, 'report');
  await expect(text(page)).toHaveValue('');
  await expect(status(page)).toHaveText('');
  await text(page).fill('Of the second');
  answer.open();
  await page.waitForTimeout(500);
  await expect(status(page)).toHaveText(DRAFT);
  expect(sent[0]).toContain(study);
  expect(sent[0]).not.toContain(prior);
  await goTo(page, study!);
  await ready(page, study!);
  await openCard(page, 'report');
  await expect(status(page)).toHaveText(SAVED);
  await expect(page.locator('[data-cy=lw-report-not-open]')).toContainText('1 finding that is not open here');
});

test('safety: what is left out of the report is said, with why', async ({ page }) => {
  const sent = await archive(page);
  await open(page, `${current},${prior}`);
  await line(page, -60);
  await line(page, 60);
  await expect(rows(page)).toHaveCount(2);
  await rows(page).first().hover();
  await rows(page).first().getByLabel('Hide finding').click();
  await page.locator('[data-cy=lw-series-thumb]').last().dblclick();
  await ready(page, prior!);
  await line(page);
  await expect(rows(page)).toHaveCount(3);
  await expect(page.locator('[data-cy=lw-finding-relation]')).toHaveText(/^Prior, /);
  await openCard(page, 'report');
  await expect(reportRows(page)).toHaveCount(1);
  await expect(page.locator('[data-cy=lw-report-left-out]')).toHaveText(/^Not in this report: 1 hidden, 1 on the prior of \d+ \w+ \d{4}\.$/);
  await text(page).fill('Text');
  await save(page).click();
  await expect(status(page)).toHaveText(SAVED);
  expect(sent[0].match(/Length: /g)).toHaveLength(1);

  // Of a study that is not known: never under Current, never in the report.
  await page.evaluate(() => {
    const { measurementService } = (window as any).services;
    const m = measurementService.getMeasurements()[1];
    measurementService.update(m.uid, { ...m, referenceStudyUID: undefined, displaySetInstanceUID: undefined }, true);
  });
  await expect(reportRows(page)).toHaveCount(0);
  await openCard(page, 'findings');
  await expect(card(page).locator('h3', { hasText: 'Study not known' })).toBeVisible();
});

test('a report opened again says which of its findings are not open, and stays saved', async ({ page, context }) => {
  // Stored for good in the synthetic study: each run adds one, and the newest is read.
  await open(page);
  await line(page);
  const [length] = await values(page);
  await openCard(page, 'report');
  await text(page).fill('Stored text');
  await save(page).click();
  await expect(status(page)).toHaveText(SAVED);
  await page.reload();
  await ready(page, study!);
  await openCard(page, 'report');
  const note = page.locator('[data-cy=lw-report-not-open]');
  await expect(note).toHaveText('The saved report has 1 finding that is not open here. Saving again leaves it out.');
  await expect(status(page)).toHaveText(SAVED);

  // The same on a workstation that has never seen it.
  const other = await context.browser()!.newContext({ baseURL: new URL(page.url()).origin, viewport: { width: 1920, height: 1080 } });
  const there = await other.newPage();
  await there.goto(`/reading?StudyInstanceUIDs=${study}`);
  await ready(there, study!);
  await openCard(there, 'report');
  await expect(text(there)).toHaveValue('Stored text');
  await expect(status(there)).toHaveText(SAVED);
  await expect(there.locator('[data-cy=lw-report-not-open]')).toBeVisible();
  await pick(there, 'Length');
  await drag(there, [-60, 0], [60, 0]);
  expect(length).toMatch(/mm$/);
  await expect(reportRows(there)).toHaveCount(1);
  await other.close();
});
