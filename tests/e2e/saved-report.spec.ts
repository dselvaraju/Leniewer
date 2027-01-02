import { expect, Page, test } from '@playwright/test';
import { finishReport, openCard, openReview, review } from './dock';
import { PretendArchive } from './pretendArchive';

/** What the review and the paper say when the archive holds more than is shown. The archive is a pretend one: nothing is stored. */
const { LENIEWER_FINDINGS_STUDY: study, LENIEWER_PETCT_STUDY: petct } = process.env;
test.skip(!study || !petct, 'Set the fixture study UIDs');

const field = (page: Page, name: string) => page.locator(`[data-cy=leniewer-report-${name}]`);
const status = (page: Page) => review(page).locator('[data-cy=lw-review-status]');
const note = (page: Page, id: string) => review(page).locator(`[data-note=${id}]`);
const paper = (page: Page, part: string) => page.frameLocator('#leniewer-report-print').locator(`[data-cy=report-${part}]`);

async function ready(page: Page) {
  await page.waitForFunction(() => (window as any).cornerstone?.getEnabledElements().some((e: any) => e.viewport.getCurrentImageId?.()), undefined, { timeout: 30_000 });
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible();
  await page.waitForTimeout(800);
}
async function open(page: Page, uid: string) {
  await page.goto(`/reading?StudyInstanceUIDs=${uid}`);
  await ready(page);
}
async function write(page: Page, findings: string) {
  await openCard(page, 'report');
  await field(page, 'findings').fill(findings);
  await field(page, 'impression').fill('Impression');
}
async function look(page: Page) {
  await openCard(page, 'report');
  await openReview(page);
}
async function finish(page: Page, how: 'save' | 'final') {
  await finishReport(page, how);
  await expect(status(page)).toHaveText(/^Saved to the archive as /);
}
async function print(page: Page) {
  await finishReport(page, 'print');
  await expect(status(page)).toHaveText('The print window was opened.');
}
const copy = (object: any, uid: string, text: string) => {
  const other = structuredClone(object);
  other['00080018'].Value = [`${uid}.1`];
  other['0020000E'].Value = [`${uid}.2`];
  other['00080023'].Value = ['20991231'];
  other['0040A730'].Value[0]['0040A730'].Value[0]['0040A160'].Value = [text];
  return other;
};

test('safety: a final report whose key image did not come does not print as complete', async ({ page }) => {
  const archive = new PretendArchive();
  await archive.on(page);
  await open(page, petct!);
  await page.keyboard.press('k');
  await write(page, 'Nodule, see key image.');
  await finish(page, 'final');
  await print(page);
  await expect(paper(page, 'status')).toHaveText('Final (not signed)');

  const series = await page.evaluate(() => JSON.parse(Object.entries<string>(localStorage).find(([k]) => k.startsWith('leniewer.keyImages.v2.'))![1])[0].seriesInstanceUid);
  archive.gone.add(series);
  await page.reload();
  await ready(page);
  await look(page);
  await expect(note(page, 'lost')).toContainText('The saved report has 1 key image that is not open here.');
  await print(page);
  await expect(paper(page, 'status')).toHaveText('Not the complete final report');
  await expect(paper(page, 'not-open')).toHaveText('The saved report has 1 key image that was not open when this was printed.');
});

test('safety: a newer report of another reader is said where text here was not saved', async ({ page }) => {
  const archive = new PretendArchive();
  await archive.on(page);
  await open(page, study!);
  await write(page, 'Theirs');
  await finish(page, 'final');
  archive.stored = [copy(archive.stored[0], '1.2.3.4', 'Newer')];
  await review(page).locator('[data-cy=lw-dialog-close]').click();
  await write(page, 'Mine');
  await page.evaluate(() => {
    // As on a workstation that never read it. The other report is dated ahead.
    const key = Object.keys(localStorage).find(k => k.startsWith('leniewer.report.v2.'))!;
    const draft = JSON.parse(localStorage[key]);
    delete draft.saved;
    localStorage[key] = JSON.stringify(draft);
  });
  await page.reload();
  await ready(page);
  await look(page);
  await expect(review(page).locator('[data-cy=lw-review-findings]')).toContainText('Mine');
  await expect(note(page, 'otherReport')).toContainText(/The archive has another final report of this study, dated 31 Dec 2099( \d\d:\d\d)?\. It is not shown, as there is unsaved text on this workstation\./);
  await expect(note(page, 'otherReport')).toContainText('Saving adds a second report beside it.');
  await print(page);
  await expect(paper(page, 'status')).toHaveText('Draft, not saved to the archive');
  await expect(paper(page, 'newer')).toContainText(/another final report of this study, dated 31 Dec 2099( \d\d:\d\d)?\./);

  // It can be looked at, and the text here brought back.
  await review(page).locator('[data-cy=lw-dialog-close]').click();
  await page.locator('[data-cy=lw-report-show-other]').click();
  await expect(field(page, 'findings')).toHaveValue('Newer');
  await expect(page.locator('[data-cy=leniewer-report-status]')).toHaveText('Saved to the archive as final (not signed).');
  await expect(page.locator('[data-cy=lw-report-other]')).toHaveCount(0);

  // A still later report does not take away the text that was put aside.
  archive.stored.push(copy(archive.stored[0], '1.2.3.5', 'Newest'));
  archive.stored[1]['00080023'].Value = ['21000101'];
  await page.reload();
  await ready(page);
  await openCard(page, 'report');
  await expect(field(page, 'findings')).toHaveValue('Newer');
  await expect(page.locator('[data-cy=lw-report-other]')).toContainText('dated 01 Jan 2100');
  await page.locator('[data-cy=lw-report-show-other]').click();
  await expect(field(page, 'findings')).toHaveValue('Newest');
  await page.locator('[data-cy=lw-draft-back]').click();
  await expect(field(page, 'findings')).toHaveValue('Mine');
  await finish(page, 'final');
  await expect(note(page, 'otherReport')).toHaveCount(0);
});

