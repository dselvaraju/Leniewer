import { BrowserContext, expect, Page, test } from '@playwright/test';
import { finishReport, openCard, openReview, review } from './dock';
import { PretendArchive } from './pretendArchive';

/**
 * Two windows of one browser: no text and no key image of one is lost to the
 * other (docs/features/compare-and-small-screens.md, C1 to C5, C10).
 */
const { LENIEWER_FINDINGS_STUDY: study, LENIEWER_OTHER_PATIENT_STUDY: other } = process.env;
test.skip(!study || !other, 'Set the fixture study UIDs');

const field = (page: Page, name = 'findings') => page.locator(`[data-cy=leniewer-report-${name}]`);
const two = (page: Page) => page.locator('[data-cy=lw-two-texts]');
const note = (page: Page, id: string) => review(page).locator(`[data-note=${id}]`);
const press = (page: Page, how: string) => review(page).locator(`[data-cy=leniewer-report-${how}]`);

async function open(page: Page, uid: string) {
  await page.goto(`/reading?StudyInstanceUIDs=${uid}`);
  await page.waitForFunction(() => (window as any).cornerstone?.getEnabledElements().some((e: any) => e.viewport.getCurrentImageId?.()), undefined, { timeout: 30_000 });
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible();
  await openCard(page, 'report');
}
/** A window that can be made to miss the news from others, as one that the computer put to sleep. */
async function window2(context: BrowserContext, uid: string) {
  const page = await context.newPage();
  await page.addInitScript(() =>
    window.addEventListener('storage', e => (window as any).asleep && e.stopImmediatePropagation(), true)
  );
  await open(page, uid);
  return page;
}
const sleep = (page: Page, asleep: boolean) => page.evaluate(on => ((window as any).asleep = on), asleep);

