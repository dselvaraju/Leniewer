import { BrowserContext, expect, Page, test } from '@playwright/test';
import { closeReview, finishReport, openCard, openReview, pick, review } from './dock';

/**
 * Review and finish, and the question on leaving
 * (docs/features/tool-ring-and-report-card.md, T1 to T4, T7 to T9, T16, T17).
 * The archive's answers are stubbed: nothing here is stored.
 */
const {
  LENIEWER_FINDINGS_STUDY: study, LENIEWER_CURRENT_STUDY: current, LENIEWER_PRIOR_STUDY: prior, LENIEWER_OTHER_PATIENT_STUDY: other, LENIEWER_PETCT_STUDY: petct,
} = process.env;
test.skip(!study || !current || !prior || !other || !petct, 'Set the fixture study UIDs');

const field = (page: Page, name: string) => page.locator(`[data-cy=leniewer-report-${name}]`);
const button = (page: Page, how: string) => review(page).locator(`[data-cy=leniewer-report-${how}]`);
const status = (page: Page) => review(page).locator('[data-cy=lw-review-status]');
const who = (page: Page) => review(page).locator('[data-cy=lw-review-who]');
const note = (page: Page, id: string) => review(page).locator(`[data-note=${id}]`);
const rows = (page: Page) => review(page).locator('[data-cy=lw-finding]');
const leaving = (page: Page) => page.locator('[data-cy=lw-leaving-question]');
const DRAFT = 'Draft on this workstation. Not saved to the archive.';
const FINAL = 'Saved to the archive as final (not signed).';
const CHANGED = 'The report changed while you were checking. Look again.';

/** Within the app, as from the worklist. */
const goTo = (page: Page, uids: string) =>
  page.evaluate(url => {
    history.pushState({}, '', url);
    dispatchEvent(new PopStateEvent('popstate', { state: {} }));
  }, uids && `/reading?StudyInstanceUIDs=${uids}`);