test('safety: "Show it" keeps the text that another window wrote and this one missed', async ({ page, context }) => {
  const archive = new PretendArchive();
  await archive.on(page);
  await page.addInitScript(() => window.addEventListener('storage', e => (window as any).asleep && e.stopImmediatePropagation(), true));
  await open(page, study!);
  await write(page, 'Theirs');
  await finish(page, 'final');
  archive.stored = [copy(archive.stored[0], '1.2.3.4', 'Newer')];
  await review(page).locator('[data-cy=lw-dialog-close]').click();
  await write(page, 'Mine');
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find(k => k.startsWith('leniewer.report.v2.'))!;
    const draft = JSON.parse(localStorage[key]);
    delete draft.saved;
    localStorage[key] = JSON.stringify(draft);
  });
  await page.reload();
  await ready(page);
  await openCard(page, 'report');
  await expect(page.locator('[data-cy=lw-report-show-other]')).toBeVisible();

  const there = await context.newPage();
  await open(there, study!);
  await openCard(there, 'report');
  await page.evaluate(() => ((window as any).asleep = true));
  await field(there, 'findings').fill('Written over there');
  await there.waitForTimeout(1000);
  await expect(field(page, 'findings')).toHaveValue('Mine');
  // By script: a click would bring the window to the front, and with it the news.
  await page.locator('[data-cy=lw-report-show-other]').evaluate((b: HTMLElement) => b.click());
  await expect(field(page, 'findings')).toHaveValue('Newer');
  await page.locator('[data-cy=lw-draft-back]').click();
  await expect(field(page, 'findings')).toHaveValue(/Written over there/);
});

test('safety: a report that could not be loaded is not passed over on paper', async ({ page, context }) => {
  const archive = new PretendArchive();
  archive.lazy = true;
  await archive.on(page);
  await open(page, study!);
  await write(page, 'Older');
  await finish(page, 'save');
  // The older one is read, the newer one fails.
  archive.stored.push(copy(archive.stored[0], '1.2.3.4', 'Newer'));
  archive.answer = (r, object) => (object === archive.stored[1] ? r.fulfill({ status: 500, body: '' }) : r.fulfill({ json: [object] }));
  const other = await context.browser()!.newContext({ baseURL: new URL(page.url()).origin, viewport: { width: 1920, height: 1080 } });
  const there = await other.newPage();
  await archive.on(there);
  await open(there, study!);
  await look(there);
  await expect(review(there).locator('[data-cy=lw-review-findings]')).toContainText('Older');
  await expect(note(there, 'unchecked')).toHaveText('1 series could not be loaded, so it was not checked. A saved report may be missing.');
  await print(there);
  await expect(paper(there, 'status')).toHaveText('Not checked against every series');
  await expect(paper(there, 'unread')).toContainText('A saved report may be missing.');
  await other.close();
});

test('safety: a report that arrives while a print is prepared does not change what the print claims', async ({ page }) => {
  const archive = new PretendArchive();
  archive.lazy = true;
  await archive.on(page);
  await open(page, petct!);
  // An image that no pane shows after the reload, so that only the print asks for it.
  await page.evaluate(() => (window as any).cornerstone.getEnabledElements()[0].viewport.setImageIdIndex(60));
  await page.waitForTimeout(500);
  await page.keyboard.press('k');
  await write(page, 'Old text');
  await finish(page, 'final');
  archive.stored.push(copy(archive.stored[0], '1.2.3.4', 'New text'));
  const image = await page.evaluate(() => JSON.parse(Object.entries<string>(localStorage).find(([k]) => k.startsWith('leniewer.keyImages.v2.'))![1])[0].sopInstanceUid);
  let letPicture = () => {};
  const picture = new Promise<void>(r => (letPicture = r));
  let letReports = () => {};
  const reports = new Promise<void>(r => (letReports = r));
  await page.route(new RegExp(`${image.replaceAll('.', '\\.')}/frames/`), async r => {
    await picture;
    await r.fallback();
  });
  archive.answer = r => r.fulfill({ status: 500, body: '' });
  await page.reload();
  await ready(page);
  archive.answer = async (r, object) => {
    await reports;
    await r.fulfill({ json: [object] });
  };
  await page.locator('[data-cy=lw-study-missing-retry]').first().click();
  await look(page);
  await expect(note(page, 'lost')).toContainText('The saved report was not read here');
  await expect(status(page)).toHaveText('Saved to the archive as final (not signed).');
  await finishReport(page, 'print');
  letReports();
  await expect(review(page).locator('[data-cy=lw-review-findings]')).toBeVisible();
  await expect.poll(() => page.evaluate(() => JSON.parse(Object.entries<string>(localStorage).find(([k]) => k.startsWith('leniewer.report.v2.'))![1]).versions[0].findings)).toBe('New text');
  letPicture();
  await expect(paper(page, 'status')).toHaveText('Not checked against the saved report', { timeout: 15_000 });
  await expect(paper(page, 'not-open')).toContainText('The saved report was not read when this was printed.');
});