test('safety: two patients in two windows: every draft and key image stays, in any order', async ({ page, context }) => {
  await open(page, study!);
  const there = await window2(context, other!);
  await field(page).fill('First');
  await field(there).fill('Second');
  await field(page, 'impression').fill('First impression');
  await field(there, 'impression').fill('Second impression');
  await page.keyboard.press('Escape');
  for (const p of [page, there, page]) {
    await p.locator('[data-cy=viewport-pane]').first().focus().catch(() => undefined);
    await p.evaluate(() => (document.activeElement as HTMLElement)?.blur());
    await p.keyboard.press('k');
    await p.waitForTimeout(200);
  }
  // Flagged and taken back in the first, flagged in the second.
  await page.reload();
  await there.reload();
  for (const [p, text, images] of [[page, 'First', 'Flag key images with K to attach them.'], [there, 'Second', '1 key image will be attached.']] as const) {
    await expect(p.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
    await openCard(p, 'report');
    await expect(field(p)).toHaveValue(text);
    await expect(field(p, 'impression')).toHaveValue(`${text} impression`);
    await expect(p.locator('[data-cy=leniewer-report-keyimages]')).toHaveText(images);
  }
});

test('safety: one study in two windows is one draft, and the caret stays', async ({ page, context }) => {
  await open(page, study!);
  const there = await window2(context, study!);
  await field(page).fill('Lungs clear.');
  await expect(field(there)).toHaveValue('Lungs clear.');
  await expect(there.locator('[data-cy=lw-draft-changed]')).toHaveText(/^Changed in another window, \d/);
  await expect(page.locator('[data-cy=lw-draft-changed]')).toHaveCount(0);

  // By turns, each typing at its own end: no letter goes.
  let all = 'Lungs clear.';
  for (let i = 0; i < 20; i++) {
    const p = i % 2 ? page : there;
    all += ` ${i}`;
    await field(p).press('ControlOrMeta+End');
    await field(p).pressSequentially(` ${i}`);
    await expect(field(i % 2 ? there : page)).toHaveValue(all);
  }
  await expect(two(page)).toHaveCount(0);

  await field(page).evaluate((el: HTMLTextAreaElement) => {
    el.focus();
    el.setSelectionRange(5, 5);
  });
  await page.waitForTimeout(100);
  await field(there, 'findings').fill('Lungs clear, both.');
  await expect(field(page)).toHaveValue('Lungs clear, both.');
  expect(await field(page).evaluate((el: HTMLTextAreaElement) => el.selectionStart)).toBe(5);
});

test('safety: changed in two windows at once: both texts stay, nothing goes out until one is chosen', async ({ page, context }) => {
  const archive = new PretendArchive();
  await archive.on(page);
  await open(page, study!);
  const there = await window2(context, study!);
  await field(page, 'impression').fill('Same');
  await expect(field(there, 'impression')).toHaveValue('Same');
  await openReview(page);

  await sleep(there, true);
  await review(page).locator('[data-cy=lw-dialog-close]').click();
  await field(page).fill('Mine');
  await field(there).fill('Theirs');
  for (const p of [page, there]) {
    await expect(two(p)).toContainText('This report was changed in two windows. Both texts are kept. Choose one before saving.');
    await expect(two(p).locator('[data-cy=lw-two-texts-one]')).toHaveCount(2);
    await expect(two(p)).toContainText('Mine');
    await expect(two(p)).toContainText('Theirs');
    await expect(field(p)).toHaveCount(0);
  }
  await expect(two(page).locator('[data-cy=lw-two-texts-one]').first()).toContainText('In this window');
  await expect(two(page).locator('[data-cy=lw-two-texts-one]').first()).toContainText('Mine');

  await openReview(page);
  await expect(note(page, 'twoTexts')).toBeVisible();
  for (const how of ['save', 'final', 'print']) await expect(press(page, how)).toBeDisabled();
  await page.locator('[data-cy=lw-review-choose]').click();
  await expect(two(page).locator('h3')).toBeFocused();

  // Also after both are closed.
  await there.close();
  await page.reload();
  await expect(page.locator('[data-cy=leniewer-tool-palette]')).toBeVisible({ timeout: 30_000 });
  await openCard(page, 'report');
  await expect(two(page)).toContainText('Mine');
  await expect(two(page)).toContainText('Theirs');
  const again = await window2(context, study!);

  await two(page).locator('[data-cy=lw-two-texts-one]', { hasText: 'Theirs' }).locator('button').click();
  for (const p of [page, again]) {
    await expect(two(p)).toHaveCount(0);
    await expect(field(p)).toHaveValue('Theirs');
    await expect(field(p, 'impression')).toHaveValue('Same');
  }
  await again.locator('[data-cy=lw-draft-back]').click();
  for (const p of [page, again]) await expect(field(p)).toHaveValue('Mine');

  // And once more, this time both.
  await sleep(again, true);
  await field(page).fill('One');
  await field(again).fill('Two');
  await expect(two(page)).toBeVisible();
  await two(page).locator('[data-cy=lw-two-texts-both]').click();
  await expect(field(page)).toHaveValue('One\n\nFrom the other window:\nTwo');
  await expect(field(page, 'impression')).toHaveValue('Same');
  await sleep(again, false);
  await finishReport(page, 'final');
  await expect(review(page).locator('[data-cy=lw-review-status]')).toHaveText(/^Saved to the archive as final/);
  expect(archive.stored).toHaveLength(1);
  await expect(again.locator('[data-cy=leniewer-report-status]')).toHaveText('Saved to the archive as final (not signed).');
});

test('safety: text changed in the other window while the review is open is not sent', async ({ page, context }) => {
  const archive = new PretendArchive();
  await archive.on(page);
  await open(page, study!);
  const there = await window2(context, study!);
  await field(page).fill('Text');
  await expect(field(there)).toHaveValue('Text');
  await openReview(page);
  await field(there).fill('Text, changed');
  await press(page, 'final').click();
  await expect(review(page).locator('[data-cy=lw-review-status]')).toHaveText('The report changed while you were checking. Look again.');
  expect(archive.stored).toHaveLength(0);
  await expect(review(page).locator('[data-cy=lw-review-findings]')).toContainText('Text, changed');
});

test('safety: drafts and key images of an earlier version are taken over once, and a window still running it harms none', async ({ page }) => {
  const old = (findings: string, updatedAt: number) =>
    ({ [study!]: { studyInstanceUid: study, findings, impression: 'Old impression', updatedAt }, [other!]: { studyInstanceUid: other, findings: 'Other', impression: '', updatedAt: 5 } });
  await new PretendArchive().on(page);
  await page.goto('/');
  await page.evaluate(v => (localStorage['leniewer.reports.v1'] = v), JSON.stringify(old('Old', 5)));
  await open(page, study!);
  await expect(field(page)).toHaveValue('Old');
  expect(await page.evaluate(() => localStorage['leniewer.reports.v1'])).toBeUndefined();
  await field(page).fill('New');
  // The earlier version writes what it had for every study.
  await page.evaluate(v => (localStorage['leniewer.reports.v1'] = v), JSON.stringify(old('Old', 5)));
  await open(page, study!);
  await expect(field(page)).toHaveValue('New');
  await open(page, other!);
  await expect(field(page)).toHaveValue('Other');
});

test('safety: a text that the browser does not keep is said', async ({ page }) => {
  await open(page, study!);
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('full', 'QuotaExceededError');
    };
  });
  await field(page).fill('Text');
  await expect(page.locator('[data-cy=lw-draft-only-here]')).toHaveText('This text is kept in this window only. It is lost when the window closes.');
  await expect(field(page)).toHaveValue('Text');
  expect(await page.evaluate(() => !window.dispatchEvent(new Event('beforeunload', { cancelable: true })))).toBe(true);
});