async function ready(page: Page, uid: string) {
  await page.waitForFunction(uid => {
    const cs = (window as any).cornerstone;
    return cs?.getEnabledElements().some((e: any) => {
      const id = e.viewport.getCurrentImageId?.();
      return id && cs.metaData.get('instance', id)?.StudyInstanceUID === uid;
    });
  }, uid, { timeout: 30_000 });
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible();
  await page.waitForTimeout(800);
}
async function open(page: Page, uids: string) {
  await page.goto(`/reading?StudyInstanceUIDs=${uids}`);
  await ready(page, uids.split(',')[0]);
}
async function line(page: Page, pane = 0, down = 0) {
  const b = (await page.locator('[data-cy=viewport-pane]').nth(pane).boundingBox())!;
  const [x, y] = [b.x + b.width / 2, b.y + b.height / 2 + down];
  await page.evaluate(n => {
    const { viewportGridService: grid } = (window as any).services;
    grid.setActiveViewportId([...grid.getState().viewports.keys()][n]);
  }, pane);
  await pick(page, 'Length');
  await page.mouse.move(x - 50, y);
  await page.mouse.down();
  await page.mouse.move(x + 50, y, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(400);
}
async function write(page: Page, findings: string, impression = '') {
  await openCard(page, 'report');
  await field(page, 'findings').fill(findings);
  if (impression) await field(page, 'impression').fill(impression);
}

async function reviewFromCard(page: Page) {
  await openCard(page, 'report');
  await openReview(page);
}
/** In a small window the panels open from the band. */
async function openCardAnywhere(page: Page) {
  if (await field(page, 'findings').count()) return;
  if (await page.locator('[data-cy=lw-findings-pill], [data-cy=lw-inspector]').count()) return openCard(page, 'report');
  await page.evaluate(() => (window as any).services.panelService.activatePanel('@leniewer/extension-core.panelModule.report', true));
  await expect(field(page, 'findings')).toBeVisible();
}

type Answer = (route: any) => Promise<unknown>;
const stored: Answer = r => r.fulfill({ json: {} });
/** What is sent, answered by `answer`; stored reports are not listed; `tags` change what a study's series say. */
async function archive(page: Page, { answer = stored, tags }: { answer?: Answer; tags?: (row: any, url: string) => any } = {}) {
  const sent: string[] = [];
  const now = { answer, sent };
  await page.route(u => /\/studies\/[\d.]+\/(series\/[\d.]+\/)?metadata$/.test(u.pathname), async r => {
    const response = await r.fetch();
    const all: any[] = await response.json();
    await r.fulfill({ response, json: all.filter(row => row['00080060']?.Value?.[0] !== 'SR').map(row => ({ ...row, ...tags?.(row, r.request().url()) })) });
  });
  await page.route(u => /\/studies(\/[\d.]+)?$/.test(u.pathname), async r => {
    if (r.request().method() !== 'POST') return r.fallback();
    sent.push(r.request().postDataBuffer()!.toString('utf8'));
    await now.answer(r);
  });
  return now;
}
const pn = (Alphabetic: string) => ({ '00100010': { vr: 'PN', Value: [{ Alphabetic }] } });

test('T1 safety: another study closes the review, and nothing of the first is left on screen', async ({ page }) => {
  await archive(page, { tags: (_, url) => (url.includes(study!) ? pn('Alpha^First') : undefined) });
  await page.goto('/');
  await goTo(page, study!);
  await ready(page, study!);
  await line(page);
  await page.keyboard.press('k');
  await write(page, 'Words of the first study');
  await openReview(page);
  await expect(who(page)).toContainText('Alpha, First');
  await expect(rows(page)).toHaveCount(1);
  const value = await rows(page).locator('[data-cy=lw-finding-values]').innerText();
  await goTo(page, petct!);
  await ready(page, petct!);
  await expect(review(page)).toHaveCount(0);
  await reviewFromCard(page);
  for (const words of ['Alpha', 'Words of the first study', value]) await expect(page.locator('body')).not.toContainText(words);
  await expect(review(page).locator('img')).toHaveCount(0);
  await expect(page.locator('[data-cy=lw-review-key-image]')).toHaveCount(0);
});

test('T1 safety: a picture that is still on its way does not appear in the next study', async ({ page }) => {
  await archive(page);
  await page.goto('/');
  await goTo(page, study!);
  await ready(page, study!);
  let release = () => {};
  const held = new Promise<void>(r => (release = r));
  await page.route(/\/frames\/|\/rendered|\/instances\/[\d.]+$/, async r => (r.request().url().includes(study!) ? (await held, r.continue()) : r.continue()));
  // On an image that nothing has asked for yet.
  await page.evaluate(() => {
    const { cornerstone: cs, cornerstoneTools: tools, services } = window as any;
    const { images } = services.displaySetService.getActiveDisplaySets().find((d: any) => d.images?.length > 40);
    const { imageId, FrameOfReferenceUID } = images[images.length - 1];
    const o = cs.metaData.get('imagePlaneModule', imageId).imagePositionPatient;
    cs.cache.getImageLoadObject(imageId) && cs.cache.removeImageLoadObject(imageId, { force: true });
    const annotation = {
      annotationUID: 'late', invalidated: true, isVisible: true,
      metadata: { toolName: 'Length', referencedImageId: imageId, FrameOfReferenceUID, viewPlaneNormal: [0, 0, -1], viewUp: [0, -1, 0] },
      data: { label: 'Of the first', cachedStats: { [`imageId:${imageId}`]: { length: 12, unit: 'mm' } }, handles: { points: [[o[0] + 40, o[1] + 40, o[2]], [o[0] + 52, o[1] + 40, o[2]]], activeHandleIndex: null, textBox: { hasMoved: false, worldPosition: [0, 0, 0], worldBoundingBox: {} } } },
    };
    tools.annotation.state.addAnnotation(annotation, FrameOfReferenceUID);
    cs.triggerEvent(cs.eventTarget, tools.Enums.Events.ANNOTATION_COMPLETED, { annotation });
  });
  await write(page, 'First');
  await openReview(page);
  await expect(rows(page).locator('[data-cy=lw-finding-picture]')).toHaveAttribute('data-kind', 'loading');
  await goTo(page, prior!);
  await ready(page, prior!);
  release();
  await reviewFromCard(page);
  await page.waitForTimeout(1500);
  await expect(review(page).locator('[data-cy=lw-finding-picture]')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText('Of the first');
});

test('T1 safety: two folders of this device, one after the other', async ({ page, context }) => {
  await page.goto('/');
  const file = async (uid: string) => {
    const series = await (await page.request.get(`/pacs/dicom-web/studies/${uid}/instances?limit=1&Modality=CT`)).json();
    const [hit] = await (await page.request.post('/pacs/tools/lookup', { data: series[0]['00080018'].Value[0] })).json();
    return { name: `${hit.ID}.dcm`, mimeType: 'application/dicom', buffer: await (await page.request.get(`/pacs/instances/${hit.ID}/file`)).body() };
  };
  const [mine, theirs] = [await file(current!), await file(other!)];
  const openLocal = async (context: BrowserContext, f: any) => {
    const p = await context.newPage();
    await p.goto('/');
    await p.locator('[data-cy=leniewer-local-files-input]').first().setInputFiles([f]);
    await p.waitForFunction(() => (window as any).cornerstone?.getEnabledElements().some((e: any) => /^dicomfile:/.test(e.viewport.getCurrentImageId?.() ?? '')), null, { timeout: 30_000 });
    await p.waitForTimeout(1000);
    return p;
  };
  const first = await openLocal(context, mine);
  await first.locator('.lw-panes').focus();
  await first.keyboard.press('k');
  await write(first, 'Words of my folder');
  await openReview(first);
  await expect(first.locator('[data-cy=lw-review-key-image]')).toHaveCount(1);
  await expect(status(first)).toHaveText('Kept on this workstation. This archive does not accept reports.');
  await expect(button(first, 'print')).toHaveClass(/lw-btn--primary/);
  await expect(button(first, 'final')).toHaveCount(0);
  const second = await openLocal(context, theirs);
  await reviewFromCard(second);
  await expect(who(second)).toContainText('Other, Person');
  await expect(review(second)).not.toContainText('Words of my folder');
  await expect(second.locator('[data-cy=lw-review-key-image]')).toHaveCount(0);
});

test('T2 safety: a save answered in the next study counts for its own', async ({ page }) => {
  let release = () => {};
  const held = new Promise<void>(r => (release = r));
  const { sent } = await archive(page, { answer: async r => (await held, r.fulfill({ json: {} })) });
  await page.goto('/');
  await goTo(page, study!);
  await ready(page, study!);
  await write(page, 'Of the first study', 'First');
  await finishReport(page, 'final');
  await expect.poll(() => sent.length).toBe(1);
  // Saving: nothing closes the review.
  await page.keyboard.press('Escape');
  await review(page).locator('[data-cy=lw-dialog-close]').click();
  await page.mouse.click(1500, 20);
  await expect(review(page)).toBeVisible();
  await goTo(page, prior!);
  await ready(page, prior!);
  await write(page, 'Of the second');
  release();
  await page.waitForTimeout(600);
  await openReview(page);
  await expect(status(page)).toHaveText(DRAFT);
  expect(sent[0]).toContain(study);
  expect(sent[0]).not.toContain(prior);
  await goTo(page, study!);
  await ready(page, study!);
  await reviewFromCard(page);
  await expect(status(page)).toHaveText(`${FINAL} Nothing has changed since.`);
  await expect(button(page, 'save')).toBeDisabled();
  await expect(button(page, 'final')).toBeDisabled();
});

test('T3 safety: with the prior in the active pane the review and the report are of the current study', async ({ page }) => {
  const { sent } = await archive(page, { tags: (_, url) => (url.includes(current!) ? { '00081030': { vr: 'LO', Value: ['The current one'] } } : url.includes(prior!) ? { '00081030': { vr: 'LO', Value: ['The prior one'] } } : undefined) });
  await open(page, `${current},${prior}`);
  await ready(page, prior!);
  await line(page, 0);
  await line(page, 1);
  await write(page, 'Text', 'Text');
  await openReview(page);
  await expect(who(page)).toContainText('The current one');
  await expect(who(page)).not.toContainText('The prior one');
  await expect(rows(page)).toHaveCount(1);
  await expect(review(page).locator('[data-cy=lw-review-left-out]')).toHaveText(/^Not in this report: 1 on the prior of \d+ \w+ \d{4}\.$/);
  // A key image flagged on the prior is named as well.
  await page.keyboard.press('Escape');
  await expect(review(page)).toHaveCount(0);
  await page.locator('.lw-panes').focus();
  await page.evaluate(() => (window as any).commandsManager.run('leniewerToggleKeyImage'));
  await openReview(page);
  await expect(review(page).locator('[data-cy=lw-review-left-out]')).toHaveText(/^Not in this report: 1 on the prior of (.+), 1 key image on the prior of \1\.$/);
  await finishReport(page, 'final');
  await expect(status(page)).toHaveText(FINAL);
  expect(sent[0].match(/Length: /g)).toHaveLength(1);
  expect(sent[0]).toContain(current);
  expect(sent[0]).not.toContain(prior);
});

test('T4 safety: with another patient in the active pane the current patient is named and written', async ({ page }) => {
  const { sent } = await archive(page);
  await open(page, `${current},${other}`);
  const name = (await page.locator('[data-cy=lw-banner-name]').innerText()).trim();
  await page.locator('[data-cy=lw-series-thumb]').last().dblclick();
  await ready(page, other!);
  await write(page, 'Text', 'Text');
  await openReview(page);
  await expect(page.locator('[data-cy=lw-banner-name]')).toHaveText(name);
  await expect(who(page)).toContainText(name);
  await expect(who(page)).not.toContainText('Other, Person');
  await expect(note(page, 'other')).toHaveText(/^Multiple patients: the study of \d+ \w+ \d{4} is another patient's\. Nothing of it is in this report\.$/);
  await finishReport(page, 'final');
  await expect(status(page)).toHaveText(FINAL);
  expect(sent[0]).toContain('LENIEWER-SYN-001');
  expect(sent[0]).not.toContain('Other^Person');
});

test('T4 safety: two people in one study: nothing can be stored, the print still warns', async ({ page }) => {
  const { sent } = await archive(page, { tags: row => ({ ...pn(row['00080060'].Value[0] === 'PT' ? 'Two^Bob' : 'One^Ann'), '00100030': { vr: 'DA', Value: [row['00080060'].Value[0] === 'PT' ? '19800101' : '19700101'] } }) });
  await open(page, petct!);
  await write(page, 'Text', 'Text');
  await openReview(page);
  await expect(note(page, 'people')).toContainText('More than one patient in this study: this report cannot be saved');
  for (const how of ['save', 'final']) {
    await expect(button(page, how)).toBeDisabled();
    await button(page, how).click({ force: true });
  }
  await page.evaluate(() => ((window as any).__LENIEWER_NO_PRINT_DIALOG__ = true));
  await finishReport(page, 'print');
  await expect(status(page)).toHaveText('The print window was opened.');
  await expect(page.frameLocator('#leniewer-report-print').locator('[data-cy=report-two-people]')).toContainText('One, Ann');
  expect(sent).toHaveLength(0);
});

test('T7 safety: what changed since the review opened is not sent', async ({ page }) => {
  const { sent } = await archive(page);
  await open(page, study!);
  await line(page);
  await write(page, 'Text', 'Text');
  await openReview(page);
  const before = await rows(page).locator('[data-cy=lw-finding-values]').innerText();
  await page.evaluate(() => {
    const { measurementService } = (window as any).services;
    const [m] = measurementService.getMeasurements();
    measurementService.update(m.uid, { ...m, label: 'Another word' }, true);
  });
  expect(await rows(page).locator('[data-cy=lw-finding-values]').innerText()).toBe(before);
  await expect(rows(page)).not.toContainText('Another word');
  await button(page, 'final').click();
  await expect(status(page)).toHaveText(CHANGED);
  await expect(rows(page)).toContainText('Another word');
  // Too soon to have looked.
  await button(page, 'final').click();
  expect(sent).toHaveLength(0);
  await page.waitForTimeout(500);
  await button(page, 'final').click();
  await expect(status(page)).toHaveText(FINAL);
  expect(sent).toHaveLength(1);
  expect(sent[0]).toContain('Another word');
});

test('T7 safety: a series with other patient details arrives between opening and the press', async ({ page }) => {
  let arrive = () => {};
  const late = new Promise<void>(r => (arrive = r));
  const { sent } = await archive(page, { tags: row => (row['00080060'].Value[0] === 'PT' ? { '00100030': { vr: 'DA', Value: ['19810203'] } } : undefined) });
  await page.route('**/app-config.js*', async r => {
    const response = await r.fetch();
    await r.fulfill({ response, body: `${await response.text()}\nwindow.config.dataSources[0].configuration.enableStudyLazyLoad = true;` });
  });
  let down = true;
  await page.route(new RegExp(`/studies/${petct}/series/[^/]+/metadata`), async r => {
    const [row] = await (await page.request.get(r.request().url())).json();
    if (row['00080060'].Value[0] === 'PT') {
      if (down) return r.fulfill({ status: 500, body: '' });
      await late;
    }
    await r.fallback();
  });
  await open(page, petct!);
  const again = page.locator('[data-cy=lw-study-missing-retry]');
  await expect(again).toBeVisible({ timeout: 20_000 });
  down = false;
  await again.click();
  await write(page, 'Text', 'Text');
  await openReview(page);
  await expect(note(page, 'unchecked')).toHaveText('1 series is still loading, so it was not checked. A saved report may be missing.');
  await expect(note(page, 'details')).toHaveCount(0);
  arrive();
  await expect(note(page, 'details')).toContainText('Patient details differ between series. The report will be saved as:', { timeout: 20_000 });
  await button(page, 'final').click();
  await expect(status(page)).toHaveText(CHANGED);
  await expect(page.locator('[data-cy=lw-saving-question]')).toHaveCount(0);
  await page.waitForTimeout(500);
  // Seen now, and still asked about at the press, over the review.
  await button(page, 'final').click();
  await page.locator('[data-cy=lw-saving-cancel]').click();
  await expect(review(page)).toBeVisible();
  await expect(status(page)).toHaveText(DRAFT);
  expect(sent).toHaveLength(0);
});

test('T8 safety: a double-click, two presses and two Enters store one report at most', async ({ page }) => {
  const { sent } = await archive(page, { answer: async r => (await new Promise(done => setTimeout(done, 300)), r.fulfill({ json: {} })) });
  await open(page, study!);
  await write(page, 'Text', 'Text');
  await field(page, 'review').dblclick();
  await expect(review(page)).toBeVisible();
  await expect(review(page).locator('.lw-dialog-title')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  // The second half of a double-click and a press at once do nothing.
  await button(page, 'final').evaluate((b: HTMLElement) => b.click());
  await page.waitForTimeout(700);
  expect(sent).toHaveLength(0);
  await closeReview(page);

  // From Find, on its button: held or pressed again it does nothing at first.
  await page.keyboard.press('Control+k');
  await page.locator('[data-cy=lw-command-input]').fill('Mark report final');
  await page.keyboard.press('Enter');
  await expect(button(page, 'final')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.waitForTimeout(500);
  await page.evaluate(() => document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', repeat: true, bubbles: true, cancelable: true })));
  expect(sent).toHaveLength(0);
  await expect(button(page, 'final')).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(status(page)).toHaveText(FINAL);
  await page.keyboard.press('Enter');
  await button(page, 'final').dblclick({ force: true });
  await page.waitForTimeout(700);
  expect(sent).toHaveLength(1);
  await expect(button(page, 'final')).toBeDisabled();
});

test('T9: an archive that refuses, fails or is away: said, status and text unchanged', async ({ page }) => {
  const box = await archive(page);
  await open(page, study!);
  await write(page, 'Kept text', 'Text');
  await openReview(page);
  const UNSURE = 'The archive did not confirm it. It may or may not have the report. Your text is still on this workstation.';
  for (const [answer, words] of [
    [r => r.fulfill({ status: 500, body: '' }), 'Not saved: the archive has a fault (500). Your text is still on this workstation.'],
    [r => r.fulfill({ status: 409, body: '' }), 'Not saved: the archive refused it (409). Your text is still on this workstation.'],
    [r => r.abort('internetdisconnected'), UNSURE],
  ] as [Answer, string][]) {
    box.answer = answer;
    await page.waitForTimeout(500);
    await button(page, 'final').click();
    await expect(status(page)).toHaveText(words);
    await expect(button(page, 'final')).toBeEnabled();
    await expect(field(page, 'status')).toHaveText(DRAFT);
  }
  await expect(field(page, 'findings')).toHaveValue('Kept text');
});

test('T9: an archive that never answers is given up after 30 s, and a late answer changes nothing', async ({ page }) => {
  test.setTimeout(90_000);
  let release = () => {};
  const held = new Promise<void>(r => (release = r));
  await archive(page, { answer: async r => (await held, r.fulfill({ json: {} })) });
  await open(page, study!);
  await write(page, 'Kept text', 'Text');
  await finishReport(page, 'final');
  await expect(button(page, 'final')).toHaveText('Saving…');
  await expect(button(page, 'print')).toBeDisabled();
  await expect(status(page)).toHaveText(/^The archive did not confirm it\./, { timeout: 35_000 });
  await expect(button(page, 'final')).toBeEnabled();
  release();
  await page.waitForTimeout(500);
  await expect(field(page, 'status')).toHaveText(DRAFT);
});

test('T9: findings of the saved report that are not open are listed before saving again', async ({ page }) => {
  await archive(page);
  await page.goto('/');
  await goTo(page, study!);
  await ready(page, study!);
  await line(page);
  await write(page, 'Text', 'Text');
  await finishReport(page, 'final');
  await expect(status(page)).toHaveText(FINAL);
  await expect(review(page).locator('[data-cy=lw-review-worklist]')).toBeVisible();
  await goTo(page, prior!);
  await ready(page, prior!);
  await goTo(page, study!);
  await ready(page, study!);
  await write(page, 'Text two');
  await openReview(page);
  await expect(note(page, 'lost')).toContainText('The saved report has 1 finding that is not open here. Saving again leaves it out.');
  await expect(note(page, 'lost').locator('li')).toHaveText(/^Length: [\d.]+ mm/);
  await expect(note(page, 'final')).toContainText('Mark final saves a new final version; the earlier one stays in the archive.');
  await expect(button(page, 'save')).toBeDisabled();
  await expect(button(page, 'final')).toBeEnabled();
});

const paper = (page: Page) => page.frameLocator('#leniewer-report-print');
async function print(page: Page) {
  await page.waitForTimeout(450);
  await button(page, 'print').click();
  await expect(status(page)).toHaveText('The print window was opened.');
}
for (const [how, head] of [['final', 'final'], ['save', 'preliminary']] as const) {
  test(`T9 safety: a ${head} report opened again does not print as if it were complete`, async ({ page }) => {
    await page.addInitScript(() => ((window as any).__LENIEWER_NO_PRINT_DIALOG__ = true));
    await archive(page);
    await page.goto('/');
    await goTo(page, study!);
    await ready(page, study!);
    await line(page);
    await page.keyboard.press('k');
    await write(page, 'Text', 'Text');
    await finishReport(page, how);
    await print(page);
    await expect(paper(page).locator('[data-cy=report-status]')).toHaveText(how === 'final' ? 'Final (not signed)' : 'Preliminary');
    await expect(paper(page).locator('[data-cy=report-not-open]')).toHaveCount(0);
    const [measured] = await paper(page).locator('ul li').allInnerTexts();

    // Opened again: the finding is gone, the text is as saved.
    await goTo(page, prior!);
    await ready(page, prior!);
    await goTo(page, study!);
    await ready(page, study!);
    await reviewFromCard(page);
    await expect(note(page, 'lost')).toContainText('The saved report has 1 finding that is not open here.');
    await expect(note(page, 'lost')).toContainText('A print says so too.');
    await print(page);
    await expect(paper(page).locator('[data-cy=report-status]')).toHaveText(`Not the complete ${head} report`);
    await expect(paper(page).locator('[data-cy=report-not-open]')).toContainText('The saved report has 1 finding that was not open when this was printed.');
    await expect(paper(page).locator('[data-cy=report-saved-lines] li')).toHaveText([measured]);

    // Its key image is taken away too.
    await closeReview(page);
    await page.keyboard.press('k');
    await reviewFromCard(page);
    await expect(note(page, 'lost')).toContainText('The saved report has 1 finding and 1 key image that are not open here. Saving again leaves them out.');

    // Loaded anew, and the archive does not give the saved report: that is said.
    await page.reload();
    await ready(page, study!);
    await reviewFromCard(page);
    await expect(note(page, 'lost')).toContainText('The saved report was not read here');
    await print(page);
    await expect(paper(page).locator('[data-cy=report-not-open]')).toContainText('The saved report was not read when this was printed.');
    await expect(paper(page).locator('[data-cy=report-status]')).not.toHaveText(/Final|Preliminary/);
  });
}

test('from the review: edit a text, go to a finding, save the key images of this study', async ({ page }) => {
  const { sent } = await archive(page);
  await open(page, study!);
  await line(page);
  await page.keyboard.press('k');
  await write(page, 'Text');
  await openReview(page);
  await expect(note(page, 'impression')).toHaveText('Impression is empty.');
  await expect(note(page, 'keyImages')).toContainText('1 key image is named in this report but not saved to the archive as a key image.');
  await review(page).locator('[data-cy=lw-review-save-key-images]').click();
  await expect(note(page, 'keyImages')).toHaveCount(0);
  await expect(status(page)).toHaveText('Key images saved to the archive.');
  expect(sent).toHaveLength(1);
  // Keys of the viewer do nothing here.
  await page.keyboard.press('k');
  await expect(page.locator('[data-cy=lw-review-key-image]')).toHaveCount(1);
  await review(page).locator('[data-cy=lw-review-edit-impression]').click();
  await expect(review(page)).toHaveCount(0);
  await expect(field(page, 'impression')).toBeFocused();
  await openReview(page);
  await rows(page).locator('.lw-finding-main').click();
  await expect(review(page)).toHaveCount(0);
  await expect(page.locator('.lw-panes')).toBeFocused();
});

for (const [look, width, height] of [['tide', 390, 844], ['studio', 1024, 768], ['tide', 1280, 800], ['studio', 1920, 1080], ['studio', 390, 844], ['tide', 1024, 768], ['studio', 1280, 800], ['tide', 1920, 1080]] as const) {
  test(`T16: ${look} at ${width}: nothing is cut or covered, in every case`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.addInitScript(l => localStorage.setItem('leniewer.theme', l), look);
    const LONG = pn('Fernandez-Montgomery-Wolfeschlegelstein^Alexandra Josephine');
    let people = false;
    const box = await archive(page, { tags: row => ({ ...LONG, '00100020': { vr: 'LO', Value: ['HOSP-2026-0011820457-NORTH'] }, '00100030': { vr: 'DA', Value: ['19680314'] }, ...(people && row['00080060'].Value[0] === 'PT' ? { ...pn('Two^Bob'), '00100030': { vr: 'DA', Value: ['19800101'] } } : {}) }) });
    const measure = async (what: string) => {
      await page.waitForTimeout(250);
      const wrong = await page.evaluate(() => {
        const dialog = document.querySelector('[data-cy=lw-review]')!;
        const d = dialog.getBoundingClientRect();
        const bad: string[] = [];
        const all = [...dialog.querySelectorAll<HTMLElement>('[data-cy=lw-review-who] :is(strong, span, b), .lw-review-foot button, [data-cy=lw-review-status], .lw-dialog-head button')];
        for (const el of all) {
          const r = el.getBoundingClientRect();
          if (!r.width) continue;
          if (r.left < d.left || r.right > d.right || r.top < d.top || r.bottom > d.bottom || el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline') bad.push(`cut: ${el.textContent}`);
          const at = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
          if (el.tagName === 'BUTTON' && !(el as HTMLButtonElement).disabled && !el.contains(at)) bad.push(`covered: ${el.textContent}`);
        }
        if (d.left < 0 || d.right > innerWidth || d.top < 0 || d.bottom > innerHeight) bad.push('review leaves the window');
        for (const sel of ['[data-cy=leniewer-regulatory-label]', '[data-cy=lw-banner-name]', '[data-cy=lw-banner-id]', '[data-cy=lw-banner-born]']) {
          const r = document.querySelector(sel)!.getBoundingClientRect();
          if (r.right > d.left && r.left < d.right && r.bottom > d.top && r.top < d.bottom) bad.push(`under the review: ${sel}`);
        }
        return bad;
      });
      expect(wrong, what).toEqual([]);
      await page.screenshot({ path: test.info().outputPath(`${what}.png`) });
    };
    const text = async (findings: string, impression: string) => {
      await openCardAnywhere(page);
      await field(page, 'findings').fill(findings);
      await field(page, 'impression').fill(impression);
      await openReview(page);
    };
    await open(page, `${petct},${other}`);
    await text('', '');
    await expect(note(page, 'text')).toBeVisible();
    await measure('no text');
    await closeReview(page);
    await text('Lungs: solid nodule in the right lower lobe. '.repeat(20), '');
    await measure('no impression');
    // What blocks stays in view as the middle scrolls, and whose report it is too.
    box.answer = r => r.fulfill({ status: 500, body: '' });
    await button(page, 'final').click();
    await expect(status(page)).toContainText('Not saved');
    await measure('failed');
    box.answer = stored;
    await page.waitForTimeout(500);
    await button(page, 'final').click();
    await expect(status(page)).toHaveText(FINAL);
    await measure('final');
    await closeReview(page);
    await text('Changed. '.repeat(60), 'Text');
    await expect(note(page, 'final')).toBeVisible();
    await review(page).locator('.lw-review-body').evaluate(el => (el.scrollTop = 200));
    await expect(note(page, 'final')).toBeInViewport({ ratio: 1 });
    await measure('changed after final');
    people = true;
    await page.reload();
    await ready(page, petct!);
    await openCardAnywhere(page);
    await openReview(page);
    await expect(note(page, 'people')).toBeVisible();
    await measure('two people');
  });
}
test('T16: the study of the report did not open: nothing can be done with it', async ({ page }) => {
  await page.route(u => u.href.includes(`${current}/metadata`), r => r.fulfill({ status: 500, body: '' }));
  await page.goto(`/reading?StudyInstanceUIDs=${current},${prior}`);
  await expect(page.locator('[data-cy=lw-study-missing]')).toContainText('The current study could not be loaded', { timeout: 30_000 });
  await openCard(page, 'report');
  await openReview(page);
  await expect(note(page, 'study')).toHaveText('The study of this report is not open.');
  await expect(who(page)).toHaveCount(0);
  for (const how of ['save', 'final', 'print']) await expect(button(page, how)).toBeDisabled();
});

test('T17: an archive without reports: only Print, which names the patient and the label', async ({ page }) => {
  await page.route('**/app-config.js*', async r => {
    const response = await r.fetch();
    await r.fulfill({ response, body: `${await response.text()}\nwindow.config.dataSources[0].configuration.dicomUploadEnabled = false;` });
  });
  await open(page, study!);
  await write(page, 'Text');
  const HERE = 'Kept on this workstation. This archive does not accept reports.';
  await expect(field(page, 'status')).toHaveText(HERE);
  await openReview(page);
  await expect(status(page)).toHaveText(HERE);
  await expect(button(page, 'save')).toHaveCount(0);
  await expect(button(page, 'final')).toHaveCount(0);
  await expect(button(page, 'print')).toHaveClass(/lw-btn--primary/);
  const name = await who(page).locator('strong').innerText();
  await page.evaluate(() => ((window as any).__LENIEWER_NO_PRINT_DIALOG__ = true));
  await finishReport(page, 'print');
  await expect(status(page)).toHaveText('The print window was opened.');
  const printed = page.frameLocator('#leniewer-report-print').locator('body');
  await expect(printed).toContainText(name);
  await expect(printed).toContainText('Not cleared for diagnostic use');
});

test('T17: leaving asks only when a begun report would lose findings', async ({ page }) => {
  await archive(page);
  await open(page, study!);
  const asksOnClose = () => page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })));
  const back = page.locator('[data-cy=leniewer-back-to-worklist]');
  await line(page);
  // Findings without a report: no question.
  expect(await asksOnClose()).toBe(false);
  await write(page, 'Text', 'Text');
  expect(await asksOnClose()).toBe(true);
  await back.click();
  await expect(leaving(page)).toContainText('1 finding is not in a saved report and will be lost. Text and key images stay on this workstation.');
  await expect(page.locator('[data-cy=lw-leaving-stay]')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(leaving(page)).toHaveCount(0);
  await expect(field(page, 'findings')).toHaveValue('Text');
  // From Find too.
  await page.keyboard.press('Control+k');
  await page.locator('[data-cy=lw-command-input]').fill('Back to the worklist');
  await page.keyboard.press('Enter');
  await expect(page.locator('[data-cy=lw-leaving-stay]')).toBeFocused();
  // The dialog listens a moment after it is drawn; until then the question just stays.
  await page.waitForTimeout(150);
  await page.keyboard.press('Escape');
  await expect(leaving(page)).toHaveCount(0);
  // Saved: nothing is lost, and nothing is asked.
  await finishReport(page, 'final');
  await expect(status(page)).toHaveText(FINAL);
  expect(await asksOnClose()).toBe(false);
  // A hidden finding is in no report either.
  await closeReview(page);
  await line(page, 0, 120);
  await page.evaluate(() => {
    const { measurementService } = (window as any).services;
    measurementService.toggleVisibilityMeasurement(measurementService.getMeasurements().at(-1).uid);
  });
  expect(await asksOnClose()).toBe(true);
  await page.evaluate(() => {
    const { measurementService } = (window as any).services;
    measurementService.remove(measurementService.getMeasurements().at(-1).uid);
  });
  expect(await asksOnClose()).toBe(false);
  await reviewFromCard(page);
  await review(page).locator('[data-cy=lw-review-worklist]').click();
  await expect(page).toHaveURL(/\/(\?.*)?$/);
  await expect(review(page)).toHaveCount(0);
});

test('T17: Leave leaves', async ({ page }) => {
  await archive(page);
  await open(page, study!);
  await line(page);
  await write(page, 'Text');
  await page.locator('[data-cy=leniewer-back-to-worklist]').click();
  await page.locator('[data-cy=lw-leaving-go]').click();
  await expect(page).toHaveURL(/\/(\?.*)?$/);
  await expect(leaving(page)).toHaveCount(0);
});
